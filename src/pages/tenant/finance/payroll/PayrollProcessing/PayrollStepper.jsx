import React from 'react';
import { Box, Typography, Tooltip, useTheme } from '@mui/material';
import { IconCheck, IconChevronDown } from '@tabler/icons';

// "Select Period" has no content screen of its own — its fields live inline
// at the top of "Generate Payroll" (the period is chosen *as part of*
// generating payroll, not as a separate click-through step) — but the
// design still shows both pills highlighted together while the user is on
// that screen, so `activeStep`/`maxStep`/`onStepChange` stay 0-indexed over
// the 4 real content steps and idx 0/1 both map to content step 0 here.
const DISPLAY_STEPS = ['Select Period', 'Generate Payroll', 'Review & Approve', 'Process Payment', 'Publish Payslips'];

// Explains why a not-yet-reached step is locked — shown on hover so a user
// who tries to jump ahead (e.g. straight to Process Payment) understands
// what's still missing instead of just finding the click does nothing.
const LOCKED_REASON = {
  0: 'Generate payroll for this period first.',
  1: 'Review & approve this payroll before processing payment.',
  2: 'This payroll must be reviewed and approved before payment can be processed.',
  3: 'Payment must be processed before payslips can be published.',
};

// Mirrors the CEO design's connected-circle wizard header — reused as-is
// across every step of Payroll Processing. `maxStep` is the furthest step
// unlocked so far; only steps <= maxStep are clickable (normal wizard
// progression, no skipping ahead of work not yet done).
const PayrollStepper = ({ activeStep, maxStep, onStepChange }) => {
  const theme = useTheme();

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', overflowX: 'auto', py: 0.5 }}>
      {DISPLAY_STEPS.map((label, idx) => {
        const contentStep = idx <= 1 ? 0 : idx - 1;
        const isDone = idx <= 1 ? activeStep > 0 : contentStep < activeStep;
        const isActive = idx <= 1 ? activeStep === 0 : contentStep === activeStep;
        const isClickable = contentStep <= maxStep;

        const step = (
          <Box
            onClick={() => isClickable && onStepChange(contentStep)}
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
        );

        return (
          <React.Fragment key={label}>
            {isClickable ? (
              step
            ) : (
              <Tooltip title={LOCKED_REASON[contentStep] ?? ''}>
                <span>{step}</span>
              </Tooltip>
            )}
            {idx < DISPLAY_STEPS.length - 1 && (
              <Box sx={{ width: 28, height: 2, bgcolor: isDone ? '#16A34A' : theme.palette.divider, flexShrink: 0, mx: 0.5 }} />
            )}
          </React.Fragment>
        );
      })}
    </Box>
  );
};

export default PayrollStepper;
