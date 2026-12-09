import React, { useState, useEffect, useContext, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Box, Tab, Button, Grid, useTheme, Skeleton, Typography } from '@mui/material';
import { TabContext, TabList, TabPanel } from '@mui/lab';
import { IconLayoutDashboard, IconUsers, IconSchool, IconBuildingBank } from '@tabler/icons-react';
import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from '@/context/AgentContext/permissions';

import PageContainer from '@/components/container/PageContainer';
import Breadcrumb from '@/layouts/landlord/shared/breadcrumb/Breadcrumb';

import ProfileHeader from './components/ProfileHeader';
import StatCards from './components/StatCards';
import OverviewTab from './components/OverviewTab';
import TeamTab from './components/TeamTab';
import ManageTeamTab from './components/ManageTeamTab';
import TotalSchoolModal from './components/TotalSchoolModal';
import TotalTransactionModal from './components/TotalTransactionModal';
import TotalSubAgentModal from './components/TotalSubAgentModal';
import { AuthContext } from '@/context/AgentContext/auth';

import agentApi from '@/api/landlord/organizations/agent';
import activityLogApi from '@/api/landlord/activity-log/activityLogApi';
import { fetchTopRevenueTables } from './utils/topRevenueTables';
import SchoolsTab from './components/SchoolsTab/SchoolsTab';
import AgentModal from '@/components/landlord/add-agent/components/AgentModal';
import RegisterSchoolForm from '@/components/landlord/add-school/component/RegisterSchool';
import ReusableModal from '@/components/shared/ReusableModal';
import BankAccountDetailsTab from './components/BankAccountDetailsTab';

const AgentDashboard = () => {
  const { user: currentUser } = useAuth();
  const { can } = usePermissions();
  const location = useLocation();
  const id = currentUser?.organization?.id || currentUser?.organization_id;
  // Lets a caller (e.g. "Set up your wallet" on the Commission wallet
  // pages) land directly on a specific tab, most commonly Bank Account
  // Details (value "5"), instead of always opening on Overview.
  const [value, setValue] = useState(location.state?.activeTab || '1');
  const manageTeamRef = useRef(null);
  const [isSchoolModalOpen, setIsSchoolModalOpen] = useState(false);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [isSubAgentModalOpen, setIsSubAgentModalOpen] = useState(false);
  const [isAddAgentModalOpen, setIsAddAgentModalOpen] = useState(false);
  const [isAddSchoolModalOpen, setIsAddSchoolModalOpen] = useState(false);
  const theme = useTheme();
  const { user } = useContext(AuthContext);

  const isOwnProfile = true;
  const isDashboard = true;

  const [agentData, setAgentData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);

  // Analytics state for TotalSchoolModal
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  // Login activities (30 days) — its own endpoint, same one Analytical.jsx
  // uses, rather than duplicating the computation inside getAnalytics().
  const [loginActivities, setLoginActivities] = useState([]);

  useEffect(() => {
    const fetchAgentDetails = async () => {
      setIsLoading(true);
      try {
        const detailsResponse = await agentApi.getDetails(id);

        if (detailsResponse.status === true && detailsResponse.data) {
          const data = detailsResponse.data;

          const mappedData = {
            profile: {
              id: data.id,
              name: data.organization_name,
              handle: data.organization_email,
              level: `Level ${data.access_level} Partner`,
              status: data.status
                ? data.status.charAt(0).toUpperCase() + data.status.slice(1)
                : 'Inactive',
              image: data.image || '/assets/images/profile/user-1.jpg',
              primaryColor: data.primary_color || null,
            },
            stats: {
              totalTransaction: data.total_transaction_value || 0,
              transactionCount: data.transaction_count || 0,
              commission: data.commission || analytics?.commission || 0,
              volume: data.volume || analytics?.volume || 0,
              totalSchools: analytics?.totalSchools || 0,
              activeSchools: analytics?.activeSchools || 0,
              pendingSchools: analytics?.pendingSchools || 0,
              rejectedSchools: analytics?.rejectedSchools || 0,
              totalAgents: analytics?.totalAgents || 0,
              totalSubAgents: analytics?.totalSubAgents || 0,
              subAgentLevels: analytics?.subAgentLevels || 0,
            },
            schools: (data.tenants || []).map((tenant) => ({
              school: tenant.tenant_name || 'Unknown School',
              contact:
                tenant.administrator_info?.school_spa?.admin_phone || tenant.admin_phone || 'N/A',
              email:
                tenant.administrator_info?.school_spa?.admin_email || tenant.tenant_email || 'N/A',
              agent: data.organization_name,
              agentContact: data.organization_phone,
              agentEmail: data.organization_email,
              plan: tenant.plan?.name || 'Basic',
              population: tenant.population || 0,
              status: tenant.status
                ? tenant.status.charAt(0).toUpperCase() + tenant.status.slice(1)
                : 'Active',
            })),
            team: data.users || [],
            loginActivities: [],
            planDistribution: analytics?.planDistribution ?? [],
            recentOnboarding: (data.tenants || [])
              .slice()
              .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
              .slice(0, 5)
              .map((tenant) => ({
                school: tenant.tenant_name || 'Unknown School',
                agent: data.organization_name || '—',
                handle: data.organization_email || '—',
                created_at: tenant.created_at
                  ? new Date(tenant.created_at).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                    })
                  : '—',
              })),
            topAgents: [],
            topRevenueSchools: [],
            raw: data,
            leadUser: (data.users || []).find((u) => u.is_lead === 'yes') || null,
          };
          setAgentData(mappedData);
        }
      } catch (error) {
        console.error('Failed to fetch organization details', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (id) {
      fetchAgentDetails();
    } else {
      setIsLoading(false);
    }
  }, [id, refreshKey]);

  // Fetch analytics for TotalSchoolModal
  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await agentApi.getAnalytics();
        if (res.status) setAnalytics(res.data);
      } catch (e) {
        console.error('Failed to fetch analytics', e);
      } finally {
        setAnalyticsLoading(false);
      }
    };
    fetchAnalytics();
  }, [refreshKey]);

  useEffect(() => {
    const fetchLoginActivities = async () => {
      try {
        const res = await activityLogApi.getLoginActivities30Days();
        if (res.status) setLoginActivities(res.data);
      } catch (e) {
        console.error('Failed to fetch login activities', e);
      }
    };
    fetchLoginActivities();
  }, [refreshKey]);

  const [topRevenue, setTopRevenue] = useState({ topAgents: [], topRevenueSchools: [] });

  useEffect(() => {
    if (!id) return;
    fetchTopRevenueTables(id)
      .then(setTopRevenue)
      .catch((e) => console.error('Failed to fetch top revenue tables', e));
  }, [id, refreshKey]);

  const BCrumb = [{ to: '/dashboard', title: 'Home' }, { title: 'Dashboard' }];
  const isDark = theme.palette.mode === 'dark';

  const mergedStats = useMemo(
    () => ({
      ...(agentData?.stats || {}),
      totalSchools: analytics?.totalSchools || 0,
      activeSchools: analytics?.activeSchools || 0,
      pendingSchools: analytics?.pendingSchools || 0,
      rejectedSchools: analytics?.rejectedSchools || 0,
      totalAgents: analytics?.totalAgents || 0,
      totalSubAgents: analytics?.totalSubAgents || 0,
      subAgentLevels: analytics?.subAgentLevels || 0,
    }),
    [agentData?.stats, analytics],
  );

  return (
    <PageContainer
      title="Partner Dashboard"
      description="Detailed partner dashboard view"
    >
      <Breadcrumb title="Dashboard" items={BCrumb} />

        <Grid container spacing={2} mb={3}>
              <Grid item size={{ xs: 12, md: 4, lg: 4 }}>
                {isLoading ? (
                  <Skeleton variant="rounded" width={300} height={200} sx={{ borderRadius: 2 }} />
                ) : agentData ? (
                  <ProfileHeader
                    profile={agentData.profile}
                    onManageSchools={() => setValue('3')}
                    onManageAgent={() => setValue('2')}
                  />
                ) : (
                  <Skeleton variant="rounded" width={300} height={200} sx={{ borderRadius: 2 }} />
                )}
              </Grid>
              <Grid item size={{ xs: 12, md: 8, lg: 8 }}>
                <StatCards
                  stats={mergedStats}
                  onTransactionClick={() => setIsTransactionModalOpen(true)}
                  onSchoolClick={() => setIsSchoolModalOpen(true)}
                  onSubAgentClick={() => setIsSubAgentModalOpen(true)}
                  accessLevel={user?.organization?.access_level}
                  loadingTransaction={isLoading}
                  loadingSubAgents={analyticsLoading}
                  loadingSchools={analyticsLoading}
                />
              </Grid>
            </Grid>

        {agentData ? (
          <Box mt={3}>
            <Box
              sx={{
                bgcolor: isDark ? '#1e1e1e' : '#FFFFFF',
                borderRadius: '12px',
                overflow: 'hidden',
                border: isDark ? '1px solid #333' : '1px solid #E2E8F0',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.05)',
              }}
            >
              <TabContext value={value}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 1,
                    borderBottom: 1,
                    borderColor: isDark ? '#333' : '#E2E8F0',
                    bgcolor: isDark ? '#1e1e1e' : '#FFFFFF',
                    px: 2,
                  }}
                >
                  <TabList
                    onChange={(_, newValue) => setValue(newValue)}
                    aria-label="agent tabs"
                    variant="scrollable"
                    scrollButtons="auto"
                    allowScrollButtonsMobile
                    sx={{
                      '& .MuiTabs-indicator': {
                        height: 3,
                        borderRadius: '4px 4px 0 0',
                        bgcolor: 'primary.main',
                      },
                      '& .MuiTab-root': {
                        minHeight: 56,
                        fontSize: '14px',
                        fontWeight: 600,
                        color: isDark ? '#aaa' : '#64748B',
                        textTransform: 'none',
                      },
                    }}
                  >
                    <Tab
                      icon={<IconLayoutDashboard size={18} />}
                      iconPosition="start"
                      label="Overview"
                      value="1"
                    />
                    <Tab
                      icon={<IconUsers size={18} />}
                      iconPosition="start"
                      label="Sub Partners"
                      value="2"
                    />
                    <Tab
                      icon={<IconSchool size={18} />}
                      iconPosition="start"
                      label="Schools"
                      value="3"
                    />
                    <Tab
                      icon={<IconUsers size={18} />}
                      iconPosition="start"
                      label="Manage Team"
                      value="4"
                    />
                    {can('landlord.bank_account.manage') && (
                      <Tab
                        icon={<IconBuildingBank size={18} />}
                        iconPosition="start"
                        label="Bank Account Details"
                        value="5"
                      />
                    )}
                  </TabList>

                  {/* Tab-specific actions — shown only while their own tab is
                      active, positioned at the extreme right of the tab row
                      instead of living inside each tab's own content. */}
                  {value === '2' && (
                    <Button
                      variant="contained"
                      size="small"
                      onClick={() => setIsAddAgentModalOpen(true)}
                      sx={{ textTransform: 'none', borderRadius: '8px' }}
                    >
                      Add New Partner
                    </Button>
                  )}

                  {value === '4' && currentUser?.organization?.access_level !== 1 && (
                    <Button
                      variant="contained"
                      size="small"
                      onClick={() => manageTeamRef.current?.openAddModal()}
                      sx={{ textTransform: 'none', borderRadius: '8px' }}
                    >
                      Add Team Member
                    </Button>
                  )}
                </Box>

                <Box>
                  <TabPanel value="1" sx={{ p: 0 }}>
                    <OverviewTab
                      data={{
                        ...agentData,
                        planDistribution: analytics?.planDistribution ?? agentData?.planDistribution ?? [],
                        totalOrganizations: analytics?.totalOrganizations ?? 0,
                        ...topRevenue,
                      }}
                    />
                  </TabPanel>
                  <TabPanel value="2" sx={{ p: 0.5 }}>
                    <TeamTab
                      team={agentData.team || []}
                      onAddAgent={() => setIsAddAgentModalOpen(true)}
                      isDashboard={isDashboard}
                      accessLevel={currentUser?.organization?.access_level}
                      isViewingProfile={false}
                      hideAddButton
                      refreshKey={refreshKey}
                    />
                  </TabPanel>
                  <TabPanel value="3" sx={{ p: 0.5 }}>
                    <SchoolsTab
                      schools={agentData.schools || []}
                      onAddSchool={() => setIsAddSchoolModalOpen(true)}
                      organizationId={id}
                      handleRefresh={() => setRefreshKey((prev) => prev + 1)}
                      refreshKey={refreshKey}
                      isViewingProfile={false}
                      isDashboard={true}
                      loginActivities={loginActivities}
                    />
                  </TabPanel>
                  <TabPanel value="4" sx={{ p: 0.5 }}>
                    <ManageTeamTab
                      ref={manageTeamRef}
                      organizationId={id}
                      accessLevel={currentUser?.organization?.access_level}
                      isViewingProfile={false}
                      hideCard
                      hideAddButton
                    />
                  </TabPanel>
                  {can('landlord.bank_account.manage') && (
                    <TabPanel value="5" sx={{ p: 0.5 }}>
                      <BankAccountDetailsTab
                        organizationId={id}
                        organization={agentData.raw}
                        onSaved={() => setRefreshKey((prev) => prev + 1)}
                      />
                    </TabPanel>
                  )}
                </Box>
              </TabContext>
            </Box>
          </Box>
        ) : !isLoading ? (
          <Box p={3} textAlign="center">
            <Typography variant="h6">Failed to load agent data.</Typography>
          </Box>
        ) : null}

        {/* Modals */}
        <TotalSchoolModal
          open={isSchoolModalOpen}
          onClose={() => setIsSchoolModalOpen(false)}
          stats={analytics}
          organizationId={id}
        />
        <TotalTransactionModal
          open={isTransactionModalOpen}
          onClose={() => setIsTransactionModalOpen(false)}
          transactionVolume={analytics?.transactionVolume ?? 0}
          transactionPending={analytics?.transactionPending ?? 0}
        />
        <TotalSubAgentModal
          open={isSubAgentModalOpen}
          onClose={() => setIsSubAgentModalOpen(false)}
          totalSubAgents={agentData?.stats?.totalSubAgents}
          handleRefresh={() => setRefreshKey?.((prev) => prev + 1)}
          orgId={id}
          accessLevel={currentUser?.organization?.access_level}
        />
        <AgentModal
          open={isAddAgentModalOpen}
          onClose={() => setIsAddAgentModalOpen(false)}
          handleRefresh={() => setRefreshKey?.((prev) => prev + 1)}
        />
        <AgentModal
          open={isUpdateModalOpen}
          onClose={() => setIsUpdateModalOpen(false)}
          handleRefresh={() => setRefreshKey((prev) => prev + 1)}
          actionType="update"
          selectedAgent={
            agentData
              ? {
                  ...agentData.raw,
                  ...agentData.leadUser,
                  id: id,
                  organization_logo: agentData.raw?.organization_logo,
                  avatar: agentData.leadUser?.avatar,
                }
              : null
          }
        />
        <ReusableModal
          open={isAddSchoolModalOpen}
          onClose={() => setIsAddSchoolModalOpen(false)}
          title="Register School"
          size="large"
        >
          <RegisterSchoolForm
            actionType="create"
            organizationId={id}
            onSubmit={() => {
              setIsAddSchoolModalOpen(false);
              setRefreshKey((prev) => prev + 1);
            }}
            onCancel={() => setIsAddSchoolModalOpen(false)}
          />
        </ReusableModal>
    </PageContainer>
  );
};

export default AgentDashboard;
