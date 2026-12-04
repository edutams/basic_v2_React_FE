import React from 'react';
import { Box, Button, useTheme } from '@mui/material';

// The segmented "Payroll Details / Earnings Summary / ..." pill row that
// repeats inside every step's main card — a lighter-weight view switch
// within a step, not a page-level navigation tab.
const SubTabPills = ({ tabs, value, onChange }) => {
  const theme = useTheme();
  return (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
      {tabs.map(({ value: v, label, icon: Icon }) => {
        const active = value === v;
        return (
          <Button
            key={v}
            onClick={() => onChange(v)}
            variant={active ? 'contained' : 'outlined'}
            color={active ? 'primary' : 'inherit'}
            size="small"
            startIcon={Icon ? <Icon size={15} /> : undefined}
            sx={{
              borderRadius: '8px',
              textTransform: 'none',
              fontWeight: 700,
              fontSize: 12.5,
              borderColor: active ? 'transparent' : theme.palette.divider,
              color: active ? '#fff' : 'text.primary',
            }}
          >
            {label}
          </Button>
        );
      })}
    </Box>
  );
};

export default SubTabPills;
