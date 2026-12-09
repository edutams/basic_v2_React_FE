import React, { useState } from 'react';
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
  Tooltip,
  useTheme,
} from '@mui/material';
import { IconDotsVertical, IconNotes, IconTrash, IconPlus, IconX, IconClipboardText, IconMail } from '@tabler/icons';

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
 * One term-plan row. Coordinator, Key Activities and Roster are all
 * directly editable in place (select/list/chips), but editing them only
 * updates the DRAFT the parent holds for this week — nothing hits the
 * server until the shared "Save" button (in the toolbar) is clicked, or the
 * parent's backstop auto-save fires. `dirty` (passed down from the parent,
 * which is the only place that can compare a draft against its last-saved
 * snapshot) drives the rotating dashed-orange border + "not saved yet" cue.
 * The week's Title still goes through its own small dialog (there's
 * otherwise no field left to open a bigger editor for), but its own "Save"
 * click now also just writes into the draft rather than calling the API.
 */
const WeekPlanRow = ({
  week,
  staffOptions,
  draft,
  dirty,
  highlighted = false,
  onDraftChange,
  onRequestDelete,
  onPreviewEmail,
}) => {
  const theme = useTheme();
  const plan = week.plan;

  const [menuAnchor, setMenuAnchor] = useState(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [titleDraft, setTitleDraft] = useState(draft?.title || '');

  const keyActivities = draft?.key_activities || [];
  const coordinatorId = draft?.coordinator_id || '';
  const rosterIds = draft?.roster_user_ids || [];
  const hasTitle = Boolean(draft?.title);

  const rosterSelected = staffOptions.filter((s) => rosterIds.includes(s.id));

  const handleCoordinatorChange = (e) => {
    onDraftChange({ coordinator_id: e.target.value });
  };

  const handleRosterChange = (_e, value) => {
    onDraftChange({ roster_user_ids: value.map((v) => v.id) });
  };

  const handleActivityBlur = (idx, value) => {
    onDraftChange({ key_activities: keyActivities.map((a, i) => (i === idx ? value : a)) });
  };

  const handleAddActivity = () => onDraftChange({ key_activities: [...keyActivities, ''] });

  const handleRemoveActivity = (idx) => {
    onDraftChange({ key_activities: keyActivities.filter((_, i) => i !== idx) });
  };

  const openTitleDialog = () => {
    setTitleDraft(draft?.title || '');
    setNoteOpen(true);
  };

  const handleSaveTitle = () => {
    if (!titleDraft.trim()) return;
    onDraftChange({ title: titleDraft.trim() });
    setNoteOpen(false);
  };

  const dirtyRowSx = dirty
    ? {
        outline: '2px dashed #F59E0B',
        outlineOffset: '-2px',
        animation: 'weekPlanRowPulse 2.5s linear infinite',
        '@keyframes weekPlanRowPulse': {
          '0%': { outlineColor: '#F59E0B' },
          '50%': { outlineColor: '#FDBA74' },
          '100%': { outlineColor: '#F59E0B' },
        },
      }
    : {};

  // Deep-linked in from elsewhere (e.g. the dashboard's "Nothing posted for
  // this week yet" prompt) — a distinct solid blue ring + tint so it never
  // reads as the dashed-orange "unsaved changes" state above, with a
  // transition so the fade-out (triggered by the parent a few seconds
  // later) is smooth rather than an abrupt cut.
  const highlightRowSx = highlighted
    ? {
        outline: '2px solid #2563EB',
        outlineOffset: '-2px',
        backgroundColor: theme.palette.mode === 'dark' ? 'rgba(37,99,235,0.14)' : '#EFF6FF',
      }
    : {};

  return (
    <>
      <TableRow
        hover
        id={`week-row-${week.wk_id}`}
        sx={{ transition: 'background-color 1.5s ease, outline-color 1.5s ease', ...highlightRowSx, ...dirtyRowSx }}
      >
        <TableCell sx={{ px: 1, verticalAlign: 'top' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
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
            {dirty && (
              <Tooltip title="Unsaved changes — click Save in the toolbar to keep them.">
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    bgcolor: '#F59E0B',
                    flexShrink: 0,
                    animation: 'weekPlanDotPulse 1.4s ease-in-out infinite',
                    '@keyframes weekPlanDotPulse': {
                      '0%, 100%': { opacity: 1 },
                      '50%': { opacity: 0.35 },
                    },
                  }}
                />
              </Tooltip>
            )}
          </Box>
        </TableCell>
        <TableCell sx={{ px: 1, fontSize: 12, verticalAlign: 'top', whiteSpace: 'nowrap' }}>
          {formatDateRange(week.start_date, week.end_date)}
        </TableCell>
        <TableCell sx={{ px: 1, fontSize: 12.5, fontWeight: 700, verticalAlign: 'top' }}>
          {hasTitle ? draft.title : <Typography sx={{ fontSize: 12, color: 'text.disabled' }}>Not planned yet</Typography>}
        </TableCell>
        <TableCell sx={{ px: 1, verticalAlign: 'top' }}>
          {!hasTitle ? (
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
          <FormControl fullWidth size="small" disabled={!hasTitle}>
            <Select
              value={coordinatorId}
              displayEmpty
              onChange={handleCoordinatorChange}
              sx={{ fontSize: 12.5, '& .MuiSelect-select': { py: 0.5 } }}
            >
              <MenuItem value="">
                <em>{hasTitle ? 'None' : 'Set a title first'}</em>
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
            disabled={!hasTitle}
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
              <TextField {...params} placeholder={hasTitle ? 'Add staff' : 'Set a title first'} variant="standard" />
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
                openTitleDialog();
              }}
            >
              {plan ? <IconNotes size={16} style={{ marginRight: 8 }} /> : <IconClipboardText size={16} style={{ marginRight: 8 }} />}
              {plan ? 'Edit Title' : 'Plan This Week'}
            </MenuItem>
            {plan && (
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  onPreviewEmail(plan.id);
                }}
              >
                <IconMail size={16} style={{ marginRight: 8 }} />
                Preview Email
              </MenuItem>
            )}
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
          <Button variant="contained" onClick={handleSaveTitle} disabled={!titleDraft.trim()} sx={{ textTransform: 'none', fontWeight: 700 }}>
            Use This Title
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default WeekPlanRow;
