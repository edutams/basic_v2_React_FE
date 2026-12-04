import React from 'react';
import { Box, Typography, Chip, useTheme } from '@mui/material';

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
        bgcolor: isDark ? 'rgba(99,102,241,0.08)' : '#F5F7FF',
        border: '1px solid',
        borderColor: isDark ? 'rgba(99,102,241,0.25)' : '#DCE3FB',
        borderRadius: '14px',
        mb: 2,
        overflow: 'hidden',
      }}
    >
      {items.map((item, idx) => (
        <React.Fragment key={item.label}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 2.25, py: 1.25, flex: '1 1 160px', minWidth: 150 }}>
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: '10px',
                bgcolor: isDark ? 'rgba(99,102,241,0.18)' : '#E0E7FF',
                color: '#4338CA',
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
            <Box sx={{ width: '1px', bgcolor: isDark ? 'rgba(99,102,241,0.25)' : '#DCE3FB', my: 1.25, flexShrink: 0 }} />
          )}
        </React.Fragment>
      ))}
    </Box>
  );
};

export default PayrollInfoBar;
