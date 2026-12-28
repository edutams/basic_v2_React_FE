import React from 'react';
import { Box, MenuItem, Select, useTheme } from '@mui/material';
import { DUMMY_SESSIONS, DUMMY_TERM_OPTIONS } from '../constants';

const selectSx = (isDark) => ({
  borderRadius: '6px',
  fontSize: 12,
  fontWeight: 600,
  bgcolor: isDark ? 'rgba(255,255,255,0.06)' : '#F3F4F6',
  '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
  '& .MuiSelect-select': { py: 0.5, pr: '28px !important' },
});

// Compact Session + Term picker used inside a ReportSectionCard's
// headerRight slot (Fees Collections, Class Collection Performance) —
// independent of the page-level Previous/Current Term comparison pickers.
const SessionTermFilter = ({ sessionId, termId, onSessionChange, onTermChange }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Box sx={{ display: 'flex', gap: 0.75 }}>
      <Select value={sessionId} onChange={(e) => onSessionChange(e.target.value)} size="small" sx={{ ...selectSx(isDark), minWidth: 90 }}>
        {DUMMY_SESSIONS.map((s) => (
          <MenuItem key={s.id} value={s.id} sx={{ fontSize: 12 }}>
            {s.label}
          </MenuItem>
        ))}
      </Select>
      <Select value={termId} onChange={(e) => onTermChange(e.target.value)} size="small" sx={{ ...selectSx(isDark), minWidth: 110 }}>
        {DUMMY_TERM_OPTIONS.map((t) => (
          <MenuItem key={t.id} value={t.id} sx={{ fontSize: 12 }}>
            {t.label}
          </MenuItem>
        ))}
      </Select>
    </Box>
  );
};

export default SessionTermFilter;
