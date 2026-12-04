import React, { useState } from 'react';
import { Box, Typography, useTheme } from '@mui/material';
import { IconReportMoney } from '@tabler/icons';
import PageContainer from '@/components/container/PageContainer';
import ParentCard from '@/components/shared/ParentCard';
import PayrollStepper from './PayrollStepper';
import SelectPeriod from './steps/SelectPeriod';
import GeneratePayroll from './steps/GeneratePayroll';
import ReviewApprove from './steps/ReviewApprove';
import ProcessPayment from './steps/ProcessPayment';
import PublishPayslips from './steps/PublishPayslips';

const PayrollProcessing = () => {
  const theme = useTheme();
  const [activeStep, setActiveStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);

  const goTo = (step) => {
    setActiveStep(step);
    setMaxStep((prev) => Math.max(prev, step));
  };
  const advance = () => goTo(Math.min(activeStep + 1, 4));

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
          {activeStep === 0 && <SelectPeriod onAdvance={advance} />}
          {activeStep === 1 && <GeneratePayroll onAdvance={advance} />}
          {activeStep === 2 && <ReviewApprove onAdvance={advance} />}
          {activeStep === 3 && <ProcessPayment onBack={() => goTo(2)} onAdvance={advance} />}
          {activeStep === 4 && <PublishPayslips />}
        </ParentCard>
      </Box>
    </PageContainer>
  );
};

export default PayrollProcessing;
