import React from 'react';
import { Box, Typography, Paper, Skeleton, useTheme } from '@mui/material';
import PropTypes from 'prop-types';

// Shared white rounded panel used by every Bursary Reports section
// (Revenue Trajectory, Fees Collections, Intelligence Insight, Search
// Student, Class Collection Performance, Term Revenue Summary) — icon
// square + title + optional right-aligned header content (filters, badge),
// matching the approved mockup's panel header pattern.
//
// loading renders a panel-shaped skeleton (icon + title placeholder, one
// rounded content block) — the same convention as BursaryOfficerDashboard's
// PanelSkeleton — never a generic grid-of-boxes skeleton.
const ReportSectionCard = ({ icon: Icon, iconBg, iconColor, title, headerRight, loading, skeletonHeight = 220, children, sx = {} }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  if (loading) {
    return (
      <Paper
        elevation={0}
        sx={{
          borderRadius: '14px',
          border: '1px solid',
          borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#94a3b8',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          bgcolor: isDark ? theme.palette.background.paper : '#ffffff',
          p: 2,
          height: '100%',
          ...sx,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1.5 }}>
          <Skeleton variant="rounded" width={34} height={34} />
          <Skeleton variant="text" width={150} height={18} />
        </Box>
        <Skeleton variant="rounded" height={skeletonHeight} sx={{ width: '100%' }} />
      </Paper>
    );
  }

  return (
    <Paper
      elevation={0}
      sx={{
        borderRadius: '14px',
        border: '1px solid',
        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#94a3b8',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        bgcolor: isDark ? theme.palette.background.paper : '#ffffff',
        p: 2,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        ...sx,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
          mb: 1.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          {Icon && (
            <Box
              sx={{
                width: 34,
                height: 34,
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: isDark ? 'rgba(255,255,255,0.08)' : (iconBg ?? '#F3E8FF'),
                color: isDark ? '#ffffff' : (iconColor ?? '#9333EA'),
                flexShrink: 0,
              }}
            >
              <Icon size={18} />
            </Box>
          )}
          <Typography sx={{ fontSize: 15, fontWeight: 700 }}>{title}</Typography>
        </Box>
        {headerRight}
      </Box>
      <Box sx={{ flex: 1, minHeight: 0 }}>{children}</Box>
    </Paper>
  );
};

ReportSectionCard.propTypes = {
  icon: PropTypes.elementType,
  iconBg: PropTypes.string,
  iconColor: PropTypes.string,
  title: PropTypes.node.isRequired,
  headerRight: PropTypes.node,
  loading: PropTypes.bool,
  skeletonHeight: PropTypes.number,
  children: PropTypes.node,
  sx: PropTypes.object,
};

export default ReportSectionCard;
