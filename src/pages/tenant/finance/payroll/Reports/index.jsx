import React, { useState } from 'react';
import { Box, Typography, Tabs, Tab, useTheme } from '@mui/material';
import { IconChartBar } from '@tabler/icons';
import PageContainer from '@/components/container/PageContainer';
import ParentCard from '@/components/shared/ParentCard';
import PayrollOverviewTab from './PayrollOverviewTab';
import PaymentReportTab from './PaymentReportTab';
import StaffPayslipAccessTab from './StaffPayslipAccessTab';

const Reports = () => {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState(0);

  return (
    <PageContainer
      title="Payroll Reports"
      description="Analyse payroll cost, staff salary and payments, generate payment advice and access staff payslips."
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
            <IconChartBar size={24} />
          </Box>
          <Box>
            <Typography sx={{ fontSize: { xs: 18, md: 22 }, fontWeight: 700 }}>Payroll Reports</Typography>
            <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
              Analyse payroll cost, staff salary and payments, generate payment advice and access staff payslips.
            </Typography>
          </Box>
        </Box>

        <ParentCard
          sx={{
            '& .MuiCardHeader-root': { pb: 0.5, pt: 1.5, px: 1.75 },
            '& .MuiCardContent-root': { p: 1.75, pt: 1.5, '&:last-child': { pb: 1.5 } },
          }}
          title={
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: 1,
                borderColor: 'divider',
                width: '100%',
              }}
            >
              <Tabs
                value={activeTab}
                onChange={(_, v) => setActiveTab(v)}
                variant="scrollable"
                scrollButtons="auto"
                sx={{
                  '& .MuiTab-root': {
                    textTransform: 'none',
                    fontWeight: 600,
                    fontSize: '14.5px',
                    py: 1.5,
                  },
                }}
              >
                <Tab label="Payroll Overview" />
                <Tab label="Payment Report & Advice" />
                <Tab label="Staff Payslip Access" />
              </Tabs>
            </Box>
          }
        >
          {activeTab === 0 && <PayrollOverviewTab onNavigateTab={setActiveTab} />}
          {activeTab === 1 && <PaymentReportTab />}
          {activeTab === 2 && <StaffPayslipAccessTab />}
        </ParentCard>
      </Box>
    </PageContainer>
  );
};

export default Reports;
