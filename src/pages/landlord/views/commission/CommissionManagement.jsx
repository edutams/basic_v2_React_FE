import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Tabs,
  Tab,
  Select,
  MenuItem,
  useTheme,
  TablePagination,
  Button,
  Stack,
} from '@mui/material';
import {
  IconLayoutDashboard,
  IconWallet,
  IconReceipt,
  IconCoins,
  IconPigMoney,
} from '@tabler/icons-react';
import PageContainer from '@/components/container/PageContainer';
import Breadcrumb from '@/layouts/landlord/shared/breadcrumb/Breadcrumb';
import CommissionTable from './components/CommissionTable';
import CommissionSummaryModal from './components/CommissionSummaryModal';
import CommissionDetailsModal from './components/CommissionDetailsModal';
import SchoolsListModal from './components/SchoolsListModal';
import PrimaryButton from 'src/components/shared/PrimaryButton';
import useAuth from 'src/hooks/useAuth';
import StatCard from 'src/components/shared/StatCard';
import {
  getStats,
  getOrganizations,
  getCommissionSchools,
} from '@/api/landlord/commission/commissionApi';

const formatNaira = (value) =>
  `₦ ${Number(value ?? 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Backend returns commission_type as lowercase 'subscription'/'transaction'
// — the table/modals display it capitalized.
const mapOrganization = (org) => ({
  id: org.id,
  agentName: org.organization_name,
  email: org.organization_email,
  commissionTypeRaw: org.commission_type,
  commissionType: org.commission_type === 'transaction' ? 'Transaction' : 'Subscription',
  schools: org.schools_count,
  commission: org.commission,
  status: org.status,
  earningsRaw: org.earnings,
  earnings: formatNaira(org.earnings),
});

const BCrumb = [
  { to: '/', title: 'Home' },
  { to: '/Organization', title: 'Partner' },
  { title: 'Manage Commission' },
];

const CommissionManagement = () => {
  const { user: currentUser } = useAuth();
  const [value, setValue] = useState('1');
  const [summaryModalOpen, setSummaryModalOpen] = useState(false);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedOrganization, setSelectedOrganization] = useState(null);

  const [schoolsModalOpen, setSchoolsModalOpen] = useState(false);
  const [schoolsModalRows, setSchoolsModalRows] = useState([]);
  const [schoolsModalLoading, setSchoolsModalLoading] = useState(false);
  const [schoolsModalTitle, setSchoolsModalTitle] = useState('Schools');

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';

  const organizationId = currentUser?.organization?.id || currentUser?.organization_id;

  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    if (!organizationId) return;
    let cancelled = false;
    const fetchStats = async () => {
      setStatsLoading(true);
      try {
        const res = await getStats({ organizationId });
        if (!cancelled && res.status) setStats(res.data);
      } catch (error) {
        console.error('Failed to fetch commission stats', error);
      } finally {
        if (!cancelled) setStatsLoading(false);
      }
    };
    fetchStats();
    return () => {
      cancelled = true;
    };
  }, [organizationId]);

  const [organizations, setOrganizations] = useState([]);
  const [organizationsLoading, setOrganizationsLoading] = useState(true);

  const fetchOrganizations = async () => {
    setOrganizationsLoading(true);
    try {
      const res = await getOrganizations();
      if (res.status) setOrganizations((res.data || []).map(mapOrganization));
    } catch (error) {
      console.error('Failed to fetch organizations', error);
    } finally {
      setOrganizationsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrganizations();
  }, []);

  // Volume is a count, not a currency figure — everything else here is a
  // real Naira amount pulled from the organization's own SkoolPay wallet.
  //
  // The 3rd card swaps meaning depending on whether this agent has any
  // sub-agents under them (subOrgs.total, from getStats() — already scoped
  // to this agent's own subtree): with sub-agents, "Total Commission" is
  // the aggregate across the whole subtree; with none (a leaf agent),
  // there's nothing to total, so it shows "My Commission" — their own
  // figure — instead.
  const isLeafAgent = (stats?.subOrgs?.total ?? 0) === 0;
  const summaryStats = [
    {
      title: 'Total Transaction Value',
      value: formatNaira(stats?.totalTransactionValue),
      icon: IconWallet,
    },
    {
      title: 'Total Transaction Volume',
      value: (stats?.totalTransactionVolume ?? 0).toLocaleString(),
      icon: IconReceipt,
    },
    isLeafAgent
      ? { title: 'My Commission', value: formatNaira(stats?.myCommission), icon: IconPigMoney }
      : { title: 'Total Commission', value: formatNaira(stats?.totalCommission), icon: IconCoins },
  ];

  const handleMyCommissionClick = (type) => {
    // Opens in a new browser tab instead of navigating away from the
    // Commission Management tab the agent was already on.
    const url = type === 'subscription' ? '/commission/subscription' : '/commission/transaction';
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleTabChange = (event, newValue) => {
    setValue(newValue);
    setPage(0);
  };

  const handleViewCommissions = (agent) => {
    setSelectedOrganization(agent);
    setSummaryModalOpen(true);
  };

  const handleViewTransactions = (agent) => {
    setSelectedOrganization(agent);
    setDetailsModalOpen(true);
  };

  // Scopes the same Schools drill-down used by "Total School" on the
  // wallet-view pages to just this one agent's own subtree — clicking the
  // "Schools" number on a row.
  const handleViewSchools = async (agent) => {
    setSchoolsModalTitle(`${agent.agentName || 'Partner'}'s Schools`);
    setSchoolsModalOpen(true);
    setSchoolsModalLoading(true);
    try {
      const res = await getCommissionSchools({ organizationId: agent.id });
      setSchoolsModalRows(res?.status ? res.data || [] : []);
    } catch (error) {
      console.error('Failed to fetch agent schools', error);
      setSchoolsModalRows([]);
    } finally {
      setSchoolsModalLoading(false);
    }
  };

  const getFilteredData = () => {
    if (value === '3') return organizations.filter((a) => a.commissionTypeRaw === 'subscription');
    if (value === '4') return organizations.filter((a) => a.commissionTypeRaw === 'transaction');
    return organizations;
  };

  const getTitle = () => {
    switch (value) {
      case '1':
        return 'Partner Overview';
      case '2':
        return 'Manage Partner Commission';
      case '3':
        return 'Commission by Subscription';
      case '4':
        return 'Commission by Transaction';
      default:
        return 'Partner Overview';
    }
  };

  return (
    <PageContainer title="Manage Commission" description="Commission management dashboard">
      <Breadcrumb title="Manage Commission" items={BCrumb} />

      <Box sx={{ mb: 1.5 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          {summaryStats.map((stat, index) => (
            <StatCard
              key={index}
              count={stat.value}
              label={stat.title}
              icon={stat.icon}
              colorIndex={index}
              loading={statsLoading}
              reserveProgressRow={false}
            />
          ))}
        </Stack>
      </Box>

      <Box
        mt={1.5}
        sx={{
          bgcolor: theme.palette.background.paper,
          borderRadius: '16px',
          border: `1px solid ${theme.palette.divider}`,
          overflow: 'hidden',
        }}
      >
        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 1.5, pb: 0 }}>
          <Tabs
            value={value}
            onChange={handleTabChange}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
          >
            <Tab
              label="Overview"
              value="1"
              icon={<IconLayoutDashboard size={18} />}
              iconPosition="start"
            />
            <Tab
              label="Manage"
              value="2"
              icon={<IconLayoutDashboard size={18} />}
              iconPosition="start"
            />
            <Tab
              label="Commission by Subscription"
              value="3"
              icon={<IconLayoutDashboard size={18} />}
              iconPosition="start"
            />
            <Tab
              label="Commission by Transaction"
              value="4"
              icon={<IconLayoutDashboard size={18} />}
              iconPosition="start"
            />
          </Tabs>
        </Box>

        <Box sx={{ p: 1.5 }}>
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: { xs: 'flex-start', sm: 'center' },
              flexDirection: { xs: 'column', sm: 'row' },
              gap: 1,
              mb: 1.5,
            }}
          >
            {/* Dynamic Title */}
            <Typography variant="h4" fontWeight={600} sx={{ color: theme.palette.text.primary }}>
              {(() => {
                switch (value) {
                  case '1':
                    return 'Partner Overview';
                  case '2':
                    return 'Manage Partner Commission';
                  case '3':
                    return 'Commission by Subscription';
                  case '4':
                    return 'Commission by Transaction';
                  default:
                    return '';
                }
              })()}
            </Typography>

            {value === '1' && (
              <Select value="2026" size="small" sx={{ borderRadius: '8px', minWidth: 100 }}>
                <MenuItem value="2026">2026</MenuItem>
                <MenuItem value="2025">2025</MenuItem>
              </Select>
            )}

            {(value === '3' || value === '4') && (
              <Button
                variant="contained"
                size="small"
                startIcon={<IconLayoutDashboard />}
                onClick={() =>
                  handleMyCommissionClick(value === '3' ? 'subscription' : 'transaction')
                }
              >
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  {value === '3' ? 'My Commission by Subscription' : 'My Commission by Transaction'}
                </Box>
                <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                  {value === '3' ? 'My Subscription' : 'My Transaction'}
                </Box>
              </Button>
            )}
          </Box>

          {/* Paginated Table */}
          {(() => {
            const filteredData = getFilteredData();
            const paginatedData = filteredData.slice(
              page * rowsPerPage,
              page * rowsPerPage + rowsPerPage,
            );

            return (
              <>
                <CommissionTable
                  data={paginatedData}
                  activeTab={value}
                  onViewCommissions={handleViewCommissions}
                  onViewTransactions={handleViewTransactions}
                  onViewSchools={handleViewSchools}
                  rowsPerPage={rowsPerPage}
                />
                <TablePagination
                  rowsPerPageOptions={[5, 10, 25]}
                  count={filteredData.length}
                  rowsPerPage={rowsPerPage}
                  page={page}
                  onPageChange={handleChangePage}
                  onRowsPerPageChange={handleChangeRowsPerPage}
                  component="Box"
                  sx={{ borderTop: `1px solid ${theme.palette.divider}` }}
                />
              </>
            );
          })()}
        </Box>
      </Box>

      <CommissionSummaryModal
        open={summaryModalOpen}
        onClose={() => setSummaryModalOpen(false)}
        agent={selectedOrganization}
      />
      <CommissionDetailsModal
        open={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        agent={selectedOrganization}
      />
      <SchoolsListModal
        open={schoolsModalOpen}
        onClose={() => setSchoolsModalOpen(false)}
        title={schoolsModalTitle}
        rows={schoolsModalRows}
        loading={schoolsModalLoading}
      />
    </PageContainer>
  );
};

export default CommissionManagement;
