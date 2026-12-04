import React from 'react';
import { Box, Typography, useTheme } from '@mui/material';
import { IconCheck, IconChevronDown } from '@tabler/icons';

const STEPS = ['Select Period', 'Generate Payroll', 'Review & Approve', 'Process Payment', 'Publish Payslips'];

// Mirrors the CEO design's connected-circle wizard header — reused as-is
// across every step of Payroll Processing. `maxStep` is the furthest step
// unlocked so far; only steps <= maxStep are clickable (normal wizard
// progression, no skipping ahead of work not yet done).
const PayrollStepper = ({ activeStep, maxStep, onStepChange }) => {
  const theme = useTheme();

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', overflowX: 'auto', py: 0.5 }}>
      {STEPS.map((label, idx) => {
        const isDone = idx < activeStep;
        const isActive = idx === activeStep;
        const isClickable = idx <= maxStep;

        return (
          <React.Fragment key={label}>
            <Box
              onClick={() => isClickable && onStepChange(idx)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
                flexShrink: 0,
                cursor: isClickable ? 'pointer' : 'default',
                px: isActive ? 1.5 : 0,
                py: isActive ? 0.75 : 0,
                borderRadius: '20px',
                bgcolor: isActive ? theme.palette.primary.main : 'transparent',
              }}
            >
              <Box
                sx={{
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 12.5,
                  fontWeight: 700,
                  bgcolor: isDone ? '#16A34A' : isActive ? '#fff' : theme.palette.action.hover,
                  color: isDone ? '#fff' : isActive ? theme.palette.primary.main : theme.palette.text.disabled,
                }}
              >
                {isDone ? <IconCheck size={15} /> : idx + 1}
              </Box>
              <Typography
                sx={{
                  fontSize: 13.5,
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  color: isActive ? '#fff' : isDone ? theme.palette.text.primary : theme.palette.text.disabled,
                }}
              >
                {label}
              </Typography>
              {isActive && <IconChevronDown size={15} color="#fff" />}
            </Box>
            {idx < STEPS.length - 1 && (
              <Box sx={{ width: 28, height: 2, bgcolor: isDone ? '#16A34A' : theme.palette.divider, flexShrink: 0, mx: 0.5 }} />
            )}
          </React.Fragment>
        );
      })}
    </Box>
  );
};

export default PayrollStepper;
