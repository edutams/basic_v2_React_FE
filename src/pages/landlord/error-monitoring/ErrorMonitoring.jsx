import React, { useState } from 'react';
import { Box, Tab, Tabs } from '@mui/material';
import PageContainer from '@/components/container/PageContainer';
import Breadcrumb from '@/layouts/landlord/shared/breadcrumb/Breadcrumb';
import ErrorLogsTab from './ErrorLogsTab';
import WalletLogsTab from './WalletLogsTab';

const BCrumb = [
  { to: '/dashboard', title: 'Home' },
  { title: 'Error Monitoring' },
];

const ErrorMonitoring = () => {
  const [tab, setTab] = useState(0);

  return (
    <PageContainer title="Error Monitoring" description="Errors logged across every school, with Telegram alerts on new ones">
      <Breadcrumb
        title="Error Monitoring"
        subtitle="Errors logged across every school — a new error pings Telegram immediately, a recurring one just raises its count."
        items={BCrumb}
      />

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={tab} onChange={(_e, newValue) => setTab(newValue)}>
          <Tab label="Error Logs" id="tab-0" />
          <Tab label="Wallet Logs" id="tab-1" />
        </Tabs>
      </Box>

      {tab === 0 ? <ErrorLogsTab /> : <WalletLogsTab />}
    </PageContainer>
  );
};

export default ErrorMonitoring;
