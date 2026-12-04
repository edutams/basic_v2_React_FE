import React, { useState } from 'react';
import { Box, Typography, Grid, TextField, Select, MenuItem, FormControl, Button, useTheme } from '@mui/material';
import { IconCalendar, IconArrowRight } from '@tabler/icons';

const SelectPeriod = ({ onAdvance }) => {
  const theme = useTheme();
  const [month, setMonth] = useState('2026-11');
  const [payrollType, setPayrollType] = useState('Regular Payroll');

  return (
    <Box sx={{ maxWidth: 560, mx: 'auto', py: 3 }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', mb: 3 }}>
        <Box
          sx={{
            width: 52,
            height: 52,
            borderRadius: '14px',
            bgcolor: theme.palette.primary.main,
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 1.5,
          }}
        >
          <IconCalendar size={26} />
        </Box>
        <Typography sx={{ fontWeight: 700, fontSize: 17 }}>Select Payroll Period</Typography>
        <Typography sx={{ fontSize: 13, color: 'text.secondary', mt: 0.5 }}>
          Choose the month and payroll type you want to generate salaries for.
        </Typography>
      </Box>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 13.5, mb: 0.75 }}>Payroll Month *</Typography>
          <TextField
            fullWidth
            size="small"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 13.5, mb: 0.75 }}>Payroll Type</Typography>
          <FormControl fullWidth size="small">
            <Select value={payrollType} onChange={(e) => setPayrollType(e.target.value)}>
              <MenuItem value="Regular Payroll">Regular Payroll</MenuItem>
              <MenuItem value="13th Month / Bonus">13th Month / Bonus</MenuItem>
              <MenuItem value="Arrears">Arrears</MenuItem>
            </Select>
          </FormControl>
        </Grid>
      </Grid>

      <Button
        fullWidth
        variant="contained"
        onClick={onAdvance}
        endIcon={<IconArrowRight size={17} />}
        sx={{ mt: 3, borderRadius: '8px', textTransform: 'none', fontWeight: 700, py: 1 }}
      >
        Continue to Generate Payroll
      </Button>
    </Box>
  );
};

export default SelectPeriod;
