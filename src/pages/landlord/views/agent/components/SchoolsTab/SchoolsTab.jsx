import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Typography,
  Box,
  useTheme,
  Stack,
  TextField,
  Button,
  Alert,
  Chip,
  Skeleton,
  Tabs,
  Tab,
  Divider,
  Avatar,
  Paper,
  IconButton,
  Tooltip,
  Dialog,
  DialogContent,
  DialogActions,
  Snackbar,
  Portal,
} from '@mui/material';
import { IconGridDots, IconUserPlus, IconChartBar } from '@tabler/icons-react';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import BusinessIcon from '@mui/icons-material/Business';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { useAuth } from '@/hooks/useAuth';

import ReusableModal from '@/components/shared/ReusableModal';
import RegisterSchoolForm from '@/components/landlord/add-school/component/RegisterSchool';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';

import {
  getProspectiveTenants,
  getSchools,
  approveProspectiveTenant,
  rejectProspectiveTenant,
  updateSchool,
  approveSchoolOnboarding,
  deleteProspectiveTenant,
  reassignSchoolOrganization,
  loginAsSchool,
} from '@/api/landlord/school/schoolApi';
import { safeWindowOpen } from '@/utils/safeWindowOpen';
import agentApi from '@/api/landlord/organizations/agent';
import SchoolProfileModal from '@/components/shared/SchoolProfileModal';
import ReusablePieChart from '@/components/shared/charts/ReusablePieChart';
import TotalSchoolModal from '../TotalSchoolModal';
import SubscriptionModal from '@/pages/landlord/dashboard/components/SubscriptionModal';

import {
  getSpaContact,
  getOwnerContact,
  getHeadContact,
  formatDate,
  StatusChip,
} from './Schooltabhelpers';
import ApplicationReview from './ApplicationReview';
import SetupApprovals from './SetupApprovals';
import ApprovedSchoolsTab from './ApprovedSchoolsTab';
import { usePermissions } from '@/context/AgentContext/permissions';
import PlanDistributionModal from '../PlanDistributionModal';
import ManageSchoolGateway from '../ManageSchoolGateway';
import ReassignOrganizationDialog from './ReassignOrganizationDialog';
import gatewayApi from '@/api/landlord/gateway/gatewayApi';
import LoginActivitiesCard from '@/components/shared/cards/LoginActivitiesCard';

// ── PersonCard ────────────────────────────────────────────────────────────────

const PersonCard = ({ title, name, gender, email, phone, image, bgColor }) => (
  <Box
    sx={{
      flex: 1,
      border: '1px solid #e5e7eb',
      borderRadius: 2,
      p: 2.5,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 1.5,
      minWidth: 0,
      bgcolor: bgColor || '#F7F8FA',
    }}
  >
    <Typography variant="subtitle2" fontWeight={700}>
      {title}
    </Typography>
    <Avatar src={image} sx={{ width: 52, height: 52, bgcolor: '#fff', color: '#9e9e9e' }}>
      {!image && <PersonOutlineIcon sx={{ fontSize: 35 }} />}
    </Avatar>
    <Box sx={{ width: '100%' }}>
      {[
        ['Name', name],
        ['Sex', gender],
        ['Email', email],
        ['Phone', phone],
      ].map(([label, val]) => (
        <Box key={label} sx={{ display: 'flex', gap: 0.5, mb: 0.5 }}>
          <Typography variant="caption" fontWeight={700} sx={{ minWidth: 42, color: '#374151' }}>
            {label}:
          </Typography>
          {/* This card's background is a fixed pastel tone regardless of app
            mode (bgColor prop) — the theme-aware `text.secondary` token
            would flip to a near-white gray in dark mode and vanish against
            it, so this stays a literal gray paired with the card's own
            fixed palette, same as the label above. */}
          <Typography variant="caption" sx={{ color: '#6b7280', wordBreak: 'break-all' }}>
            {val || '—'}
          </Typography>
        </Box>
      ))}
    </Box>
  </Box>
);

// ── ReviewModal ───────────────────────────────────────────────────────────────

const ReviewModal = ({ open, onClose, prospect, onApprove, onReject, loading }) => {
  const { can } = usePermissions();

  const [rejectReason, setRejectReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [openConfirmReject, setOpenConfirmReject] = useState(false);
  const [openConfirmReapprove, setOpenConfirmReapprove] = useState(false);

  useEffect(() => {
    if (!open) {
      setRejectReason('');
      setShowRejectInput(false);
      setOpenConfirmReapprove(false);
    }
  }, [open]);

  if (!prospect) return null;

  const spa = getSpaContact(prospect);
  const owner = getOwnerContact(prospect);
  const head = getHeadContact(prospect);
  const lga = prospect.state_lga?.lganame || prospect.state_lga?.lga_name || '';
  const stateName = prospect.state_lga?.state?.state_name || '';
  const agent = prospect.agent;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3, overflow: 'hidden' } }}
    >
      <Box
        sx={{
          px: 3,
          py: 1.5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Typography variant="subtitle1" fontWeight={700}>
          Review Application
        </Typography>
        <StatusChip status={prospect.status} />
      </Box>

      <DialogContent sx={{ p: 0 }}>
        {/* School hero */}
        <Box
          sx={{
            px: 3,
            pt: 3,
            pb: 2,
            display: 'flex',
            gap: 3,
            alignItems: 'flex-start',
            borderBottom: '1px solid #f0f0f0',
          }}
        >
          <Avatar
            src={prospect.logo || prospect.image}
            variant="rounded"
            sx={{
              width: 120,
              height: 120,
              borderRadius: 2,
              bgcolor: 'primary.light',
              fontSize: 28,
              color: 'primary.main',
              flexShrink: 0,
            }}
          >
            {!prospect.logo && !prospect.image && (
              <PersonOutlineIcon sx={{ fontSize: 90, color: '#9e9e9e' }} />
            )}
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h6" fontWeight={800} sx={{ mb: 0.5 }}>
              {prospect.tenant_name}
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 1 }}>
              {lga && (
                <Typography variant="body2" color="text.secondary">
                  {lga}
                </Typography>
              )}
              {stateName && (
                <Chip
                  label={stateName.toUpperCase()}
                  size="small"
                  sx={{
                    bgcolor: '#5e35b1',
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: '10px',
                    height: 20,
                    borderRadius: '4px',
                  }}
                />
              )}
              {prospect.session_term && (
                <Chip
                  label={prospect.session_term}
                  size="small"
                  sx={{
                    bgcolor: '#2e7d32',
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: '10px',
                    height: 20,
                    borderRadius: '4px',
                  }}
                />
              )}
            </Stack>
            <Typography variant="body2" color="text.secondary">
              <strong>Address:</strong> {prospect.address || '—'}
              {stateName ? `, ${stateName} State, Nigeria` : ''}
            </Typography>
            {agent && (
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 1 }}>
                <BusinessIcon sx={{ fontSize: 14, color: '#9ca3af' }} />
                <Typography variant="caption" color="text.secondary">
                  <strong>Partner:</strong>{' '}
                  {agent.organization_name || agent.org_name || agent.name}
                  {agent.organization_email || agent.email
                    ? ` · ${agent.organization_email || agent.email}`
                    : ''}
                </Typography>
              </Stack>
            )}
          </Box>
        </Box>

        {/* Person cards */}
        <Box sx={{ px: 3, py: 2.5, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <PersonCard
            title="School Owner"
            name={owner.name}
            gender={owner.gender}
            email={owner.email}
            phone={owner.phone}
            image={owner.image}
            bgColor="#EEF2FF"
          />
          <PersonCard
            title="School Head"
            name={head.name}
            gender={head.gender}
            email={head.email}
            phone={head.phone}
            image={head.image}
            bgColor="#ECFDF5"
          />
          <PersonCard
            title="School SPA"
            name={spa.name}
            gender={prospect.administrator_info?.school_spa?.admin_gender || ''}
            email={spa.email}
            phone={spa.phone}
            image={spa.image}
            bgColor="#FFF7ED"
          />
        </Box>

        {/* Submitted / Approved-by banner */}
        <Box
          sx={{
            px: 3,
            py: 1.5,
            mx: 3,
            mb: 2,
            bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(59,130,246,0.12)' : '#EEF4FF'),
            borderLeft: '4px solid #3B82F6',
            borderRadius: 1,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1,
          }}
        >
          <Typography variant="body2">
            <Box component="span" sx={{ fontWeight: 700 }}>
              Submitted:
            </Box>{' '}
            <Box component="span" sx={{ color: '#6b7280' }}>
              {formatDate(prospect.created_at)}
            </Box>
          </Typography>
          {prospect.approved_by && prospect.approved_at && (
            <Typography variant="body2" sx={{ textAlign: 'right' }}>
              <Box component="span" sx={{ fontWeight: 700 }}>
                Approved by &amp; Reviewed by:
              </Box>{' '}
              <Box component="span" sx={{ fontWeight: 600 }}>
                {prospect.approved_by?.full_name ||
                  `${prospect.approved_by?.fname || ''} ${prospect.approved_by?.lname || ''}`.trim() ||
                  '—'}
              </Box>{' '}
              <Box component="span" sx={{ color: '#6b7280' }}>
                at {formatDate(prospect.approved_at)}
              </Box>
            </Typography>
          )}
        </Box>
        {/* Submitted / Rejected-by banner */}
        {prospect.status == 'rejected' && (
          <Box
            sx={{
              px: 3,
              py: 1.5,
              mx: 3,
              mb: 2,
              bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(59,130,246,0.12)' : '#EEF4FF'),
              borderLeft: '4px solid #3B82F6',
              borderRadius: 1,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            <Typography variant="body2">
              <Box component="span" sx={{ fontWeight: 700 }}>
                Date Rejected:
              </Box>{' '}
              <Box component="span" sx={{ color: '#6b7280' }}>
                {formatDate(prospect.created_at)}
              </Box>
            </Typography>
            {prospect.rejected_by && prospect.rejected_at && (
              <Typography variant="body2" sx={{ textAlign: 'right' }}>
                <Box component="span" sx={{ fontWeight: 700 }}>
                  Rejected by &amp; Reviewed by:
                </Box>{' '}
                <Box component="span" sx={{ fontWeight: 600 }}>
                  {prospect.rejected_by?.full_name ||
                    `${prospect.rejected_by?.fname || ''} ${prospect.rejected_by?.lname || ''}`.trim() ||
                    '—'}
                </Box>{' '}
                <Box component="span" sx={{ color: '#6b7280' }}>
                  at {formatDate(prospect.rejected_at)}
                </Box>
              </Typography>
            )}
          </Box>
        )}

        {prospect.status === 'rejected' && prospect.rejection_reason && (
          <Box sx={{ px: 3, pb: 2 }}>
            <Alert severity="error" sx={{ borderRadius: 2 }}>
              <strong>Rejection reason:</strong> {prospect.rejection_reason}
            </Alert>
          </Box>
        )}
        {showRejectInput && (
          <Box sx={{ px: 3, pb: 2 }}>
            <TextField
              fullWidth
              multiline
              rows={3}
              label="Rejection Reason (optional)"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
            />
          </Box>
        )}
      </DialogContent>

      <Divider />
      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        {prospect.status === 'pending' && !can('landlord.school.approval') && (
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
            Only Level 1 agents can approve or reject applications
          </Typography>
        )}
        <Button
          variant="outlined"
          size="small"
          onClick={onClose}
          sx={{ borderRadius: 2, textTransform: 'none', minWidth: 80 }}
        >
          Close
        </Button>
        {prospect.status === 'pending' && can('landlord.school.approval') && (
          <>
            {!showRejectInput ? (
              <>
                <Button
                  size="small"
                  color="error"
                  startIcon={<CancelOutlinedIcon />}
                  onClick={() => setShowRejectInput(true)}
                  disabled={loading}
                  sx={{ borderRadius: 2, textTransform: 'none' }}
                >
                  Reject
                </Button>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<CheckCircleOutlineIcon />}
                  onClick={() => onApprove(prospect.id)}
                  disabled={loading}
                  sx={{
                    borderRadius: 2,
                    textTransform: 'none',
                  }}
                >
                  {loading ? (
                    <Skeleton variant="text" width={120} height={18} />
                  ) : (
                    'Approve & Provision'
                  )}
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => setShowRejectInput(false)}
                  disabled={loading}
                  sx={{ borderRadius: 2, textTransform: 'none' }}
                >
                  Cancel Rejection
                </Button>
                <Button
                  size="small"
                  color="error"
                  startIcon={<CancelOutlinedIcon />}
                  onClick={() => setOpenConfirmReject(true)}
                  disabled={loading}
                  sx={{ borderRadius: 2, textTransform: 'none' }}
                >
                  {loading ? <Skeleton variant="text" width={100} height={18} /> : 'Confirm Reject'}
                </Button>
              </>
            )}
          </>
        )}
        {prospect.status === 'rejected' && can('landlord.school.approval') && (
          <Button
            variant="contained"
            size="small"
            startIcon={<CheckCircleOutlineIcon />}
            onClick={() => setOpenConfirmReapprove(true)}
            disabled={loading}
            sx={{
              borderRadius: 2,
              textTransform: 'none',
            }}
          >
            {loading ? <CircularProgress size={18} color="inherit" /> : 'Re-approve Application'}
          </Button>
        )}
      </DialogActions>

      <ConfirmationDialog
        open={openConfirmReject}
        onClose={() => setOpenConfirmReject(false)}
        onConfirm={() => {
          setOpenConfirmReject(false);
          onReject(prospect.id, rejectReason);
        }}
        title="Confirm Rejection"
        message={`Are you sure you want to reject this School Application for "${prospect.tenant_name}"?`}
        confirmText="Yes, Reject"
        severity="error"
      />

      <ConfirmationDialog
        open={openConfirmReapprove}
        onClose={() => setOpenConfirmReapprove(false)}
        onConfirm={() => {
          setOpenConfirmReapprove(false);
          onApprove(prospect.id);
        }}
        title="Confirm Re-approval"
        message={`Are you sure you want to re-approve and provision this School Application for "${prospect.tenant_name}"? This will create the school database and send login credentials.`}
        confirmText="Yes, Re-approve & Provision"
        severity="warning"
      />
    </Dialog>
  );
};

// ── Main SchoolsTab ───────────────────────────────────────────────────────────

const SchoolsTab = ({
  onAddSchool,
  organizationId = null,
  handleRefresh,
  refreshKey,
  isViewingProfile = false,
  isDashboard = false,
}) => {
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

  const { user } = useAuth();
  const { can } = usePermissions();

  const [activeTab, setActiveTab] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // `schoolList`/`schoolLoading` stay unfiltered — they only feed the
  // analytics/summary stat cards above the tabs, which need the org's true
  // totals regardless of whatever filters are active on the tables below.
  const [prospectList, setProspectList] = useState([]);
  const [schoolList, setSchoolList] = useState([]);
  const [prospectLoading, setProspectLoading] = useState(true);
  const [schoolLoading, setSchoolLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Each sub-tab's table now queries the backend independently with its own
  // filters, instead of all three re-deriving from one shared, unfiltered
  // list via client-side filtering.
  const [setupList, setSetupList] = useState([]);
  const [setupLoading, setSetupLoading] = useState(true);
  const [approvedList, setApprovedList] = useState([]);
  const [approvedLoading, setApprovedLoading] = useState(true);

  const EMPTY_SCHOOL_FILTERS = { search: '', status: '', date_from: '', date_to: '' };
  const [prospectFilters, setProspectFilters] = useState(EMPTY_SCHOOL_FILTERS);
  const [setupFilters, setSetupFilters] = useState(EMPTY_SCHOOL_FILTERS);
  const [approvedFilters, setApprovedFilters] = useState(EMPTY_SCHOOL_FILTERS);

  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openDeactivateDialog, setOpenDeactivateDialog] = useState(false);
  const [openApproveOnboardingDialog, setOpenApproveOnboardingDialog] = useState(false);
  const [schoolToDelete, setSchoolToDelete] = useState(null);
  const [schoolToDeactivate, setSchoolToDeactivate] = useState(null);
  const [schoolToApproveOnboarding, setSchoolToApproveOnboarding] = useState(null);

  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewProspect, setReviewProspect] = useState(null);
  const [openAddModal, setOpenAddModal] = useState(false);
  const [openEditModal, setOpenEditModal] = useState(false);
  const [isEditingProspective, setIsEditingProspective] = useState(false);
  const [selectedSchool, setSelectedSchool] = useState(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileSchool, setProfileSchool] = useState(null);

  const [gatewayModalOpen, setGatewayModalOpen] = useState(false);
  const [gatewaySchool, setGatewaySchool] = useState(null);

  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [schoolToReassign, setSchoolToReassign] = useState(null);
  const [reassignConfirmOpen, setReassignConfirmOpen] = useState(false);
  const [reassignTargetOrg, setReassignTargetOrg] = useState(null);

  const isActive = schoolToDeactivate
    ? String(schoolToDeactivate.status || '').toLowerCase() === 'active'
    : false;

  // Analytics modals
  const [openPlanModal, setOpenPlanModal] = useState(false);
  const [openTotalSchoolModal, setOpenTotalSchoolModal] = useState(false);
  const [openSubscriptionModal, setOpenSubscriptionModal] = useState(false);
  const [analyticsRefreshKey, setAnalyticsRefreshKey] = useState(0);

  // Analytics state for TotalSchoolModal
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  // Subscription stats
  const [subscriptionStats, setSubscriptionStats] = useState({
    total: 0,
    active: 0,
    secondary: 0,
    primary: 0,
  });
  const [subscriptionStatsLoading, setSubscriptionStatsLoading] = useState(true);

  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const notify = (message, severity = 'success') => setSnackbar({ open: true, message, severity });

  // ── Data fetching ─────────────────────────────────────────────────────────

  const handleManageGateway = (school) => {
    setGatewaySchool(school);
    setGatewayModalOpen(true);
  };

  const handleSaveGateway = async (data) => {
    try {
      await gatewayApi.saveSchoolGateway(data);
      notify('Gateway saved successfully');
      setGatewayModalOpen(false);
    } catch (err) {
      notify(err?.response?.data?.message || 'Failed to save gateway', 'error');
    }
  };

  const handleChangeOrganization = (school) => {
    setSchoolToReassign(school);
    setReassignModalOpen(true);
  };

  const handleLoginAsSchool = async (school) => {
    if (!school) return;

    try {
      const response = await loginAsSchool(school.id);
      const opened = response?.redirect_url && safeWindowOpen(response.redirect_url);
      if (!opened) {
        notify(response?.message || 'Failed to log in as this school', 'error');
      }
    } catch (err) {
      notify(err?.message || 'Failed to log in as this school', 'error');
    }
  };

  const handleSelectReassignTarget = (school, organization) => {
    setReassignTargetOrg(organization);
    setReassignModalOpen(false);
    setReassignConfirmOpen(true);
  };

  const handleConfirmReassignOrganization = async () => {
    if (!schoolToReassign || !reassignTargetOrg) return;
    try {
      await reassignSchoolOrganization(schoolToReassign.id, reassignTargetOrg.id);
      notify('School reassigned to the new organization successfully');
      await fetchSchools();
      await fetchApprovedSchools();
    } catch (err) {
      notify(err?.response?.data?.message || err?.message || 'Failed to reassign school', 'error');
    } finally {
      setReassignConfirmOpen(false);
      setReassignTargetOrg(null);
      setSchoolToReassign(null);
    }
  };

  // Applications Review's own filtered fetch — search/status/date range are
  // sent to the backend, never filtered client-side.
  const fetchProspects = useCallback(
    async (filters = prospectFilters) => {
      setProspectLoading(true);
      try {
        const data = await getProspectiveTenants(filters);
        const all = Array.isArray(data) ? data : [];
        setProspectList(
          organizationId
            ? all.filter((p) => String(p.organization_id) === String(organizationId))
            : all,
        );
      } catch (err) {
        notify(err?.message || 'Failed to fetch applications', 'error');
      } finally {
        setProspectLoading(false);
      }
    },
    [organizationId, prospectFilters],
  );

  // Unfiltered — only feeds the analytics/summary stat cards above the tabs.
  const fetchSchools = useCallback(async () => {
    setSchoolLoading(true);
    try {
      const data = await getSchools();
      const all = Array.isArray(data) ? data : [];
      setSchoolList(
        organizationId
          ? all.filter((s) => String(s.organization_id) === String(organizationId))
          : all,
      );
    } catch (err) {
      notify(err?.message || 'Failed to fetch schools', 'error');
    } finally {
      setSchoolLoading(false);
    }
  }, [organizationId]);

  // Setup Approvals' own filtered fetch — always scoped server-side to
  // tenants that haven't finished onboarding approval yet.
  const fetchSetupSchools = useCallback(
    async (filters = setupFilters) => {
      setSetupLoading(true);
      try {
        const data = await getSchools({ ...filters, exclude_onboarding_status: 'approved' });
        const all = Array.isArray(data) ? data : [];
        setSetupList(
          organizationId
            ? all.filter((s) => String(s.organization_id) === String(organizationId))
            : all,
        );
      } catch (err) {
        notify(err?.message || 'Failed to fetch schools', 'error');
      } finally {
        setSetupLoading(false);
      }
    },
    [organizationId, setupFilters],
  );

  // Approved Schools' own filtered fetch — always scoped server-side to
  // onboarding-approved tenants.
  const fetchApprovedSchools = useCallback(
    async (filters = approvedFilters) => {
      setApprovedLoading(true);
      try {
        const data = await getSchools({ ...filters, onboarding_status: 'approved' });
        const all = Array.isArray(data) ? data : [];
        setApprovedList(
          organizationId
            ? all.filter((s) => String(s.organization_id) === String(organizationId))
            : all,
        );
      } catch (err) {
        notify(err?.message || 'Failed to fetch schools', 'error');
      } finally {
        setApprovedLoading(false);
      }
    },
    [organizationId, approvedFilters],
  );

  const handleProspectFilterApply = (filters) => {
    setProspectFilters(filters);
    fetchProspects(filters);
  };
  const handleSetupFilterApply = (filters) => {
    setSetupFilters(filters);
    fetchSetupSchools(filters);
  };
  const handleApprovedFilterApply = (filters) => {
    setApprovedFilters(filters);
    fetchApprovedSchools(filters);
  };

  // The unfiltered summary fetch always runs — the stat cards above the tabs
  // need the org's true totals regardless of which tab is open.
  useEffect(() => {
    fetchSchools();
  }, [fetchSchools]);

  // Each sub-tab now queries the backend independently, so only the tab
  // that's actually visible needs to (re)fetch on mount / tab switch.
  useEffect(() => {
    if (activeTab === 0) fetchProspects();
    else if (activeTab === 1) fetchSetupSchools();
    else if (activeTab === 2) fetchApprovedSchools();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // Fetch analytics for TotalSchoolModal
  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = organizationId
          ? await agentApi.getAnalyticsByOrgId(organizationId)
          : await agentApi.getAnalytics();
        if (res.status) setAnalytics(res.data);
      } catch (e) {
        console.error('Failed to fetch analytics', e);
      } finally {
        setAnalyticsLoading(false);
      }
    };
    fetchAnalytics();
  }, [analyticsRefreshKey, refreshKey, organizationId]);

  // Fetch subscription stats by school type
  useEffect(() => {
    const fetchSubscriptionStats = async () => {
      setSubscriptionStatsLoading(true);
      try {
        const res = await agentApi.getSubscriptionStatsBySchoolType(organizationId);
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
  }, [analyticsRefreshKey, refreshKey, organizationId]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleApplicationStatusChange = () => {
    // Increment refresh key to trigger fresh analytics fetch
    setAnalyticsRefreshKey((prev) => prev + 1);
    if (handleRefresh) handleRefresh();
  };

  const handleApprove = async (id) => {
    setActionLoading(true);
    try {
      await approveProspectiveTenant(id);
      // The approved application just became a real tenant — it now shows
      // up in Setup Approvals (pending onboarding), not the applications list.
      await fetchProspects();
      await fetchSchools();
      await fetchSetupSchools();
      setReviewOpen(false);
      handleApplicationStatusChange(); // Trigger analytics refresh
      notify('School approved and provisioned successfully');
    } catch (err) {
      notify(err?.message || 'Approval failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (id, reason) => {
    setActionLoading(true);
    try {
      await rejectProspectiveTenant(id, reason);
      await fetchProspects();
      await fetchSchools();
      setReviewOpen(false);
      handleApplicationStatusChange(); // Trigger analytics refresh
      notify('Application rejected');
    } catch {
      notify('Rejection failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeactivate = async (school) => {
    if (!school) return;

    try {
      const newStatus =
        school.status === 'active' || school.status === 'Active' ? 'inactive' : 'active';

      await updateSchool(school.id, { status: newStatus });

      notify(`School successfully ${newStatus === 'active' ? 'activated' : 'deactivated'}`);

      // The status change could affect whichever of the two tables' status
      // filter is currently applied, so refresh both alongside the summary.
      await fetchSchools();
      await fetchSetupSchools();
      await fetchApprovedSchools();
      await fetchProspects();
      setOpenDeactivateDialog(false);
      setSchoolToDeactivate(null);
    } catch (err) {
      notify('Failed to update school status', 'error');
    }
  };

  const handleApproveOnboarding = async (school) => {
    if (!school || school.onboarding_status === 'approved') return;

    setSchoolToApproveOnboarding(school);
    setOpenApproveOnboardingDialog(true);
  };

  const handleConfirmApproveOnboarding = async () => {
    if (!schoolToApproveOnboarding) return;

    try {
      await approveSchoolOnboarding(schoolToApproveOnboarding.id);
      notify('Onboarding approved successfully', 'success');
      // This moves the row from Setup Approvals to Approved Schools — both
      // tables need refreshing, plus the unfiltered summary counts.
      await fetchSchools();
      await fetchSetupSchools();
      await fetchApprovedSchools();
      setOpenApproveOnboardingDialog(false);
      setSchoolToApproveOnboarding(null);
    } catch (err) {
      notify('Failed to approve onboarding', 'error');
    }
  };

  const handleEdit = (school) => {
    setSelectedSchool(school);
    // If activeTab is 0 or 1, it's a prospective tenant
    setIsEditingProspective(activeTab === 0 || activeTab === 1);
    setOpenEditModal(true);
  };
  const handleViewProfile = (school) => {
    setProfileSchool(school);
    setProfileModalOpen(true);
  };

  const handleConfirmDeleteProspect = async () => {
    try {
      await deleteProspectiveTenant(schoolToDelete.id);
      await fetchProspects();
      setOpenDeleteDialog(false);
      setSchoolToDelete(null);
      notify('Application deleted successfully');
    } catch (err) {
      notify(err?.message || 'Failed to delete application', 'error');
    }
  };

  // ── Derived / summary ─────────────────────────────────────────────────────

  const getSchoolType = (s) => {
    const raw = s.raw || s;
    try {
      const t = raw.school_type;
      if (!t) return [];
      if (Array.isArray(t)) return t.map((v) => String(v).toLowerCase());
      const parsed = JSON.parse(t);
      return Array.isArray(parsed)
        ? parsed.map((v) => String(v).toLowerCase())
        : [String(parsed).toLowerCase()];
    } catch {
      return raw.school_type ? [String(raw.school_type).toLowerCase()] : [];
    }
  };

  const subscribedSchools = schoolList.filter((s) => !!(s.raw || s).domains?.[0]?.domain);

  // Use analytics data from API instead of hardcoded calculations
  const schoolSummary = useMemo(
    () => ({
      total: analytics?.totalSchools || 0,
      active: analytics?.activeSchools || 0,
      inactive: analytics?.inactiveSchools || 0,
      pending: analytics?.pendingSchools || 0,
      rejected: analytics?.rejectedSchools || 0,
      subscriptions: analytics?.subscriptions || subscribedSchools.length,
      primary:
        analytics?.primarySchools ||
        subscribedSchools.filter((s) => getSchoolType(s).includes('primary')).length,
      secondary:
        analytics?.secondarySchools ||
        subscribedSchools.filter((s) => getSchoolType(s).includes('secondary')).length,
    }),
    [analytics, subscribedSchools],
  );

  const planDistribution = analytics?.planDistribution ?? [];
  const planSeries = planDistribution.map((p) => p.total ?? 0);
  const planLabels = planDistribution.map((p) => p.label ?? '');
  const planColors = ['#EC468C', '#7987FF', '#FFA5CB', '#8B48E3', '#4CAF50', '#FF9800'];

  const sharedTabProps = { page, setPage, rowsPerPage, setRowsPerPage, setOpenAddModal, can };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Box>
        {/* ── Analytics Cards ── */}
        {can('landlord.school.analytics') &&
          user?.organization?.access_level == 1 &&
          !isViewingProfile &&
          !isDashboard && (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: 'repeat(4,1fr)' },
                gap: 2,
              }}
            >
              {/* Total Schools */}
              <Paper
                elevation={0}
                sx={{
                  p: '10px !important',
                  borderRadius: '14px',
                  bgcolor: isDark ? theme.palette.background.paper : '#ffffff',
                  border: '1px solid',
                  borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                  transition:
                    'transform 150ms ease, box-shadow 150ms ease, border-color 150ms ease',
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
                    Total Schools
                  </Typography>
                  <Tooltip title="View breakdown">
                    <IconButton
                      size="small"
                      onClick={() => setOpenTotalSchoolModal(true)}
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: '8px',
                        bgcolor: s0.bg,
                        color: s0.color,
                        '&:hover': { opacity: 0.85 },
                      }}
                    >
                      <IconChartBar size={18} color={s0.color} />
                    </IconButton>
                  </Tooltip>
                </Box>
                <Box
                  sx={{
                    background: isDark ? 'rgba(255,255,255,0.08)' : s0.bg,
                    borderRadius: 1,
                    px: 2,
                    py: 0.75,
                    display: 'inline-flex',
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
                    {analyticsLoading ? (
                      <Skeleton variant="text" width={30} />
                    ) : (
                      schoolSummary.total
                    )}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Approved
                    </Typography>
                    <Typography fontWeight={600}>
                      {analyticsLoading ? (
                        <Skeleton variant="text" width={20} />
                      ) : (
                        schoolSummary.active
                      )}
                    </Typography>
                  </Box>
                  <Divider orientation="vertical" flexItem sx={{ borderColor: '#E5E7EB' }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Pending
                    </Typography>
                    <Typography fontWeight={600}>
                      {analyticsLoading ? (
                        <Skeleton variant="text" width={20} />
                      ) : (
                        schoolSummary.pending
                      )}
                    </Typography>
                  </Box>
                  <Divider orientation="vertical" flexItem sx={{ borderColor: '#E5E7EB' }} />
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Rejected
                    </Typography>
                    <Typography fontWeight={600}>
                      {analyticsLoading ? (
                        <Skeleton variant="text" width={20} />
                      ) : (
                        schoolSummary.rejected
                      )}
                    </Typography>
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
                  transition:
                    'transform 150ms ease, box-shadow 150ms ease, border-color 150ms ease',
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
                  <IconButton
                    size="small"
                    onClick={() => setOpenSubscriptionModal(true)}
                    sx={{
                      width: 32,
                      height: 32,
                      borderRadius: '8px',
                      bgcolor: s1.bg,
                      color: s1.color,
                      '&:hover': { opacity: 0.85 },
                    }}
                  >
                    <IconChartBar size={18} color={s1.color} />
                  </IconButton>
                </Box>
                <Box
                  sx={{
                    background: isDark ? 'rgba(255,255,255,0.08)' : s1.bg,
                    borderRadius: 1,
                    px: 2,
                    py: 0.75,
                    display: 'inline-flex',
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
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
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
                  <Divider orientation="vertical" flexItem sx={{ borderColor: '#E5E7EB' }} />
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
                  <Divider orientation="vertical" flexItem sx={{ borderColor: '#E5E7EB' }} />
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
                  transition:
                    'transform 150ms ease, box-shadow 150ms ease, border-color 150ms ease',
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
                  <IconButton
                    size="small"
                    onClick={() => setOpenPlanModal(true)}
                    sx={{
                      width: 32,
                      height: 32,
                      borderRadius: '8px',
                      bgcolor: s3.bg,
                      color: s3.color,
                      '&:hover': { opacity: 0.85 },
                    }}
                  >
                    <IconChartBar size={18} color={s3.color} />
                  </IconButton>
                </Box>
                <Box sx={{ height: 130, display: 'flex', alignItems: 'center' }}>
                  {analyticsLoading ? (
                    <Skeleton variant="circular" width={110} height={110} sx={{ mx: 'auto' }} />
                  ) : planSeries.length > 0 ? (
                    <ReusablePieChart
                      series={planSeries}
                      colors={planColors}
                      labels={planLabels}
                      height={130}
                      hideCard
                    />
                  ) : (
                    <Skeleton variant="circular" width={110} height={110} sx={{ mx: 'auto' }} />
                  )}
                </Box>
              </Paper>
            </Box>
          )}
        {/* ── Tabs ── */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 0 }}>
          <Tabs
            value={activeTab}
            onChange={(_, v) => {
              setActiveTab(v);
              setPage(0);
            }}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              '& .MuiTab-root': {
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '14px',
                minHeight: 48,
              },
            }}
          >
            <Tab label="Applications Review" />
            <Tab
              label={
                <Stack direction="row" spacing={1} alignItems="center">
                  <span>Setup Approvals</span>
                  {/* {setupPendingCount > 0 && (
                    <Chip
                      size="small"
                      label={setupPendingCount}
                      sx={{
                        bgcolor: '#fef3c7',
                        color: '#d97706',
                        fontWeight: 700,
                        height: 18,
                        fontSize: '11px',
                      }}
                    />
                  )} */}
                </Stack>
              }
            />
            <Tab label="Approved Schools" />
          </Tabs>
        </Box>

        <Box sx={{ pt: 1 }}>
          {/* Tab panels */}
          {activeTab === 0 && (
            <ApplicationReview
              {...sharedTabProps}
              prospectList={prospectList}
              prospectLoading={prospectLoading}
              filters={prospectFilters}
              onApplyFilters={handleProspectFilterApply}
              onReview={(row) => {
                setReviewProspect(row);
                setReviewOpen(true);
              }}
              onEdit={handleEdit}
            />
          )}
          {activeTab === 1 && (
            <SetupApprovals
              {...sharedTabProps}
              schoolList={setupList}
              schoolLoading={setupLoading}
              prospectLoading={prospectLoading}
              filters={setupFilters}
              onApplyFilters={handleSetupFilterApply}
              onReview={(row) => {
                setReviewProspect(row);
                setReviewOpen(true);
              }}
              onEdit={handleEdit}
              onApproveOnboarding={handleApproveOnboarding}
            />
          )}
          {activeTab === 2 && (
            <ApprovedSchoolsTab
              {...sharedTabProps}
              schoolList={approvedList}
              schoolLoading={approvedLoading}
              filters={approvedFilters}
              onApplyFilters={handleApprovedFilterApply}
              onViewProfile={handleViewProfile}
              onApproveOnboarding={handleApproveOnboarding}
              onEdit={handleEdit}
              onManageGateway={handleManageGateway}
              onDeactivate={(school) => {
                setSchoolToDeactivate(school);
                setOpenDeactivateDialog(true);
              }}
              onChangeOrganization={handleChangeOrganization}
              canReassignOrganization={user?.organization?.access_level == 1}
              onLoginAsSchool={handleLoginAsSchool}
              canLoginAsSchool={user?.organization?.access_level == 1}
            />
          )}
        </Box>

        {/* ── Modals & overlays ── */}
        <ReviewModal
          open={reviewOpen}
          onClose={() => setReviewOpen(false)}
          prospect={reviewProspect}
          onApprove={handleApprove}
          onReject={handleReject}
          loading={actionLoading}
        />

        <SchoolProfileModal
          open={profileModalOpen}
          onClose={() => setProfileModalOpen(false)}
          school={profileSchool}
        />

        <ReusableModal
          open={openAddModal}
          onClose={() => setOpenAddModal(false)}
          title="Register School"
          size="large"
        >
          <RegisterSchoolForm
            actionType="create"
            organizationId={organizationId}
            onSubmit={() => {
              setOpenAddModal(false);
              fetchProspects();
              if (handleRefresh) handleRefresh();
            }}
            onCancel={() => setOpenAddModal(false)}
            useProspective
          />
        </ReusableModal>

        <ReusableModal
          open={openEditModal}
          onClose={() => setOpenEditModal(false)}
          title="Edit School"
          size="large"
        >
          <RegisterSchoolForm
            actionType="update"
            organizationId={organizationId}
            selectedSchool={selectedSchool}
            onSubmit={() => {
              setOpenEditModal(false);
              fetchProspects();
              fetchSchools();
              fetchSetupSchools();
              fetchApprovedSchools();
            }}
            onCancel={() => setOpenEditModal(false)}
            useProspective={isEditingProspective}
          />
        </ReusableModal>

        <ConfirmationDialog
          open={openDeleteDialog}
          onClose={() => {
            setOpenDeleteDialog(false);
            setSchoolToDelete(null);
          }}
          onConfirm={handleConfirmDeleteProspect}
          title="Delete Application"
          message={`Are you sure you want to delete the application for "${schoolToDelete?.tenant_name || schoolToDelete?.institutionName}"? This is irreversible.`}
          confirmText="Delete"
          severity="error"
        />

        <ConfirmationDialog
          open={openDeactivateDialog}
          onClose={() => setOpenDeactivateDialog(false)}
          onConfirm={() => handleDeactivate(schoolToDeactivate)}
          title={isActive ? 'Deactivate School' : 'Activate School'}
          message={`Are you sure you want to ${isActive ? 'deactivate' : 'activate'} ${schoolToDeactivate?.institutionName}?`}
          confirmText={isActive ? 'Deactivate' : 'Activate'}
          severity={isActive ? 'warning' : 'success'}
        />

        <ConfirmationDialog
          open={openApproveOnboardingDialog}
          onClose={() => {
            setOpenApproveOnboardingDialog(false);
            setSchoolToApproveOnboarding(null);
          }}
          onConfirm={handleConfirmApproveOnboarding}
          title="Approve Onboarding"
          message={`Are you sure you want to approve onboarding for "${schoolToApproveOnboarding?.tenant_name}"? This will mark the school setup as complete.`}
          confirmText="Approve Onboarding"
          severity="success"
        />

        <PlanDistributionModal
          open={openPlanModal}
          onClose={() => setOpenPlanModal(false)}
          planDistribution={planDistribution}
          totalOrganizations={analytics?.totalOrganizations ?? 0}
        />
        <TotalSchoolModal
          open={openTotalSchoolModal}
          onClose={() => setOpenTotalSchoolModal(false)}
          stats={analytics}
          refreshKey={analyticsRefreshKey}
        />
        <SubscriptionModal
          open={openSubscriptionModal}
          onClose={() => setOpenSubscriptionModal(false)}
        />

        {/* Portal — Snackbar doesn't portal itself (unlike Dialog), so it
            can get trapped under an open Dialog's stacking context
            regardless of z-index. Portal escapes it to document.body,
            same as Dialog. */}
        <Portal>
          <Snackbar
            open={snackbar.open}
            autoHideDuration={3500}
            onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
            anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
            sx={{ zIndex: (theme) => theme.zIndex.modal + 9999 }}
          >
            <Alert
              severity={snackbar.severity}
              onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
              sx={{ width: '100%', borderRadius: 2 }}
            >
              {snackbar.message}
            </Alert>
          </Snackbar>
        </Portal>

        <ManageSchoolGateway
          open={gatewayModalOpen}
          onClose={() => {
            setGatewayModalOpen(false);
            setGatewaySchool(null);
          }}
          school={gatewaySchool}
          onSave={handleSaveGateway}
        />

        <ReassignOrganizationDialog
          open={reassignModalOpen}
          onClose={() => {
            setReassignModalOpen(false);
            setSchoolToReassign(null);
          }}
          school={schoolToReassign}
          onSubmit={handleSelectReassignTarget}
        />

        <ConfirmationDialog
          open={reassignConfirmOpen}
          onClose={() => {
            setReassignConfirmOpen(false);
            setReassignTargetOrg(null);
            setSchoolToReassign(null);
          }}
          onConfirm={handleConfirmReassignOrganization}
          title="Confirm Reassignment"
          message={`Are you sure you want to move "${schoolToReassign?.tenant_name}" from its current agent/organization to "${reassignTargetOrg?.organization_name || reassignTargetOrg?.org_name}"? Everything attached to this school going forward will belong to the new organization.`}
          confirmText="Yes, Reassign"
          severity="warning"
        />
      </Box>
    </LocalizationProvider>
  );
};

export default SchoolsTab;
