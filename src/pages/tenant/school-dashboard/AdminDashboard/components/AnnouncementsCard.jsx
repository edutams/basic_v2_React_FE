import React from 'react';
import { Box, Typography, Paper, Stack, Button, useTheme, Skeleton } from '@mui/material';
import { CampaignOutlined, ArrowForward, Autorenew } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

/**
 * Announcements Card Component — the top slot is always reserved for the
 * current school week's "Weekly Activity" post (from Generate Week on the
 * School Calendar), changing automatically every week. When nothing has
 * been posted yet for the current week, an orange reminder replaces it
 * instead of silently showing nothing.
 */
const AnnouncementsCard = ({
  weeklyActivity = null,
  weekTermId = null,
  coordinatorName = null,
  rosterNames = [],
  loading = false,
  onPostActivity,
  onViewAllAnnouncements,
}) => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const announcements = weeklyActivity
    ? [
        {
          id: `week-activity-${weeklyActivity.id}`,
          title: weeklyActivity.title,
          content: weeklyActivity.description || 'No further details posted for this week.',
          date: weeklyActivity.created_at
            ? new Date(weeklyActivity.created_at).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
            : '',
          color: '#2563eb',
          bg: '#eff6ff',
        },
      ]
    : [];

  return (
    <Paper
      elevation={0}
      sx={{
        p: 1,
        borderRadius: '14px',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: isDark ? theme.palette.background.paper : '#ffffff',
        border: '1px solid',
        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
        boxShadow: '0 2px 4px rgba(15, 23, 42, 0.04)',
      }}
    >
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1.5, flexShrink: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CampaignOutlined sx={{ fontSize: 18, color: '#16a34a' }} />
            <Typography
              sx={{
                fontSize: '11px',
                fontWeight: 800,
                color: isDark ? 'rgba(255,255,255,0.6)' : '#64748b',
                textTransform: 'uppercase',
                letterSpacing: 0.5,
              }}
            >
              WEEKLY ACTIVITY
            </Typography>
          </Box>
          <Button
            size='small'
            onClick={() =>
              onViewAllAnnouncements
                ? onViewAllAnnouncements()
                : navigate('/school-calendar', { state: { tab: 2, highlightWeekTermId: weekTermId } })
            }
            endIcon={<ArrowForward sx={{ fontSize: '14px !important' }} />}
            sx={{ fontSize: '12px' }}
          >
            View All
          </Button>
        </Box>

        {/* Announcement items list */}
        <Stack spacing={0} sx={{ flex: 1, minHeight: 0, overflowY: 'auto', '&::-webkit-scrollbar': { width: 4 }, '&::-webkit-scrollbar-thumb': { bgcolor: '#d1d5db', borderRadius: 4 } }}>
          {loading ? (
            <Box sx={{ py: 1.25 }}>
              <Skeleton variant="text" width="60%" />
              <Skeleton variant="text" width="90%" />
              <Skeleton variant="text" width="40%" />
            </Box>
          ) : !weeklyActivity ? (
            <Box
              onClick={
                onPostActivity ||
                (() =>
                  navigate('/school-calendar', {
                    state: { tab: 2, highlightWeekTermId: weekTermId },
                  }))
              }
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                p: 1.25,
                borderRadius: '10px',
                bgcolor: '#fff7ed',
                border: '1px solid #fdba74',
                cursor: 'pointer',
                '&:hover': { bgcolor: '#ffedd5' },
              }}
            >
              <Autorenew sx={{ fontSize: 18, color: '#c2410c' }} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: '12.5px', fontWeight: 800, color: '#9a3412' }}>
                  Nothing posted for this week yet
                </Typography>
                <Typography sx={{ fontSize: '11px', color: '#c2410c' }}>
                  Click here to post what's happening this school week.
                </Typography>
              </Box>
            </Box>
          ) : (
            announcements.map((item, index) => (
            <Stack
              key={item.id}
              direction="row"
              spacing={1.25}
              alignItems="flex-start"
              sx={{
                py: 1.25,
                borderBottom: index < announcements.length - 1 ? '1px solid' : 'none',
                borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9',
              }}
            >
              <Box
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: '8px',
                  bgcolor: isDark ? 'rgba(255,255,255,0.08)' : item.bg,
                  color: isDark ? '#ffffff' : item.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  mt: 0.25,
                }}
              >
                <CampaignOutlined sx={{ fontSize: 18 }} />
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: '12.5px', fontWeight: 800, color: isDark ? '#ffffff' : '#0f172a', lineHeight: 1.2 }}>
                  {item.title}
                </Typography>
                <Typography sx={{ fontSize: '11px', color: isDark ? 'rgba(255,255,255,0.65)' : '#475569', lineHeight: 1.3, mt: 0.25 }}>
                  {item.content}
                </Typography>
                {(coordinatorName || rosterNames.length > 0) && (
                  <Box sx={{ mt: 0.5, display: 'flex', flexDirection: 'column', gap: 0.1 }}>
                    {coordinatorName && (
                      <Typography sx={{ fontSize: '10.5px', color: isDark ? 'rgba(255,255,255,0.6)' : '#334155' }}>
                        <strong>Coordinator:</strong> {coordinatorName}
                      </Typography>
                    )}
                    {rosterNames.length > 0 && (
                      <Typography sx={{ fontSize: '10.5px', color: isDark ? 'rgba(255,255,255,0.6)' : '#334155' }}>
                        <strong>On Duty:</strong> {rosterNames.join(', ')}
                      </Typography>
                    )}
                  </Box>
                )}
                <Typography sx={{ fontSize: '10px', fontWeight: 600, color: '#94a3b8', mt: 0.5 }}>
                  {item.date}
                </Typography>
              </Box>
            </Stack>
            ))
          )}
        </Stack>
      </Box>
    </Paper>
  );
};

export default AnnouncementsCard;
