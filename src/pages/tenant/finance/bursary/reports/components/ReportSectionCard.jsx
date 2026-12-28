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
//
// Every card gets the same fixed height (not height:'100%', which only
// looks uniform when the Grid row happens to stretch every sibling to its
// tallest member) — a long table doesn't push the card taller than its
// neighbours, it scrolls internally instead.
const ReportSectionCard = ({ icon: Icon, iconBg, iconColor, title, headerRight, loading, height = 340, skeletonHeight = 220, children, sx = {} }) => {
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
          height,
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
        height,
        display: 'flex',
        flexDirection: 'column',
        // A card's content (e.g. the trajectory chart's negative-margin
        // trick to reach the border) can visually bleed past this
        // rounded-corner panel — clip it here instead of letting it widen
        // the page and cause a horizontal scrollbar.
        overflow: 'hidden',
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
          flexShrink: 0,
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
      {/* Top-anchored, not centered: a table/form with few rows floating in
          the middle of the box looks wrong, so any slack from a fixed
          height just shows as blank space below instead. Content that
          actually wants to fill the box (the trajectory chart) centers
          itself internally instead of relying on this wrapper to do it. */}
      <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto' }}>{children}</Box>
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
  height: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  skeletonHeight: PropTypes.number,
  children: PropTypes.node,
  sx: PropTypes.object,
};

export default ReportSectionCard;
