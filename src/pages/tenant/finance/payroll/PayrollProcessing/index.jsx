import React, { useEffect, useState } from 'react';
import { Box, Typography, useTheme } from '@mui/material';
import { IconReportMoney } from '@tabler/icons';
import PageContainer from '@/components/container/PageContainer';
import ParentCard from '@/components/shared/ParentCard';
import payrollProcessingApi from '@/api/tenant/payroll/payrollProcessingApi';
import PayrollStepper from './PayrollStepper';
import GeneratePayroll from './steps/GeneratePayroll';
import ReviewApprove from './steps/ReviewApprove';
import ProcessPayment from './steps/ProcessPayment';
import PublishPayslips from './steps/PublishPayslips';

// How far the stepper can be navigated is a fact about the run's real
// backend status, not just this session's click history — otherwise a
// page reload (or just revisiting an already-`reviewed`+ run) resets
// `maxStep` to 0 and strands the user on Review & Approve with no way to
// reach Process Payment / Publish Payslips even though the backend has
// already moved past that stage. `generated` still lands the user back on
// Generate Payroll (they explicitly click through via the sidebar action),
// but its pill is already unlocked for anyone who wants to jump ahead.
const STATUS_LANDING_STEP = { draft: 0, generated: 0, reviewed: 2, payment_processed: 3, published: 3 };
const STATUS_MAX_STEP = { draft: 0, generated: 1, reviewed: 2, payment_processed: 3, published: 3 };

const PayrollProcessing = () => {
  const theme = useTheme();
  const [activeStep, setActiveStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const [periodMonth, setPeriodMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [payrollType, setPayrollType] = useState('Regular Payroll');
  const [run, setRun] = useState(null);

  const goTo = (step) => {
    setActiveStep(step);
    setMaxStep((prev) => Math.max(prev, step));
  };
  const advance = () => goTo(Math.min(activeStep + 1, 3));

  // Changing the period/type while on Generate Payroll re-checks for an
  // existing run for that combination — no separate "Select Period" step
  // to click through first, the user lands directly on Generate Payroll.
  useEffect(() => {
    let cancelled = false;
    payrollProcessingApi
      .getRun({ periodMonth, payrollType })
      .then((existingRun) => {
        if (cancelled) return;
        setRun(existingRun);
        const status = existingRun?.status ?? 'draft';
        setActiveStep(STATUS_LANDING_STEP[status] ?? 0);
        setMaxStep(STATUS_MAX_STEP[status] ?? 0);
      })
      .catch(() => {
        if (!cancelled) {
          setRun(null);
          setActiveStep(0);
          setMaxStep(0);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [periodMonth, payrollType]);

  return (
    <PageContainer
      title="Payroll Processing"
      description="Generate, review, adjust and process staff salaries for a selected month."
    >
      <Box sx={{ mt: 1 }}>
        <Box sx={{ display: 'flex', gap: 1.5, mb: 2.5 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: '12px',
              bgcolor: theme.palette.primary.main,
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <IconReportMoney size={24} />
          </Box>
          <Box>
            <Typography sx={{ fontSize: { xs: 18, md: 22 }, fontWeight: 700 }}>Payroll Processing</Typography>
            <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
              Generate, review, adjust and process staff salaries for a selected month.
            </Typography>
          </Box>
        </Box>

        <ParentCard
          sx={{
            '& .MuiCardHeader-root': { pb: 1, pt: 1.25, px: 1.75 },
            '& .MuiCardContent-root': { p: 1.75, pt: 1.5, '&:last-child': { pb: 1.5 } },
          }}
          title={
            <Box sx={{ borderBottom: 1, borderColor: 'divider', width: '100%', pb: 1 }}>
              <PayrollStepper activeStep={activeStep} maxStep={maxStep} onStepChange={goTo} />
            </Box>
          }
        >
          {activeStep === 0 && (
            <GeneratePayroll
              periodMonth={periodMonth}
              payrollType={payrollType}
              onChangePeriodMonth={setPeriodMonth}
              onChangePayrollType={setPayrollType}
              run={run}
              setRun={setRun}
              onAdvance={advance}
            />
          )}
          {activeStep === 1 && <ReviewApprove run={run} setRun={setRun} onAdvance={advance} />}
          {activeStep === 2 && <ProcessPayment run={run} setRun={setRun} onBack={() => goTo(1)} onAdvance={advance} />}
          {activeStep === 3 && <PublishPayslips run={run} setRun={setRun} onBack={() => goTo(2)} />}
        </ParentCard>
      </Box>
    </PageContainer>
  );
};

export default PayrollProcessing;
