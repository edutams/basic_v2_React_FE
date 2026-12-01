import * as React from 'react';
import PageContainer from '@/components/container/PageContainer';
import Breadcrumb from '@/layouts/landlord/shared/breadcrumb/Breadcrumb';

import { Grid } from '@mui/material';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Box from '@mui/material/Box';
import CardContent from '@mui/material/CardContent';
import Divider from '@mui/material/Divider';

// components
import { IconSchool, IconUserCircle } from '@tabler/icons';
import BlankCard from '@/components/shared/BlankCard';
// Notifications/Bills/Security tabs disabled on request (not ready yet).
// import { IconArticle, IconBell, IconLock } from '@tabler/icons';
// import NotificationTab from '@/components/tenant/account-setting/NotificationTab';
// import BillsTab from '@/components/tenant/account-setting/BillsTab';
// import SecurityTab from '@/components/tenant/account-setting/SecurityTab';
import AccountTab from '@/components/tenant/account-setting/AccountTab';
import SchoolTab from '@/components/tenant/account-setting/SchoolTab';
import { usePermissions } from '@/context/TenantContext/permissions';

const BCrumb = [
  {
    to: '/',
    title: 'Home',
  },
  {
    title: 'Account Setting',
  },
];

function TabPanel(props) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && <Box>{children}</Box>}
    </div>
  );
}

function a11yProps(index) {
  return {
    id: `simple-tab-${index}`,
    'aria-controls': `simple-tabpanel-${index}`,
  };
}

const AccountSetting = () => {
  const [value, setValue] = React.useState(0);
  const { can } = usePermissions();
  const canManageSchoolProfile = can('setup.school.profile');

  const handleChange = (event, newValue) => {
    setValue(newValue);
  };

  return (
    <PageContainer title="Account Setting" description="this is Account Setting page">
      {/* breadcrumb */}
      <Breadcrumb title="Account Setting" items={BCrumb} />
      {/* end breadcrumb */}

      <Grid container spacing={3}>
        <Grid size={12}>
          <BlankCard>
            <Box sx={{ maxWidth: { xs: 320, sm: canManageSchoolProfile ? 600 : 480 } }}>
              <Tabs
                value={value}
                onChange={handleChange}
                scrollButtons="auto"
                aria-label="basic tabs example"
                variant="scrollable"
              >
                <Tab
                  iconPosition="start"
                  icon={<IconUserCircle size="22" />}
                  label="Account"
                  {...a11yProps(0)}
                />

                {/* Notifications/Bills/Security tabs disabled on request (not ready yet).
                <Tab
                  iconPosition="start"
                  icon={<IconBell size="22" />}
                  label="Notifications"
                  {...a11yProps(1)}
                />
                <Tab
                  iconPosition="start"
                  icon={<IconArticle size="22" />}
                  label="Bills"
                  {...a11yProps(2)}
                />
                <Tab
                  iconPosition="start"
                  icon={<IconLock size="22" />}
                  label="Security"
                  {...a11yProps(3)}
                />
                */}
                {canManageSchoolProfile && (
                  <Tab
                    iconPosition="start"
                    icon={<IconSchool size="22" />}
                    label="School"
                    {...a11yProps(1)}
                  />
                )}
              </Tabs>
            </Box>
            <Divider />
            <CardContent>
              <TabPanel value={value} index={0}>
                <AccountTab />
              </TabPanel>
              {/* Notifications/Bills/Security tabs disabled on request (not ready yet).
              <TabPanel value={value} index={1}>
                <NotificationTab />
              </TabPanel>
              <TabPanel value={value} index={2}>
                <BillsTab />
              </TabPanel>
              <TabPanel value={value} index={3}>
                <SecurityTab />
              </TabPanel>
              */}
              {canManageSchoolProfile && (
                <TabPanel value={value} index={1}>
                  <SchoolTab />
                </TabPanel>
              )}
            </CardContent>
          </BlankCard>
        </Grid>
      </Grid>
    </PageContainer>
  );
};

export default AccountSetting;
