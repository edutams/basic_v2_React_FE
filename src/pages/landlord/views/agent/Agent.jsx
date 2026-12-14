import React, { useState, useMemo, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '@/context/AgentContext/auth';

import {
  Grid,
  Box,
  FormControl,
  InputLabel,
  Select,
  Menu,
  MenuItem,
  TextField,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Paper,
  Typography,
  Avatar,
  Stack,
  Chip,
  IconButton,
  Button,
  Badge,
  Card,
  useTheme,
  TablePagination,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tabs,
  Tab,
  Skeleton,
  Divider,
  ListItemIcon,
  ListItemText,
  Tooltip,
} from '@mui/material';
import PageContainer from '@/components/container/PageContainer';
import Breadcrumb from '@/layouts/landlord/shared/breadcrumb/Breadcrumb';
import ParentCard from '@/components/shared/ParentCard';
import FilterSideDrawer from '@/components/shared/FilterSideDrawer';
import AgentModal from '@/components/landlord/add-agent/components/AgentModal';
import EmptyTableState from '@/components/shared/EmptyTableState';
import useTableEmptyState from '@/hooks/useTableEmptyState';
import agentApi from '@/api/landlord/organizations/agent';

import MoreVertIcon from '@mui/icons-material/MoreVert';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { IconSchool, IconChartBar, IconAdjustmentsHorizontal } from '@tabler/icons-react';
import {
  IconEye,
  IconLogin,
  IconEdit,
  IconBuilding,
  IconBuildingBank,
  IconCoins,
  IconPalette,
} from '@tabler/icons-react';
// import { IconCreditCard } from '@tabler/icons-react'; // Manage Payment Gateway — disabled, see ActionMenuCell
import { usePermissions } from '@/context/AgentContext/permissions';
import PlanDistributionModal from './components/PlanDistributionModal';
import LoginActivitiesCard from '@/components/shared/cards/LoginActivitiesCard';
import TotalSchoolModal from './components/TotalSchoolModal';
import TotalTransactionModal from './components/TotalTransactionModal';
import SubscriptionModal from '@/pages/landlord/dashboard/components/SubscriptionModal';
import ReusablePieChart from '@/components/shared/charts/ReusablePieChart';

import ManageTeamTab from './components/ManageTeamTab';
import { IconFilter } from '@tabler/icons-react';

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

const BCrumb = [
  {
    to: '/',
    title: 'Home',
  },
  {
    title: 'Partner',
  },
];

const statusOptions = [
  { value: 'Active', label: 'Active' },
  { value: 'Inactive', label: 'Inactive' },
];
const schoolSummaryDefault = {
  total: 0,
  active: 0,
  inactive: 0,
  subAgents: 0,
  primary: 0,
  secondary: 0,
};
const PLAN_DISTRIBUTION_COLORS = ['#EC468C', '#7987FF', '#FFA5CB', '#8B48E3', '#4CAF50', '#FF9800'];

// Separate component for action menu to avoid hooks in loops
const ActionMenuCell = ({
  agent,
  navigate,
  accessLevel,
  handleImpersonate,
  handleUpdateAgent,
  handleViewSchools,
  handleManagePermissions,
  handleSetCommission,
  handleManageReferral,
  handleManageBankService,
  // handleManageGateway,
  handleChangeColorScheme,
  handleDeleteAgent,
  handleDeleteOrganization,
}) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);
  const { can } = usePermissions();

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  return (
    <>
      <IconButton
        aria-label="more"
        id={`action-menu-button-${agent.id}`}
        aria-controls={open ? `action-menu-${agent.id}` : undefined}
        aria-expanded={open ? 'true' : undefined}
        aria-haspopup="true"
        onClick={handleClick}
      >
        <MoreVertIcon />
      </IconButton>
      <Menu
        id={`action-menu-${agent.id}`}
        MenuListProps={{
          'aria-labelledby': `action-menu-button-${agent.id}`,
        }}
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        PaperProps={{
          style: {
            maxHeight: 48 * 4.5,
            width: '24ch',
          },
        }}
      >
        <MenuItem
          component="a"
          href={`/view/${agent.id}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleClose}
        >
          <ListItemIcon>
            <IconEye size={18} />
          </ListItemIcon>
          <ListItemText primary="View Partner Profile" />
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleClose();
            handleImpersonate(agent);
          }}
        >
          <ListItemIcon>
            <IconLogin size={18} />
          </ListItemIcon>
          <ListItemText primary="Login As Partner" />
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleClose();
            handleUpdateAgent(agent, 'update');
          }}
        >
          <ListItemIcon>
            <IconEdit size={18} />
          </ListItemIcon>
          <ListItemText primary="Update Partner Info" />
        </MenuItem>
        {accessLevel === 1 && (
          <MenuItem
            onClick={() => {
              handleClose();
              handleChangeColorScheme(agent);
            }}
          >
            <ListItemIcon>
              <IconPalette size={18} />
            </ListItemIcon>
            <ListItemText primary="Change Color Scheme" />
          </MenuItem>
        )}
        {can('landlord.commission.manage') && (
          <MenuItem
            onClick={() => {
              handleClose();
              handleSetCommission(agent);
            }}
          >
            <ListItemIcon>
              <IconCoins size={18} />
            </ListItemIcon>
            <ListItemText primary="Update Commission" />
          </MenuItem>
        )}
        <MenuItem
          onClick={() => {
            handleClose();
            handleViewSchools(agent, 'view');
          }}
        >
          <ListItemIcon>
            <IconBuilding size={18} />
          </ListItemIcon>
          <ListItemText primary="View School" />
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleClose();
            handleManageBankService(agent);
          }}
        >
          <ListItemIcon>
            <IconBuildingBank size={18} />
          </ListItemIcon>
          <ListItemText primary="Manage Bank Service" />
        </MenuItem>
        {/* Gateway config is per-school (tenant_gateways.tenant_id), not
            per-agent — already handled properly in the Bank Account
            Details tab. Disabled here, kept for reference.
        <MenuItem
          onClick={() => {
            handleClose();
            handleManageGateway(agent);
          }}
        >
          <ListItemIcon>
            <IconCreditCard size={18} />
          </ListItemIcon>
          <ListItemText primary="Manage Payment Gateway" />
        </MenuItem>
        */}
        {(() => {
          const hasSchools = (agent.tenants_count ?? 0) > 0;
          const deleteItem = (
            <MenuItem
              onClick={() => {
                if (hasSchools) return;
                handleClose();
                handleDeleteOrganization(agent);
              }}
              disabled={hasSchools}
              sx={{ color: 'error.main' }}
            >
              <ListItemIcon sx={{ color: 'error.main' }}>
                <DeleteIcon sx={{ fontSize: 18 }} />
              </ListItemIcon>
              <ListItemText primary="Delete Partner" />
            </MenuItem>
          );

          // Disabled MenuItems block pointer events, so the Tooltip needs a
          // wrapping span to still receive hover — bare disabled elements
          // don't fire mouse events for MUI's Tooltip to anchor to.
          return hasSchools ? (
            <Tooltip
              title="This partner already has schools attached — remove them first."
              placement="left"
            >
              <span>{deleteItem}</span>
            </Tooltip>
          ) : (
            deleteItem
          );
        })()}
        {/* <MenuItem
          onClick={() => {
            handleClose();
            handleManagePermissions(agent);
          }}
        >
          Manage Permission
        </MenuItem> */}
        {/* <MenuItem
          onClick={() => {
            handleClose();
            handleManageReferral(agent);
          }}
        >
          Manage Referral
        </MenuItem>
    */}
      </Menu>
    </>
  );
};

import locationApi from '@/api/landlord/location/location';
import useNotification from '@/hooks/useNotification';
import { fetchBankServices } from '@/api/landlord/bank-service/bankService';

const Partner = () => {
  const { user, impersonateAgent } = useContext(AuthContext);
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const schemeMap = [
    { bg: '#DBEAFE', color: '#2563EB' },
    { bg: '#DCFCE7', color: '#16A34A' },
    { bg: '#F3E8FF', color: '#9333EA' },
    { bg: '#FEF3C7', color: '#D97706' },
    { bg: '#FEE2E2', color: '#DC2626' },
  ];
  const s0 = schemeMap[0];
  const s1 = schemeMap[1];
  const s2 = schemeMap[2];
  const s3 = schemeMap[3];
  const notify = useNotification();

  const [tab, setTab] = useState(0);
  const handleTabChange = (event, newValue) => {
    setTab(newValue);
  };

  const [impersonateConfirmOpen, setImpersonateConfirmOpen] = useState(false);
  const [agentToImpersonate, setAgentToImpersonate] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analytics, setAnalytics] = useState({
    totalAgents: 0,
    totalSubAgents: 0,
    totalSchools: 0,
    planDistribution: [],
  });

  // Subscription stats
  const [subscriptionStats, setSubscriptionStats] = useState({
    total: 0,
    active: 0,
    secondary: 0,
    primary: 0,
  });
  const [subscriptionStatsLoading, setSubscriptionStatsLoading] = useState(true);

  const schoolSummary = {
    total: analytics?.totalSchools ?? schoolSummaryDefault.total,
    active: analytics?.activeSchools ?? schoolSummaryDefault.active,
    inactive: analytics?.inactiveSchools ?? schoolSummaryDefault.inactive,
    subAgents: analytics?.totalSubAgents ?? schoolSummaryDefault.subAgents,
    primary: analytics?.primarySchools ?? schoolSummaryDefault.primary,
    secondary: analytics?.secondarySchools ?? schoolSummaryDefault.secondary,
    subscriptions: analytics?.subscriptions ?? 0,
    pending: analytics?.pendingSchools ?? 0,
    rejected: analytics?.rejectedSchools ?? 0,
  };

  const planDistribution = analytics?.planDistribution ?? [];

  const [agentLevel, setAgentLevel] = useState('');
  const [country, setCountry] = useState('');
  const [state, setState] = useState('');
  const [lga, setLga] = useState('');
  const [status, setStatus] = useState('');

  // Modal States
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [selectedSchoolForUsers, setSelectedSchoolForUsers] = useState('');
  const [isSchoolModalOpen, setIsSchoolModalOpen] = useState(false);
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [openSubscriptionModal, setOpenSubscriptionModal] = useState(false);

  // const [referer, setReferer] = useState(''); // Removed
  const [search, setSearch] = useState('');

  const [states, setStates] = useState([]);
  const [lgas, setLgas] = useState([]);

  // Filter Drawer States
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState({});
  const activeFilterCount = Object.values(activeFilters).filter(Boolean).length;

  // Pagination States
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [totalRows, setTotalRows] = useState(0);

  const navigate = useNavigate();
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [actionType, setActionType] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [data, setData] = useState([]);
  const [tableLoading, setTableLoading] = useState(false);

  // Bank service names for the table's "Bank Service" column — the row
  // data only carries bank_service_id (organizations.bank_service_id),
  // same field ManageBankService's "Current Bank Service" display
  // resolves against.
  const [bankServices, setBankServices] = useState([]);
  useEffect(() => {
    fetchBankServices()
      .then((res) => setBankServices(res.data?.data || []))
      .catch(() => setBankServices([]));
  }, []);
  const bankServiceName = (id) => bankServices.find((s) => s.id === id)?.name || null;

  useEffect(() => {
    const fetchAnalytics = async () => {
      setAnalyticsLoading(true);
      try {
        const response = await agentApi.getAnalytics();
        if (response.status === true && response.data) {
          setAnalytics(response.data);
        }
      } catch (error) {
        console.error('Failed to fetch analytics', error);
      } finally {
        setAnalyticsLoading(false);
      }
    };
    fetchAnalytics();
  }, [refreshKey]);

  // Fetch subscription stats
  useEffect(() => {
    const fetchSubscriptionStats = async () => {
      setSubscriptionStatsLoading(true);
      try {
        const res = await agentApi.getSubscriptionStatsBySchoolType();
        if (res.status && res.data) {
          setSubscriptionStats(res.data);
        }
      } catch (e) {
        console.error('Failed to fetch subscription stats', e);
      } finally {
        setSubscriptionStatsLoading(false);
      }
    };
    fetchSubscriptionStats();
  }, [refreshKey]);

  useEffect(() => {
    // Organization tab only — this table's data was previously fetched once
    // on mount and never again, so switching away and back to this tab (the
    // Manage Team tab unmounts/remounts on every switch, this one doesn't)
    // showed stale data with no loading skeleton. Refetching whenever this
    // tab becomes active keeps both tabs' behavior consistent.
    if (tab !== 0) return;

    const fetchData = async () => {
      setTableLoading(true);
      try {
        const params = {
          state: state || undefined,
          lga: lga || undefined,
          status: status || undefined,
          search: search || undefined,
          access_level: agentLevel || undefined,
          page: page + 1,
          per_page: rowsPerPage,
        };
        const response = await agentApi.getAll(params);

        // Handle Laravel Paginator structure (possibly wrapped in {data: ..., status: true})
        const paginator = response.status === true ? response.data : response;
        const agentsArray = paginator.data || [];

        const mappedData = agentsArray.map((agent, index) => {
          const leadUser = agent.users && agent.users.length > 0 ? agent.users[0] : {};
          return {
            ...agent,
            ...leadUser,
            s_n: page * rowsPerPage + index + 1,
            id: agent.id,
            organizationName: agent.organization_name,
            contactDetails: agent.organization_email,
            phoneNumber: agent.organization_phone,
            contactAddress: agent.organization_address,
            imgsrc: agent.organization_logo || agent.image || null,
            performance: 'School: ' + (agent.tenants_count || 0),
            tenants_count: agent.tenants_count || 0,
            sub_agents_count: agent.sub_organizations_count || 0,
            access_level: agent.access_level,
            primaryColor: agent.primary_color || null,
            headerColor: agent.header_color || null,
            status: agent.status,
            lga: agent.lga_id || agent.state_lga_id,
            state_name: agent.state_lga?.state?.state_name || agent.state_name,
            state_id: agent.state_lga?.state_id || agent.state_id,
            lga_name: agent.state_lga?.lga_name || agent.lga_name,
            lga_id: agent.lga_id || agent.state_lga_id,
          };
        });
        setData(mappedData);
        setTotalRows(paginator.total || 0);
      } catch (error) {
        console.error('Failed to fetch agents', error);
      } finally {
        setTableLoading(false);
      }
    };
    fetchData();
  }, [refreshKey, page, rowsPerPage, tab]);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [agentToDelete, setAgentToDelete] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const handleFilterApply = (filterValues) => {
    // Map filter values to component state
    if (filterValues.search !== undefined) setSearch(filterValues.search);
    if (filterValues.agentLevel !== undefined) setAgentLevel(filterValues.agentLevel);
    if (filterValues.status !== undefined) setStatus(filterValues.status);
    if (filterValues.state !== undefined) {
      setState(filterValues.state);
    }
    if (filterValues.lga !== undefined) setLga(filterValues.lga);

    setActiveFilters(filterValues);
    setPage(0); // Reset to first page
    setRefreshKey((prev) => prev + 1); // Trigger data refresh
  };

  const handleFilterChange = (key, value) => {
    // When state changes in the filter drawer, fetch LGAs immediately
    if (key === 'state') {
      setState(value);
      // Clear LGA when state changes
      setLga('');

      // Fetch LGAs for the selected state
      if (value) {
        const selectedState = states.find((s) => (s.state_name || s.name) === value);
        if (selectedState) {
          locationApi
            .getLgas(selectedState.id)
            .then((response) => {
              setLgas(response);
            })
            .catch((error) => {
              console.error('❌ Failed to fetch LGAs', error);
              setLgas([]);
            });
        }
      } else {
        setLgas([]);
      }
    }
  };

  const handleFilterReset = () => {
    setSearch('');
    setAgentLevel('');
    setStatus('');
    setState('');
    setLga('');
    setActiveFilters({});
    setPage(0);
    setRefreshKey((prev) => prev + 1); // Trigger data refresh
  };

  // Fetch States on Mount
  useEffect(() => {
    const fetchStates = async () => {
      try {
        const response = await locationApi.getStates();
        setStates(response);
      } catch (error) {
        console.error('Failed to fetch states', error);
      }
    };
    fetchStates();
  }, []);

  // Fetch LGAs when State changes
  useEffect(() => {
    setLga('');
    const fetchLgas = async () => {
      if (state) {
        try {
          const selectedState = states.find((s) => (s.state_name || s.name) === state);

          if (selectedState) {
            const response = await locationApi.getLgas(selectedState.id);
            setLgas(response);
          } else {
            setLgas([]);
          }
        } catch (error) {
          console.error('❌ Failed to fetch LGAs', error);
          setLgas([]);
        }
      } else {
        setLgas([]);
        setLga('');
      }
    };
    fetchLgas();
  }, [state, states]);

  // Sync activeFilters.lga when states/lgas change
  useEffect(() => {
    if (activeFilters.state && !activeFilters.lga) {
      // State changed, LGA should be reset in filter drawer
    }
  }, [states, lgas]);

  // Update agentFilterDefs dynamically based on states and lgas
  const agentFilterDefs = useMemo(
    () => [
      {
        key: 'search',
        label: 'Partner Name',
        type: 'text',
        placeholder: 'Search by partner name…',
      },
      {
        key: 'agentLevel',
        label: 'Partner Level',
        type: 'select',
        options: [
          // { value: '1', label: 'Level 1' },
          { value: '2', label: 'Level 2' },
          { value: '3', label: 'Level 3' },
          { value: '4', label: 'Level 4' },
          { value: '5', label: 'Level 5' },
        ],
      },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { value: 'active', label: 'Active' },
          { value: 'inactive', label: 'Inactive' },
        ],
      },
      {
        key: 'state',
        label: 'State',
        type: 'select',
        options: states.map((s) => ({
          value: s.state_name || s.name,
          label: s.state_name || s.name,
        })),
      },
      {
        key: 'lga',
        label: 'LGA',
        type: 'select',
        options: lgas.map((l) => ({
          value: l.lga_name,
          label: l.lga_name,
        })),
      },
    ],
    [states, lgas],
  );

  const hasActiveFilters = useMemo(() => {
    return agentLevel || country || state || lga || search;
  }, [agentLevel, country, state, lga, search]);

  const filteredData = useMemo(() => {
    return data;
  }, [data]);

  const emptyState = useTableEmptyState(filteredData, hasActiveFilters, !!search, search, {
    defaultMessage: 'No partners found',
    defaultDescription:
      "No partners have been registered yet. Click 'Register Partner' to add your first partner.",
    filterMessage: 'No partners match your filters',
    filterDescription:
      'No partners match your current filters. Try adjusting your search criteria or clearing the filters.',
    searchMessage: `No partners found for "${search}"`,
    searchDescription:
      'Try adjusting your search terms or clearing the search to see all partners.',
  });

  const handleAddAgent = (newAgent) => {
    setData((prevData) => [...prevData, newAgent]);

    setHeaderColor(newAgent.headerColor);
    setSidebarColor(newAgent.sidebarColor);
    setBodyColor(newAgent.bodyColor);
  };

  const handleRefresh = (newData) => {
    setData((prevData) => {
      // Match by id, not s_n — s_n is just a positional display number
      // (page * rowsPerPage + index) that a background refetch can
      // reassign while a modal is open, which made an update land here
      // with a now-stale s_n that no longer matched any row and got
      // appended as a duplicate instead of replacing the real one.
      const existingIndex = prevData.findIndex((item) => item.id === newData.id);

      if (existingIndex !== -1) {
        const updatedData = [...prevData];
        updatedData[existingIndex] = newData;
        return updatedData;
      } else {
        return [...prevData, newData];
      }
    });
    setRefreshKey((prevData) => prevData + 1);
  };

  const handleUpdateAgent = (agentData, actionType) => {
    setSelectedAgent(agentData);
    setActionType(actionType);
    setIsModalOpen(true);
  };

  const handleViewSchools = (agentData) => {
    setSelectedAgent(agentData);
    setActionType('viewSchools');
    setIsModalOpen(true);
  };

  const handleManagePermissions = (agentData) => {
    setSelectedAgent(agentData);
    setActionType('managePermissions');
    setIsModalOpen(true);
  };

  const handleSetCommission = (agentData) => {
    setSelectedAgent(agentData);
    setActionType('setCommission');
    setIsModalOpen(true);
  };

  const handleDeleteOrganization = (agentData) => {
    setSelectedAgent(agentData);
    setDeleteConfirmOpen(true);
  };

  const handleManageReferral = (agentData) => {
    setSelectedAgent(agentData);
    setActionType('manageReferral');
    setIsModalOpen(true);
  };

  const handleManageBankService = (agentData) => {
    setSelectedAgent(agentData);
    setActionType('manageBankService');
    setIsModalOpen(true);
  };

  // Gateway management is a per-school concept (tenant_gateways.tenant_id),
  // not per-agent — proper gateway management already exists at the school
  // level (Bank Account Details tab). Disabled here, kept for reference.
  // const handleManageGateway = (agentData) => {
  //   setSelectedAgent(agentData);
  //   setActionType('manageGateway');
  //   setIsModalOpen(true);
  // };

  const handleChangeColorScheme = (agentData) => {
    setSelectedAgent(agentData);
    setActionType('changeColorScheme');
    setIsModalOpen(true);
  };

  const handleDeleteAgent = (agentData) => {
    setAgentToDelete(agentData);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (agentToDelete) {
      const updatedData = data.filter((agent) => agent.id !== agentToDelete.id);
      setData(updatedData);

      setDeleteDialogOpen(false);
      setAgentToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setDeleteDialogOpen(false);
    setAgentToDelete(null);
  };

  const handleConfirmDeleteOrganization = async () => {
    if (!selectedAgent) return;

    try {
      const res = await agentApi.deleteOrganization(selectedAgent.id);
      if (res.status) {
        notify.success('Partner deleted successfully!');
        // Refresh the data
        setRefreshKey((prevData) => prevData + 1);
      } else {
        notify.error(res.message || 'Failed to delete partner');
      }
    } catch (e) {
      // Check if the error response contains a message from the backend
      if (e.response && e.response.data && e.response.data.message) {
        notify.error(e.response.data.message);
      } else {
        notify.error('Failed to delete partner');
      }
    } finally {
      setDeleteConfirmOpen(false);
      setSelectedAgent(null);
    }
  };

  const handleCancelDeleteOrganization = () => {
    setDeleteConfirmOpen(false);
    setSelectedAgent(null);
  };

  const handleImpersonate = async (agent) => {
    try {
      const result = await impersonateAgent(agent.id);
      if (result.success) {
        localStorage.setItem('impersonator_id', agent?.id);
        localStorage.setItem('isImpersonating', 'true');
      } else {
        alert(result.error);
      }
    } catch (error) {
      console.error('Impersonation failed', error);
    }
  };

  const confirmImpersonate = (agent) => {
    setAgentToImpersonate(agent);
    setImpersonateConfirmOpen(true);
  };

  const handleConfirmedImpersonate = async () => {
    if (!agentToImpersonate) return;

    try {
      const result = await impersonateAgent(agentToImpersonate.id);
      if (result.success) {
        localStorage.setItem('impersonator_id', agentToImpersonate.id);
        localStorage.setItem('isImpersonating', 'true');

        notify.success(
          'Impersonation successful',
          `You are now impersonating ${agentToImpersonate.organization_name}`,
        );
        navigate('/dashboard');
      } else {
        alert(result.error || 'Impersonation failed');
      }
    } catch (error) {
      console.error(error);
      alert('Impersonation failed');
    } finally {
      setImpersonateConfirmOpen(false);
      setAgentToImpersonate(null);
    }
  };

  const handleAgentUpdate = (updatedAgent) => {
    setData((prevData) =>
      prevData.map((agent) => (agent.id === updatedAgent.id ? updatedAgent : agent)),
    );
  };

  const [editRowId, setEditRowId] = useState(null);
  const [editedData, setEditedData] = useState(null);

  const handleChange = (e, field, row) => {
    setEditedData({
      ...editedData,
      [field]: e.target.value,
    });
  };

  const handleEdit = (row) => {
    setEditRowId(row.id);
    setEditedData({ ...row });
  };

  const handleSave = (rowId) => {
    if (editedData) {
      setData(data.map((item) => (item.id === editedData.id ? editedData : item)));
      setEditRowId(null);
      setEditedData(null);
    }
  };

  return (
    <PageContainer title="Partner Page" description="This is the Partner page">
      <Breadcrumb title="Partner" items={BCrumb} />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(4,1fr)' },
          gap: 2,
          // mb: 3,
        }}
      >
        {analyticsLoading ? (
          [...Array(4)].map((_, i) => (
            <Paper
              key={i}
              elevation={0}
              sx={{
                p: '10px',
                borderRadius: '14px',
                border: '1px solid',
                borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mb: 2,
                }}
              >
                <Skeleton variant="text" width={120} height={24} />
                <Skeleton variant="rounded" width={32} height={32} sx={{ borderRadius: '8px' }} />
              </Box>
              <Skeleton variant="rounded" width={60} height={36} sx={{ borderRadius: 1, mb: 2 }} />
              <Box sx={{ display: 'flex', gap: 2 }}>
                {[...Array(3)].map((_, j) => (
                  <Box key={j} sx={{ flex: 1 }}>
                    <Skeleton variant="text" width="60%" height={14} />
                    <Skeleton variant="text" width="40%" height={20} />
                  </Box>
                ))}
              </Box>
            </Paper>
          ))
        ) : (
          <>
            {/* Total School */}
            <Paper
              elevation={0}
              sx={{
                p: '10px !important',
                borderRadius: '14px',
                bgcolor: isDark ? theme.palette.background.paper : '#ffffff',
                border: '1px solid',
                borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                transition: 'transform 150ms ease, box-shadow 150ms ease, border-color 150ms ease',
                cursor: 'pointer',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  borderColor: '#94a3b8',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mb: 2,
                }}
              >
                <Typography variant="subtitle1" fontWeight={700}>
                  Total School
                </Typography>

                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '8px',
                    bgcolor: isDark ? 'rgba(255,255,255,0.08)' : s0.bg,
                    color: isDark ? '#fff' : s0.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  onClick={() => setIsSchoolModalOpen(true)}
                >
                  <IconChartBar size={18} color="currentColor" />
                </Box>
              </Box>

              <Box
                sx={{
                  background: isDark ? 'rgba(255,255,255,0.08)' : s0.bg,
                  borderRadius: 1,
                  px: 2,
                  py: 0.75,
                  display: 'inline-flex',
                  alignItems: 'center',
                  mb: 2,
                }}
              >
                <Typography
                  sx={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: isDark ? '#ffffff' : s0.color,
                  }}
                >
                  {analytics.totalSchools ?? 0}
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Approved
                  </Typography>
                  <Typography fontWeight={600}>{analytics.activeSchools ?? 0}</Typography>
                </Box>
                <Divider orientation="vertical" flexItem sx={{ borderColor: '#E5E7EB', mx: 1.5 }} />
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Pending
                  </Typography>
                  <Typography fontWeight={600}>{analytics.pendingSchools ?? 0}</Typography>
                </Box>
                <Divider orientation="vertical" flexItem sx={{ borderColor: '#E5E7EB', mx: 1.5 }} />
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Rejected
                  </Typography>
                  <Typography fontWeight={600}>{analytics.rejectedSchools ?? 0}</Typography>
                </Box>
              </Box>
            </Paper>

            {/* Subscriptions */}
            <Paper
              elevation={0}
              sx={{
                p: '10px !important',
                borderRadius: '14px',
                bgcolor: isDark ? theme.palette.background.paper : '#ffffff',
                border: '1px solid',
                borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                transition: 'transform 150ms ease, box-shadow 150ms ease, border-color 150ms ease',
                cursor: 'pointer',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  borderColor: '#94a3b8',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mb: 2,
                }}
              >
                <Typography variant="subtitle1" fontWeight={700}>
                  Subscriptions
                </Typography>

                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '8px',
                    bgcolor: isDark ? 'rgba(255,255,255,0.08)' : s1.bg,
                    color: isDark ? '#fff' : s1.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  onClick={() => setOpenSubscriptionModal(true)}
                >
                  <IconChartBar size={18} color="currentColor" />
                </Box>
              </Box>

              <Box
                sx={{
                  background: isDark ? 'rgba(255,255,255,0.08)' : s1.bg,
                  borderRadius: 1,
                  px: 2,
                  py: 0.75,
                  display: 'inline-flex',
                  alignItems: 'center',
                  mb: 2,
                }}
              >
                <Typography
                  sx={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: isDark ? '#ffffff' : s1.color,
                  }}
                >
                  {subscriptionStatsLoading ? (
                    <Skeleton variant="text" width={30} />
                  ) : (
                    subscriptionStats.total
                  )}
                </Typography>
              </Box>

              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 2,
                }}
              >
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Active
                  </Typography>
                  <Typography fontWeight={600}>
                    {subscriptionStatsLoading ? (
                      <Skeleton variant="text" width={20} />
                    ) : (
                      subscriptionStats.active
                    )}
                  </Typography>
                </Box>

                <Divider orientation="vertical" flexItem sx={{ borderColor: '#E5E7EB', mx: 2 }} />

                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Secondary
                  </Typography>
                  <Typography fontWeight={600}>
                    {subscriptionStatsLoading ? (
                      <Skeleton variant="text" width={20} />
                    ) : (
                      subscriptionStats.secondary
                    )}
                  </Typography>
                </Box>

                <Divider orientation="vertical" flexItem sx={{ borderColor: '#E5E7EB', mx: 2 }} />

                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Primary
                  </Typography>
                  <Typography fontWeight={600}>
                    {subscriptionStatsLoading ? (
                      <Skeleton variant="text" width={20} />
                    ) : (
                      subscriptionStats.primary
                    )}
                  </Typography>
                </Box>
              </Box>
            </Paper>

            {/* Login Activities */}
            <LoginActivitiesCard />

            {/* Plan Distribution */}
            <Paper
              elevation={0}
              sx={{
                p: '10px !important',
                borderRadius: '14px',
                bgcolor: isDark ? theme.palette.background.paper : '#ffffff',
                border: '1px solid',
                borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                transition: 'transform 150ms ease, box-shadow 150ms ease, border-color 150ms ease',
                cursor: 'pointer',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  borderColor: '#94a3b8',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                },
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mb: 1,
                }}
              >
                <Typography variant="subtitle1" fontWeight={700}>
                  Plan Distribution
                </Typography>

                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: '8px',
                    bgcolor: isDark ? 'rgba(255,255,255,0.08)' : s3.bg,
                    color: isDark ? '#fff' : s3.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  onClick={() => setIsPlanModalOpen(true)}
                >
                  <IconChartBar size={18} color="currentColor" />
                </Box>
              </Box>

              <Box sx={{ width: '100%' }}>
                <Box
                  sx={{
                    height: 150,
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  }}
                >
                  {analyticsLoading ? (
                    <Skeleton variant="circular" width={130} height={130} sx={{ mx: 'auto' }} />
                  ) : planDistribution.length > 0 ? (
                    <ReusablePieChart
                      series={planDistribution.map((p) => p.total)}
                      colors={PLAN_DISTRIBUTION_COLORS}
                      labels={planDistribution.map((p) => p.label)}
                      height={150}
                      width="100%"
                      hideCard
                    />
                  ) : (
                    <Skeleton variant="circular" width={130} height={130} sx={{ mx: 'auto' }} />
                  )}
                </Box>
              </Box>
            </Paper>
          </>
        )}
      </Box>

      <Box>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Tabs
            value={tab}
            onChange={handleTabChange}
            aria-label="partner management tabs"
            textColor="primary"
            indicatorColor="primary"
          >
            <Tab
              label="Partners"
              sx={{ fontWeight: 600, textTransform: 'none', fontSize: '15px' }}
            />
            <Tab
              label="Manage Team"
              sx={{ fontWeight: 600, textTransform: 'none', fontSize: '15px' }}
            />
          </Tabs>
        </Box>

        <TabPanel value={tab} index={0}>
          <ParentCard
            title={
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                justifyContent="flex-end"
                sx={{ width: '100%' }}
              >
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={() => setIsRegisterModalOpen(true)}
                  sx={{
                    fontSize: {
                      xs: '0.75rem',
                      sm: '0.875rem',
                    },

                    px: {
                      xs: 1.5,
                      sm: 2,
                    },

                    whiteSpace: 'nowrap',
                  }}
                >
                  Add New Partner
                </Button>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<IconAdjustmentsHorizontal />}
                  onClick={() => setFilterDrawerOpen(true)}
                  sx={{
                    textTransform: 'none',
                    borderRadius: 2,
                    px: 2.5,
                    borderColor: activeFilterCount > 0 ? 'primary.main' : 'divider',
                    fontWeight: activeFilterCount > 0 ? 700 : 400,
                  }}
                >
                  Filters
                  {activeFilterCount > 0 && (
                    <Box
                      component="span"
                      sx={{
                        ml: 1,
                        px: 0.8,
                        py: 0.1,
                        bgcolor: 'primary.main',
                        color: 'white',
                        borderRadius: '10px',
                        fontSize: '11px',
                        fontWeight: 700,
                        lineHeight: 1.6,
                      }}
                    >
                      {activeFilterCount}
                    </Box>
                  )}
                </Button>
              </Stack>
            }
            sx={{ px: 0.5, py: 0, '& .MuiCardContent-root': { p: 0, pt: 0 } }}
          >
            <TableContainer>
              <Table size="small" stickyHeader sx={{ '& .MuiTableCell-root': { py: 0.5, px: 1 } }}>
                <TableHead>
                  <TableRow sx={{ bgcolor: '#f8f9fa' }}>
                    {[
                      'S/N',
                      'Partner Details',
                      'Admin Details',
                      'Access Level',
                      'Sub Partners',
                      'Total School',
                      'Commission',
                      'Bank Service',
                      'Color Scheme',
                      'Status',
                      'Action',
                    ].map((label) => (
                      <TableCell key={label}>
                        <Typography
                          sx={{
                            fontSize: '11.5px',
                            fontWeight: 700,
                            color: 'text.secondary',
                            textTransform: 'uppercase',
                            letterSpacing: 0.4,
                          }}
                        >
                          {label}
                        </Typography>
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {tableLoading ? (
                    [...Array(4)].map((_, i) => (
                      <TableRow key={i}>
                        {[...Array(10)].map((_, j) => (
                          <TableCell key={j}>
                            <Skeleton variant="text" width={j === 0 ? 30 : 60} />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : !emptyState.isEmpty ? (
                    filteredData.map((agent) => {
                      const initials = (agent.organizationName || 'NA')
                        .split(' ')
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join('')
                        .toUpperCase();
                      const fullName = `${agent.fname || ''} ${agent.lname || ''}`.trim();
                      const adminInitials = fullName
                        ? fullName
                            .split(' ')
                            .slice(0, 2)
                            .map((w) => w[0])
                            .join('')
                            .toUpperCase()
                        : 'NA';
                      const level = Number(agent.access_level);
                      const colorMap = {
                        1: { color: '#2ca87f', bg: '#e6f4ee' },
                        2: { color: theme.palette.primary.main, bg: theme.palette.primary.light },
                        3: { color: '#f57c00', bg: '#fff3e0' },
                      };
                      const levelConfig = colorMap[level] || { color: '#757575', bg: '#f5f5f5' };

                      return (
                        <TableRow key={agent.id} hover>
                          <TableCell>
                            <Typography color="textSecondary" variant="h6" fontWeight="400">
                              {agent.s_n}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            {editRowId === agent.id ? (
                              <TextField
                                value={editedData?.organizationName || ''}
                                onChange={(e) => handleChange(e, 'organizationName', agent)}
                                fullWidth
                              />
                            ) : (
                              <Stack direction="row" spacing={1.5} alignItems="flex-start">
                                <Avatar
                                  src={agent.imgsrc}
                                  alt={agent.organizationName}
                                  sx={{
                                    width: 50,
                                    height: 50,
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    bgcolor: '#2196f3',
                                    flexShrink: 0,
                                  }}
                                >
                                  {!agent.imgsrc && initials}
                                </Avatar>
                                <Box>
                                  <Typography
                                    variant="subtitle2"
                                    fontWeight="700"
                                    sx={{ lineHeight: 1.3, color: 'text.primary' }}
                                  >
                                    {agent.organizationName || 'N/A'}
                                  </Typography>
                                  <Typography
                                    variant="caption"
                                    color="textSecondary"
                                    sx={{ display: 'block', lineHeight: 1.4 }}
                                  >
                                    {agent.phoneNumber || 'N/A'} | {agent.state_name || 'N/A'}{' '}
                                    Region
                                  </Typography>
                                  <Typography
                                    variant="caption"
                                    color="textSecondary"
                                    sx={{ display: 'block', lineHeight: 1.4 }}
                                  >
                                    {agent.contactDetails || 'N/A'}
                                  </Typography>
                                </Box>
                              </Stack>
                            )}
                          </TableCell>
                          <TableCell>
                            <Stack direction="row" spacing={1.5} alignItems="flex-start">
                              <Avatar
                                src={agent.avatar || agent.admin_avatar}
                                alt={fullName}
                                sx={{
                                  width: 50,
                                  height: 50,
                                  fontSize: '12px',
                                  fontWeight: 700,
                                  bgcolor: '#2196f3',
                                  flexShrink: 0,
                                }}
                              >
                                {!(agent.avatar || agent.admin_avatar) && adminInitials}
                              </Avatar>
                              <Box>
                                <Typography
                                  variant="subtitle2"
                                  fontWeight="700"
                                  sx={{ lineHeight: 1.3, color: 'text.primary' }}
                                >
                                  {fullName || 'N/A'}
                                </Typography>
                                <Typography
                                  variant="caption"
                                  color="textSecondary"
                                  sx={{ display: 'block', lineHeight: 1.4 }}
                                >
                                  {agent.phone || 'N/A'}
                                </Typography>
                                <Typography
                                  variant="caption"
                                  color="textSecondary"
                                  sx={{ display: 'block', lineHeight: 1.4 }}
                                >
                                  {agent.email || 'N/A'}
                                </Typography>
                              </Box>
                            </Stack>
                          </TableCell>

                          <TableCell>
                            <Chip
                              size="small"
                              label={`${level}`}
                              sx={{
                                bgcolor: levelConfig.bg,
                                color: levelConfig.color,
                                fontWeight: 600,
                                borderRadius: '8px',
                              }}
                            />
                          </TableCell>
                          <TableCell>
                            <Box
                              sx={{
                                bgcolor: '#ede9fe',
                                color: '#6d28d9',
                                borderRadius: '20px',
                                px: 2,
                                py: 0.4,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 700,
                                fontSize: '13px',
                                minWidth: '36px',
                              }}
                            >
                              {agent.sub_agents_count ?? 0}
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Stack
                              direction="row"
                              spacing={0}
                              onClick={() => handleViewSchools(agent, 'view')}
                              sx={{
                                borderRadius: '6px',
                                overflow: 'hidden',
                                fontWeight: '800',
                                width: 'fit-content',
                                cursor: 'pointer',
                                '&:hover': { opacity: 0.85 },
                              }}
                            >
                              <Box sx={{ px: 1.5, py: 0.5 }}>
                                <Typography variant="subtitle3" fontWeight="800" color="#333333">
                                  School
                                </Typography>
                              </Box>
                              <Box sx={{ bgcolor: 'primary.main', px: 1.5, py: 0.5 }}>
                                <Typography
                                  variant="caption"
                                  fontWeight="700"
                                  sx={{ color: '#fff' }}
                                >
                                  {agent.tenants_count ?? 0}
                                </Typography>
                              </Box>
                            </Stack>
                          </TableCell>
                          <TableCell>
                            <Typography sx={{ fontSize: '12px', fontWeight: 600 }}>
                              {agent.commission != null ? `${agent.commission}%` : '—'}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography sx={{ fontSize: '12px', fontWeight: 600 }}>
                              {agent.bank_service_id
                                ? bankServiceName(agent.bank_service_id) || 'Configured'
                                : '—'}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Tooltip
                              title={`Header: ${agent.headerColor || 'Default'} · Primary: ${agent.primaryColor || 'Default'}`}
                            >
                              <Box
                                sx={{
                                  width: 24,
                                  height: 24,
                                  borderRadius: '50%',
                                  overflow: 'hidden',
                                  position: 'relative',
                                  border: '2px solid rgba(255,255,255,0.8)',
                                  boxShadow: '0 0 0 1px rgba(0,0,0,0.12)',
                                }}
                              >
                                <Box
                                  sx={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    right: 0,
                                    height: '50%',
                                    bgcolor:
                                      agent.headerColor || agent.primaryColor || theme.palette.primary.main,
                                  }}
                                />
                                <Box
                                  sx={{
                                    position: 'absolute',
                                    top: '50%',
                                    left: 0,
                                    right: 0,
                                    bottom: 0,
                                    bgcolor: agent.primaryColor || theme.palette.primary.main,
                                  }}
                                />
                              </Box>
                            </Tooltip>
                          </TableCell>
                          <TableCell>
                            {editRowId === agent.id ? (
                              <Select
                                value={editedData?.status || ''}
                                onChange={(e) => handleChange(e, 'status', agent)}
                                fullWidth
                              >
                                {statusOptions.map((option) => (
                                  <MenuItem key={option.value} value={option.value}>
                                    {option.label}
                                  </MenuItem>
                                ))}
                              </Select>
                            ) : (
                              <Chip
                                sx={{
                                  bgcolor:
                                    agent.status == 'active'
                                      ? '#dcfee6'
                                      : agent.status == 'inactive'
                                        ? '#ffe4e6'
                                        : '#f3f4f6',
                                  color:
                                    agent.status === 'active'
                                      ? '#16a34a'
                                      : agent.status == 'inactive'
                                        ? '#e11d48'
                                        : '#4b5563',
                                  borderRadius: '6px',
                                  fontWeight: 600,
                                  px: 2,
                                }}
                                size="small"
                                label={agent.status}
                              />
                            )}
                          </TableCell>
                          <TableCell>
                            <ActionMenuCell
                              agent={agent}
                              navigate={navigate}
                              accessLevel={user?.organization?.access_level ?? 1}
                              handleImpersonate={confirmImpersonate}
                              handleUpdateAgent={handleUpdateAgent}
                              handleViewSchools={handleViewSchools}
                              handleManagePermissions={handleManagePermissions}
                              handleSetCommission={handleSetCommission}
                              handleManageReferral={handleManageReferral}
                              handleManageBankService={handleManageBankService}
                              // handleManageGateway={handleManageGateway}
                              handleChangeColorScheme={handleChangeColorScheme}
                              handleDeleteAgent={handleDeleteAgent}
                              handleDeleteOrganization={handleDeleteOrganization}
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <EmptyTableState
                      colSpan={12}
                      message={emptyState.message}
                      description={emptyState.description}
                      type={emptyState.type}
                    />
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              rowsPerPageOptions={[5, 10, 20, 50, 100]}
              component="div"
              count={totalRows}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={(event, newPage) => setPage(newPage)}
              onRowsPerPageChange={(event) => {
                setRowsPerPage(parseInt(event.target.value, 10));
                setPage(0);
              }}
            />
          </ParentCard>
        </TabPanel>

        <TabPanel value={tab} index={1}>
          <ManageTeamTab
            organizationId={user?.organization?.id}
            accessLevel={user?.organization?.access_level ?? 1}
          />
        </TabPanel>
        <AgentModal
          open={isRegisterModalOpen || isModalOpen}
          onClose={() => {
            setIsRegisterModalOpen(false);
            setIsModalOpen(false);
            if (actionType === 'update') {
              setSelectedAgent(null);
            }
          }}
          handleRefresh={handleRefresh}
          selectedAgent={selectedAgent}
          actionType={isModalOpen ? actionType : 'create'}
        />

        {/* Impersonate Confirmation */}
        <Dialog
          open={impersonateConfirmOpen}
          onClose={() => {
            setImpersonateConfirmOpen(false);
            setAgentToImpersonate(null);
          }}
          maxWidth="xs"
          fullWidth
        >
          <DialogTitle sx={{ fontWeight: 600 }}>Login as Partner</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary">
              Are you sure you want to login as{' '}
              <strong>{agentToImpersonate?.organizationName || 'this partner'}</strong>? You will be
              able to return to your account at any time.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
            <Button
              variant="outlined"
              size="small"
              onClick={() => {
                setImpersonateConfirmOpen(false);
                setAgentToImpersonate(null);
              }}
            >
              Cancel
            </Button>
            <Button size="small" onClick={handleConfirmedImpersonate}>
              Yes, Login As
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete Confirmation */}
        <Dialog open={deleteDialogOpen} onClose={handleCancelDelete} maxWidth="xs" fullWidth>
          <DialogTitle sx={{ fontWeight: 600 }}>Delete Partner</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary">
              Are you sure you want to delete{' '}
              <strong>{agentToDelete?.organizationName || 'this partner'}</strong>? This action
              cannot be undone.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
            <Button variant="outlined" size="small" onClick={handleCancelDelete}>
              Cancel
            </Button>
            <Button size="small" color="error" onClick={handleConfirmDelete}>
              Yes, Delete
            </Button>
          </DialogActions>
        </Dialog>

        {/* Organization Delete Confirmation */}
        <Dialog
          open={deleteConfirmOpen}
          onClose={handleCancelDeleteOrganization}
          maxWidth="xs"
          fullWidth
        >
          <DialogTitle sx={{ fontWeight: 600 }}>Delete Partner</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary">
              Are you sure you want to delete{' '}
              <strong>{selectedAgent?.organizationName || 'this partner'}</strong>? This action
              cannot be undone. This can only be done if no schools are attached to this partner.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
            <Button
              variant="outlined"
              size="small"
              onClick={handleCancelDeleteOrganization}
            >
              Cancel
            </Button>
            <Button size="small" color="error" onClick={handleConfirmDeleteOrganization}>
              Yes, Delete
            </Button>
          </DialogActions>
        </Dialog>

        <TotalSchoolModal
          open={isSchoolModalOpen}
          onClose={() => setIsSchoolModalOpen(false)}
          stats={analytics}
        />
        <TotalTransactionModal
          open={isTransactionModalOpen}
          onClose={() => setIsTransactionModalOpen(false)}
          transactionVolume={analytics?.transactionVolume ?? 0}
          transactionPending={analytics?.transactionPending ?? 0}
        />
        <PlanDistributionModal
          open={isPlanModalOpen}
          onClose={() => setIsPlanModalOpen(false)}
          planDistribution={planDistribution}
          totalOrganizations={analytics?.totalOrganizations ?? 0}
        />
        <SubscriptionModal
          open={openSubscriptionModal}
          onClose={() => setOpenSubscriptionModal(false)}
        />

        {/* Filter Side Drawer */}
        <FilterSideDrawer
          open={filterDrawerOpen}
          onClose={() => setFilterDrawerOpen(false)}
          filters={agentFilterDefs}
          title="Filter Agents"
          onApply={handleFilterApply}
          onReset={handleFilterReset}
          onFilterChange={handleFilterChange}
        />
      </Box>
    </PageContainer>
  );
};

export default Partner;
