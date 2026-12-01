import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box,
  Typography,
  CircularProgress,
  Alert,
} from '@mui/material';
import { fetchWeekActivities, postWeekActivity, updateWeekActivity } from '@/api/tenant/term-weeks/weekApi';

/**
 * Lets staff describe what the school is doing for a given week
 * (week_terms row) — the "Weekly Activity" action on the Generate Week
 * card. Prefills with the most recently posted activity for that week (if
 * any) and updates it in place rather than creating a new one every time
 * the same week is edited twice.
 */
const WeeklyActivityModal = ({ open, onClose, weekTerm, onSaved, onError }) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [activityId, setActivityId] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (!open || !weekTerm?.wk_id) return;
    setLoading(true);
    setError('');
    fetchWeekActivities(weekTerm.wk_id)
      .then((res) => {
        const latest = res?.data?.[0];
        setActivityId(latest?.id || null);
        setTitle(latest?.title || '');
        setDescription(latest?.description || '');
      })
      .catch(() => setError('Could not load this week’s activity.'))
      .finally(() => setLoading(false));
  }, [open, weekTerm?.wk_id]);

  const handleSave = () => {
    if (!title.trim()) {
      setError('Please give this week’s activity a title.');
      return;
    }
    setSaving(true);
    setError('');
    const payload = { title: title.trim(), description: description.trim() || null };
    const request = activityId ? updateWeekActivity(activityId, payload) : postWeekActivity(weekTerm.wk_id, payload);
    request
      .then((res) => {
        onSaved?.(res?.data);
        onClose();
      })
      .catch(() => {
        setError('Could not save this activity. Please try again.');
        onError?.();
      })
      .finally(() => setSaving(false));
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Weekly Activity — {weekTerm?.week_name}</DialogTitle>
      <DialogContent>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 2 }}>
          Describe what the school is doing this week — this shows on the admin dashboard's
          Announcements card for the current week.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress size={22} />
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="Title"
              fullWidth
              size="small"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Mid-term tests begin"
            />
            <TextField
              label="Details (optional)"
              fullWidth
              size="small"
              multiline
              minRows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Anything else parents/staff should know about this week"
            />
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={loading || saving}
          startIcon={saving ? <CircularProgress size={14} color="inherit" /> : null}
          sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
        >
          {activityId ? 'Update' : 'Post'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default WeeklyActivityModal;
