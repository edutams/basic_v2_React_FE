import React, { useEffect, useState } from 'react';
import {
  TableRow,
  TableCell,
  Chip,
  Box,
  IconButton,
  Select,
  MenuItem,
  FormControl,
  Autocomplete,
  TextField,
  Menu,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  useTheme,
} from '@mui/material';
import { IconDotsVertical, IconNotes, IconTrash, IconPlus, IconX, IconClipboardText } from '@tabler/icons';
import { useNotification } from 'src/hooks/useNotification';
import { postWeekPlan, updateWeekPlan } from '@/api/tenant/term-weeks/weekApi';

const formatDateRange = (start, end) => {
  const fmt = (iso) => {
    if (!iso) return 'N/A';
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short', day: '2-digit', month: 'short' });
  };
  return `${fmt(start)} – ${fmt(end)}`;
};

const weekShortLabel = (weekName) => (weekName || '').replace(/^Week\s*/i, 'W');

/**
 * One term-plan row — Coordinator, Key Activities and Roster are all
 * directly editable in place (select/list/chips), auto-saving on each
 * change; only the week's Title goes through the small "Note" dialog
 * (opened from the row's 3-dot menu), since there's otherwise no field
 * left to open a bigger editor for. The backend's update endpoint always
 * replaces the whole plan, so every save here sends the complete current
 * draft (title + key activities + coordinator + roster), not just the one
 * field that changed.
 */
const WeekPlanRow = ({ week, staffOptions, onChanged, onRequestDelete }) => {
  const theme = useTheme();
  const notify = useNotification();
  const plan = week.plan;

  const [keyActivities, setKeyActivities] = useState(plan?.key_activities?.length ? plan.key_activities : []);
  const [coordinatorId, setCoordinatorId] = useState(plan?.coordinator?.id || '');
  const [rosterIds, setRosterIds] = useState(plan?.roster_staff?.map((s) => s.id) || []);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [titleDraft, setTitleDraft] = useState(plan?.title || '');
  const [savingTitle, setSavingTitle] = useState(false);

  useEffect(() => {
    setKeyActivities(plan?.key_activities?.length ? plan.key_activities : []);
    setCoordinatorId(plan?.coordinator?.id || '');
    setRosterIds(plan?.roster_staff?.map((s) => s.id) || []);
    setTitleDraft(plan?.title || '');
  }, [plan]);

  const rosterSelected = staffOptions.filter((s) => rosterIds.includes(s.id));

  const savePlan = async ({ title = plan?.title, activities = keyActivities, coordinator = coordinatorId, roster = rosterIds }) => {
    const payload = {
      title,
      key_activities: activities.map((a) => a.trim()).filter(Boolean),
      coordinator_id: coordinator || null,
      roster_user_ids: roster,
    };
    try {
      const response = plan ? await updateWeekPlan(plan.id, payload) : await postWeekPlan(week.wk_id, payload);
      onChanged?.(response.data);
    } catch (error) {
      notify.error(error?.response?.data?.message || "Could not save this week's plan. Please try again.");
    }
  };

  const handleCoordinatorChange = (e) => {
    const value = e.target.value;
    setCoordinatorId(value);
    savePlan({ coordinator: value });
  };

  const handleRosterChange = (_e, value) => {
    const ids = value.map((v) => v.id);
    setRosterIds(ids);
    savePlan({ roster: ids });
  };

  const handleActivityBlur = (idx, value) => {
    const next = keyActivities.map((a, i) => (i === idx ? value : a));
    setKeyActivities(next);
    savePlan({ activities: next });
  };

  const handleAddActivity = () => setKeyActivities((prev) => [...prev, '']);

  const handleRemoveActivity = (idx) => {
    const next = keyActivities.filter((_, i) => i !== idx);
    setKeyActivities(next);
    savePlan({ activities: next });
  };

  const handleSaveTitle = async () => {
    if (!titleDraft.trim()) {
      notify.warning("Please give this week's plan a title.");
      return;
    }
    setSavingTitle(true);
    try {
      const payload = {
        title: titleDraft.trim(),
        key_activities: keyActivities.map((a) => a.trim()).filter(Boolean),
        coordinator_id: coordinatorId || null,
        roster_user_ids: rosterIds,
      };
      const response = plan ? await updateWeekPlan(plan.id, payload) : await postWeekPlan(week.wk_id, payload);
      onChanged?.(response.data);
      setNoteOpen(false);
    } catch (error) {
      notify.error(error?.response?.data?.message || 'Could not save this title. Please try again.');
    } finally {
      setSavingTitle(false);
    }
  };

  return (
    <>
      <TableRow hover>
        <TableCell sx={{ px: 1, verticalAlign: 'top' }}>
          <Chip
            label={weekShortLabel(week.week_name)}
            size="small"
            sx={{
              fontWeight: 700,
              fontSize: 11.5,
              bgcolor: theme.palette.mode === 'dark' ? 'rgba(99,102,241,0.16)' : '#EEF2FF',
              color: theme.palette.primary.main,
            }}
          />
        </TableCell>
        <TableCell sx={{ px: 1, fontSize: 12, verticalAlign: 'top', whiteSpace: 'nowrap' }}>
          {formatDateRange(week.start_date, week.end_date)}
        </TableCell>
        <TableCell sx={{ px: 1, fontSize: 12.5, fontWeight: 700, verticalAlign: 'top' }}>
          {plan?.title || <Typography sx={{ fontSize: 12, color: 'text.disabled' }}>Not planned yet</Typography>}
        </TableCell>
        <TableCell sx={{ px: 1, verticalAlign: 'top' }}>
          {!plan ? (
            <Typography sx={{ fontSize: 11.5, color: 'text.disabled' }}>Set a title first</Typography>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              {keyActivities.map((activity, idx) => (
                <Box key={idx} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <TextField
                    variant="standard"
                    placeholder="Activity"
                    defaultValue={activity}
                    onBlur={(e) => handleActivityBlur(idx, e.target.value)}
                    InputProps={{ disableUnderline: false, sx: { fontSize: 11.5 } }}
                    fullWidth
                  />
                  <IconButton size="small" onClick={() => handleRemoveActivity(idx)}>
                    <IconX size={13} />
                  </IconButton>
                </Box>
              ))}
              <Button
                size="small"
                startIcon={<IconPlus size={13} />}
                onClick={handleAddActivity}
                sx={{ textTransform: 'none', fontSize: 11, alignSelf: 'flex-start', py: 0 }}
              >
                Add activity
              </Button>
            </Box>
          )}
        </TableCell>
        <TableCell sx={{ px: 1, verticalAlign: 'top' }}>
          <FormControl fullWidth size="small" disabled={!plan}>
            <Select
              value={coordinatorId}
              displayEmpty
              onChange={handleCoordinatorChange}
              sx={{ fontSize: 12.5, '& .MuiSelect-select': { py: 0.5 } }}
            >
              <MenuItem value="">
                <em>{plan ? 'None' : 'Set a title first'}</em>
              </MenuItem>
              {staffOptions.map((s) => (
                <MenuItem key={s.id} value={s.id} sx={{ fontSize: 12.5 }}>
                  {s.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </TableCell>
        <TableCell sx={{ px: 1, verticalAlign: 'top', minWidth: 200 }}>
          <Autocomplete
            multiple
            disabled={!plan}
            size="small"
            options={staffOptions}
            value={rosterSelected}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            getOptionLabel={(s) => s.name}
            onChange={handleRosterChange}
            renderTags={(value, getTagProps) =>
              value.map((option, index) => (
                <Chip size="small" label={option.name} {...getTagProps({ index })} key={option.id} sx={{ fontSize: 11 }} />
              ))
            }
            renderInput={(params) => (
              <TextField {...params} placeholder={plan ? 'Add staff' : 'Set a title first'} variant="standard" />
            )}
          />
        </TableCell>
        <TableCell sx={{ px: 1, verticalAlign: 'top' }} align="center">
          <IconButton size="small" onClick={(e) => setMenuAnchor(e.currentTarget)}>
            <IconDotsVertical size={16} />
          </IconButton>
          <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
            <MenuItem
              onClick={() => {
                setMenuAnchor(null);
                setNoteOpen(true);
              }}
            >
              {plan ? <IconNotes size={16} style={{ marginRight: 8 }} /> : <IconClipboardText size={16} style={{ marginRight: 8 }} />}
              {plan ? 'Edit Title' : 'Plan This Week'}
            </MenuItem>
            {plan && (
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  onRequestDelete(plan.id, week.week_name);
                }}
                sx={{ color: 'error.main' }}
              >
                <IconTrash size={16} style={{ marginRight: 8 }} />
                Delete
              </MenuItem>
            )}
          </Menu>
        </TableCell>
      </TableRow>

      <Dialog open={noteOpen} onClose={() => setNoteOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {plan ? 'Edit Title' : 'Plan This Week'} — {week.week_name}
        </DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label="Title (Week Focus)"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setNoteOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button variant="contained" onClick={handleSaveTitle} disabled={savingTitle} sx={{ textTransform: 'none', fontWeight: 700 }}>
            {savingTitle ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default WeekPlanRow;
