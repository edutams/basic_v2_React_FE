import React, { useEffect, useState } from 'react';
import { Paper, Box, Typography, Skeleton, useTheme } from '@mui/material';
import { IconCalendarEvent } from '@tabler/icons';
import { fetchMyRosterStatus } from '@/api/tenant/term-weeks/weekApi';

/**
 * "You're on duty this week" card for a staff member's own dashboard — the
 * staff-facing counterpart to the admin dashboard's Announcements card,
 * which already shows the current week's coordinator/roster to admins.
 * Renders nothing (not even a placeholder) when the logged-in user isn't
 * this week's coordinator or on its duty roster, so it never clutters a
 * dashboard for staff with nothing to see here.
 */
const MyRosterStatusCard = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    let active = true;
    fetchMyRosterStatus()
      .then((res) => {
        if (active) setStatus(res?.status ? res.data : null);
      })
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (!loading && !status) return null;

  return (
    <Paper
      elevation={0}
      sx={{
        p: 1.5,
        borderRadius: '14px',
        border: '1px solid',
        borderColor: isDark ? 'rgba(217,119,6,0.4)' : '#FCD34D',
        bgcolor: isDark ? 'rgba(217,119,6,0.14)' : '#FEF3C7',
        display: 'flex',
        gap: 1.25,
        alignItems: 'flex-start',
      }}
    >
      <IconCalendarEvent size={20} color="#D97706" style={{ flexShrink: 0, marginTop: 2 }} />
      <Box sx={{ minWidth: 0 }}>
        {loading ? (
          <>
            <Skeleton variant="text" width="70%" />
            <Skeleton variant="text" width="90%" />
          </>
        ) : (
          <>
            <Typography sx={{ fontWeight: 800, fontSize: 13, color: isDark ? '#fff' : '#92400E' }}>
              {status.is_coordinator && status.is_on_roster
                ? "You're this week's coordinator and on duty"
                : status.is_coordinator
                  ? "You're this week's coordinator"
                  : "You're on duty this week"}
            </Typography>
            <Typography sx={{ fontSize: 11.5, color: isDark ? 'rgba(255,255,255,0.75)' : '#92400E', mt: 0.25 }}>
              {status.week_name} ({status.date_range}){status.title ? ` — ${status.title}` : ''}
            </Typography>
          </>
        )}
      </Box>
    </Paper>
  );
};

export default MyRosterStatusCard;
