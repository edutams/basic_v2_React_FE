import React from 'react';
import { Box, Typography, Chip, useTheme, alpha } from '@mui/material';

// Same colorIndex palette StatCard's schemeMap uses, so an info-bar badge and
// a stat card never disagree on what "blue" or "green" means on this page.
const ITEM_COLORS = [
  { bg: '#DBEAFE', color: '#2563EB' },
  { bg: '#DCFCE7', color: '#16A34A' },
  { bg: '#F3E8FF', color: '#9333EA' },
  { bg: '#FEF3C7', color: '#D97706' },
  { bg: '#FEE2E2', color: '#DC2626' },
];

// The read-only "Payroll Period / Payroll Type / Staff / Status" summary
// strip shown at the top of every step from Review & Approve onward — one
// bordered pill-shaped bar with an icon badge per segment, divided by thin
// vertical rules, instead of plain label/value text floating on the page.
const PayrollInfoBar = ({ items }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'stretch',
        bgcolor: isDark ? 'rgba(255,255,255,0.03)' : theme.palette.background.paper,
        border: '1px solid',
        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1',
        borderRadius: '14px',
        mb: 2,
        overflow: 'hidden',
      }}
    >
      {items.map((item, idx) => {
        const palette = ITEM_COLORS[idx % ITEM_COLORS.length];
        return (
        <React.Fragment key={item.label}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 2.25, py: 1.25, flex: '1 1 160px', minWidth: 150 }}>
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: '10px',
                bgcolor: isDark ? alpha(palette.color, 0.22) : palette.bg,
                color: palette.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <item.icon size={18} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{item.label}</Typography>
              {item.isStatus ? (
                <Chip
                  label={item.value}
                  size="small"
                  sx={{
                    bgcolor: item.statusBg || '#FEF3C7',
                    color: item.statusColor || '#92400E',
                    fontWeight: 700,
                    borderRadius: '6px',
                    height: 20,
                    fontSize: 11,
                    mt: 0.25,
                  }}
                />
              ) : (
                <Typography sx={{ fontWeight: 800, fontSize: 14.5 }} noWrap>
                  {item.value}
                </Typography>
              )}
            </Box>
          </Box>
          {idx < items.length - 1 && (
            <Box sx={{ width: '1px', bgcolor: isDark ? 'rgba(255,255,255,0.12)' : '#CBD5E1', my: 1.25, flexShrink: 0 }} />
          )}
        </React.Fragment>
        );
      })}
    </Box>
  );
};

export default PayrollInfoBar;
