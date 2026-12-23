import React, { useState, useEffect, useMemo, useContext } from 'react';
import { TenantAuthContext } from '@/context/TenantContext/auth';
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  Button,
  Grid,
  Chip,
  Divider,
  Avatar,
  Skeleton,
  Paper,
  Tooltip,
  Stack,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  InputAdornment,
  Collapse,
  Snackbar,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  useTheme,
  alpha,
} from '@mui/material';
import {
  IconUser,
  IconMail,
  IconPhone,
  IconBuilding,
  IconCalendar,
  IconShieldCheck,
  IconX,
  IconId,
  IconCopy,
  IconCheck,
  IconCake,
  IconMapPin,
  IconGenderGenderless,
  IconDotsVertical,
  IconEdit,
  IconCamera,
  IconLock,
  IconHistory,
  IconPrinter,
  IconEye,
  IconEyeOff,
  IconUpload,
  IconSearch,
  IconLockAccess,
  IconFolder,
  IconChevronDown,
  IconChevronUp,
  IconFilter,
  IconSettings,
} from '@tabler/icons-react';
import {
  groupPermissionsByModule,
  prettifyModuleName,
  getPermissionModule,
} from '@/utils/permissionGrouping';
import aclApi from '@/api/tenant/acl/aclApi';
import api from '@/api/landlord/landlord_api';
import tenantApi from '@/api/tenant/tenant_api';

const UserProfileDrawer = ({
  open,
  onClose,
  user,
  loading = false,
  onAction,
  isLandlord = false,
}) => {
  const theme = useTheme();
  const tenantAuth = useContext(TenantAuthContext);
  const updateUser = tenantAuth?.updateUser;
  const changePassword = tenantAuth?.changePassword;

  const [copiedField, setCopiedField] = useState(null);
  const [menuAnchorEl, setMenuAnchorEl] = useState(null);
  const [activeModal, setActiveModal] = useState(null);
  const [permissionSearchInput, setPermissionSearchInput] = useState('');
  const [permissionSearchQuery, setPermissionSearchQuery] = useState('');
  const [selectedModuleTab, setSelectedModuleTab] = useState('ALL');
  const [collapsedModules, setCollapsedModules] = useState({});
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });
  const [currentUser, setCurrentUser] = useState(user);
  const [profileData, setProfileData] = useState(null);
  const [fetchingProfile, setFetchingProfile] = useState(false);
  const [userActivities, setUserActivities] = useState([]);
  const [fetchingActivities, setFetchingActivities] = useState(false);
  const [activitySearchInput, setActivitySearchInput] = useState('');
  const [activitySearchQuery, setActivitySearchQuery] = useState('');
  const [activityPage, setActivityPage] = useState(0);
  const [activityRowsPerPage, setActivityRowsPerPage] = useState(10);
  const [activityTotal, setActivityTotal] = useState(0);
  const [selectedActivityDetail, setSelectedActivityDetail] = useState(null);

  const isLandlordView = useMemo(() => {
    if (isLandlord) return true;
    if (typeof window !== 'undefined' && window.location.pathname.includes('/landlord'))
      return true;
    if (user?.causer_type?.includes('Landlord') || user?.is_landlord) return true;
    return false;
  }, [isLandlord, user]);

  const handlePermissionSearchChange = (e) => {
    const val = e.target.value;
    setPermissionSearchInput(val);
    if (!val.trim()) {
      setPermissionSearchQuery('');
    }
  };

  const handleExecutePermissionSearch = () => {
    setPermissionSearchQuery(permissionSearchInput.trim());
  };

  const handlePermissionSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleExecutePermissionSearch();
    }
  };

  const handleActivitySearchChange = (e) => {
    const val = e.target.value;
    setActivitySearchInput(val);
    if (!val.trim()) {
      setActivitySearchQuery('');
      setActivityPage(0);
    }
  };

  const handleExecuteActivitySearch = () => {
    setActivitySearchQuery(activitySearchInput.trim());
    setActivityPage(0);
  };

  const handleActivitySearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleExecuteActivitySearch();
    }
  };

  const [editForm, setEditForm] = useState({
    fname: '',
    mname: '',
    lname: '',
    email: '',
    phone: '',
    dob: '',
    sex: 'Male',
    address: '',
  });

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);

  useEffect(() => {
    setCurrentUser(user);
    setProfileData(null);
    setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
    setShowPasswords({ current: false, new: false, confirm: false });
  }, [user]);

  useEffect(() => {
    if (activeModal === 'change_password') {
      setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
      setShowPasswords({ current: false, new: false, confirm: false });
      setPasswordError('');
    }
  }, [activeModal]);

  const targetUser = useMemo(() => {
    return { ...(currentUser || user || {}), ...(profileData || {}) };
  }, [currentUser, user, profileData]);

  const targetId = targetUser?.id || targetUser?.user_id;

  useEffect(() => {
    if (open && targetId && !profileData && !fetchingProfile) {
      setFetchingProfile(true);
      const fetchPromise = isLandlordView
        ? api.get(`/v1/landlord/users/${targetId}/profile`)
        : aclApi.getSchoolUserProfile(targetId);

      fetchPromise
        .then((res) => {
          if (res?.data) {
            setProfileData(res.data?.data || res.data);
          }
        })
        .catch((err) => {
          console.error('Failed to fetch user profile:', err);
        })
        .finally(() => {
          setFetchingProfile(false);
        });
    }
  }, [open, targetId, profileData, fetchingProfile, isLandlordView]);

  useEffect(() => {
    if (activeModal === 'view_activity' && targetId) {
      setFetchingActivities(true);
      if (isLandlordView) {
        api
          .get('/v1/landlord/activity-logs', {
            params: {
              causer_id: targetId,
              page: activityPage + 1,
              limit: activityRowsPerPage,
              search: activitySearchQuery,
            },
          })
          .then((res) => {
            const data = res?.data;
            const list = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
            setUserActivities(list);
            setActivityTotal(data?.total || list.length);
          })
          .catch((err) => {
            console.error('Failed to fetch landlord user activity logs:', err);
          })
          .finally(() => {
            setFetchingActivities(false);
          });
      } else {
        aclApi
          .getUserActivityLogs(targetId, {
            page: activityPage + 1,
            limit: activityRowsPerPage,
            search: activitySearchQuery,
          })
          .then((res) => {
            const list = Array.isArray(res?.data)
              ? res.data
              : Array.isArray(res?.data?.data)
                ? res.data.data
                : Array.isArray(res)
                  ? res
                  : [];
            setUserActivities(list);
            setActivityTotal(res?.total || res?.data?.total || list.length);
          })
          .catch((err) => {
            console.error('Failed to fetch user activity logs:', err);
          })
          .finally(() => {
            setFetchingActivities(false);
          });
      }
    }
  }, [
    activeModal,
    targetId,
    activityPage,
    activityRowsPerPage,
    activitySearchQuery,
    isLandlordView,
  ]);

  const handleChangeActivityPage = (event, newPage) => {
    setActivityPage(newPage);
  };

  const handleChangeActivityRowsPerPage = (event) => {
    setActivityRowsPerPage(parseInt(event.target.value, 10));
    setActivityPage(0);
  };

  const formatRoleName = (str) => {
    if (!str) return '';
    const clean = String(str).trim();
    if (!clean) return '';
    return clean
      .replace(/_/g, ' ')
      .replace(/-/g, ' ')
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  };

  const parsedRoles = useMemo(() => {
    if (!targetUser) return ['User'];
    const rolesSet = new Set();

    const addRole = (val) => {
      if (!val) return;
      if (typeof val === 'object' && val !== null) {
        const name = val.name || val.role_name || val.title || val.user_type_name;
        if (name) rolesSet.add(formatRoleName(name));
      } else if (typeof val === 'string' && val.trim()) {
        rolesSet.add(formatRoleName(val));
      }
    };

    const mainRoles = targetUser.roles || targetUser.assignedRoles;
    if (Array.isArray(mainRoles) && mainRoles.length > 0) {
      mainRoles.forEach(addRole);
    } else if (mainRoles && typeof mainRoles === 'object') {
      addRole(mainRoles);
    }

    if (rolesSet.size === 0) {
      if (Array.isArray(targetUser.role_names)) {
        targetUser.role_names.forEach(addRole);
      }
      if (Array.isArray(targetUser.roles_list)) {
        targetUser.roles_list.forEach(addRole);
      }
    }

    if (rolesSet.size === 0 && targetUser.properties) {
      const p = targetUser.properties;
      const pRoles =
        p.causer_roles || p.roles || p.role || p.user_roles || p.Roles || p['User Role'];
      if (Array.isArray(pRoles)) {
        pRoles.forEach(addRole);
      } else if (pRoles) {
        addRole(pRoles);
      }
    }

    if (rolesSet.size === 0 && targetUser.role) {
      if (Array.isArray(targetUser.role)) {
        targetUser.role.forEach(addRole);
      } else {
        addRole(targetUser.role);
      }
    }

    if (rolesSet.size === 0) {
      if (targetUser.user_type_name) {
        addRole(targetUser.user_type_name);
      } else if (targetUser.user_type) {
        addRole(targetUser.user_type);
      }
    }

    const list = Array.from(rolesSet).filter(Boolean);
    if (list.length > 0) return list;
    return ['User'];
  }, [targetUser]);

  const userPermissions = useMemo(() => {
    if (
      profileData?.all_permissions &&
      Array.isArray(profileData.all_permissions) &&
      profileData.all_permissions.length > 0
    ) {
      return profileData.all_permissions;
    }
    if (!targetUser)
      return [
        'dashboard.index',
        'profile.view',
        'activity_log.index',
        'notifications.read',
        'account_settings.update',
      ];
    if (
      targetUser.permissions &&
      Array.isArray(targetUser.permissions) &&
      targetUser.permissions.length > 0
    ) {
      return targetUser.permissions;
    }
    if (
      targetUser.all_permissions &&
      Array.isArray(targetUser.all_permissions) &&
      targetUser.all_permissions.length > 0
    ) {
      return targetUser.all_permissions;
    }
    return [
      'dashboard.index',
      'profile.view',
      'activity_log.index',
      'notifications.read',
      'account_settings.update',
      'tenant.setup.index',
      'tenant.users.manage',
      'reports.export',
    ];
  }, [profileData, targetUser]);

  const directPermissionsSet = useMemo(() => {
    const list =
      profileData?.direct_permissions ||
      targetUser?.direct_permissions ||
      targetUser?.user_permissions ||
      [];
    const set = new Set();
    if (Array.isArray(list)) {
      list.forEach((p) => {
        if (typeof p === 'string') set.add(p);
        else if (p && p.name) set.add(p.name);
      });
    }
    return set;
  }, [profileData, targetUser]);

  const formattedPermissionsList = useMemo(() => {
    return userPermissions.map((perm) => {
      const permName =
        typeof perm === 'object' && perm !== null
          ? perm.name || perm.title || String(perm)
          : String(perm);
      const isDirect = directPermissionsSet.has(permName);

      if (typeof perm === 'object' && perm !== null) {
        return {
          name: permName,
          description: perm.description || perm.label || permName,
          module: perm.module || perm.group_name || perm.module_name || getPermissionModule(perm),
          isDirect,
        };
      }
      return {
        name: permName,
        description: permName.replace(/[._-]/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
        module: getPermissionModule({ name: permName }),
        isDirect,
      };
    });
  }, [userPermissions, directPermissionsSet]);

  const filteredUserActivities = useMemo(() => {
    if (!activitySearchQuery.trim()) return userActivities;
    const q = activitySearchQuery.toLowerCase();
    return userActivities.filter(
      (act) =>
        (act.description && act.description.toLowerCase().includes(q)) ||
        (act.log_name && act.log_name.toLowerCase().includes(q)) ||
        (act.event && act.event.toLowerCase().includes(q)),
    );
  }, [userActivities, activitySearchQuery]);

  const allModuleGroups = useMemo(() => {
    return groupPermissionsByModule(formattedPermissionsList);
  }, [formattedPermissionsList]);

  const filteredPermissions = useMemo(() => {
    let list = formattedPermissionsList;
    if (selectedModuleTab !== 'ALL') {
      list = list.filter((p) => p.module === selectedModuleTab);
    }
    const term = permissionSearchQuery?.toLowerCase() || '';
    if (!term) return list;
    return list.filter(
      (permission) =>
        permission?.name?.toLowerCase()?.includes(term) ||
        permission?.description?.toLowerCase()?.includes(term) ||
        permission?.module?.toLowerCase()?.includes(term),
    );
  }, [formattedPermissionsList, selectedModuleTab, permissionSearchQuery]);

  const groupedPermissions = useMemo(() => {
    return groupPermissionsByModule(filteredPermissions);
  }, [filteredPermissions]);

  // const toggleModuleCollapse = (moduleKey) => {
  //   setCollapsedModules((prev) => ({ ...prev, [moduleKey]: !prev[moduleKey] }));
  // };

  const formatDOB = (val) => {
    if (!val || val === '—') return '—';
    try {
      const d = new Date(val);
      if (isNaN(d.getTime())) return String(val);
      return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch (e) {
      return String(val);
    }
  };

  const formatSex = (val) => {
    if (!val || val === '—') return '—';
    const s = String(val).trim();
    if (s.toLowerCase() === 'm' || s.toLowerCase() === 'male') return 'Male';
    if (s.toLowerCase() === 'f' || s.toLowerCase() === 'female') return 'Female';
    return s.charAt(0).toUpperCase() + s.slice(1);
  };

  const getOrdinalSuffix = (day) => {
    if (day > 3 && day < 21) return 'th';
    switch (day % 10) {
      case 1:
        return 'st';
      case 2:
        return 'nd';
      case 3:
        return 'rd';
      default:
        return 'th';
    }
  };

  const getRelativeTime = (date) => {
    const now = new Date();
    const diffMs = now - date;
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    const diffMonths = Math.floor(diffDays / 30);
    const diffYears = Math.floor(diffDays / 365);

    if (diffSecs < 60) return 'just now';
    if (diffMins < 60) return `${diffMins} ${diffMins === 1 ? 'min' : 'mins'} ago`;
    if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
    if (diffDays === 1) return 'yesterday';
    if (diffDays < 30) return `${diffDays} days ago`;
    if (diffMonths < 12) return `${diffMonths} ${diffMonths === 1 ? 'month' : 'months'} ago`;
    return `${diffYears} ${diffYears === 1 ? 'year' : 'years'} ago`;
  };

  const formatActivityDate = (dateStr, fallbackRelative) => {
    if (!dateStr) return fallbackRelative || '—';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return fallbackRelative || dateStr;

    const daysOfWeek = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ];
    const dayName = daysOfWeek[d.getDay()];
    const dayOfMonth = d.getDate();
    const ordinal = getOrdinalSuffix(dayOfMonth);
    const year = d.getFullYear();
    const relative = getRelativeTime(d);

    return `${dayName} ${dayOfMonth}${ordinal}, ${year} (${relative})`;
  };

  const getRawValue = (keys) => {
    if (!targetUser) return null;
    for (const key of keys) {
      let val = targetUser[key];
      if (val === undefined || val === null || val === '') {
        const matchingKey = Object.keys(targetUser).find(
          (k) => k.toLowerCase() === key.toLowerCase(),
        );
        if (matchingKey) val = targetUser[matchingKey];
      }
      if ((val === undefined || val === null || val === '') && targetUser.student) {
        val = targetUser.student[key];
        if (val === undefined || val === null || val === '') {
          const matchingKey = Object.keys(targetUser.student).find(
            (k) => k.toLowerCase() === key.toLowerCase(),
          );
          if (matchingKey) val = targetUser.student[matchingKey];
        }
      }
      if ((val === undefined || val === null || val === '') && targetUser.properties) {
        val = targetUser.properties[key];
        if (val === undefined || val === null || val === '') {
          const matchingKey = Object.keys(targetUser.properties).find(
            (k) => k.toLowerCase() === key.toLowerCase(),
          );
          if (matchingKey) val = targetUser.properties[matchingKey];
        }
      }
      if (val !== undefined && val !== null && val !== '') {
        return val;
      }
    }
    return null;
  };

  const email = getRawValue(['email', 'Email']) || '—';
  const phone = getRawValue(['phone', 'phone_number', 'mobile', 'Phone']) || '—';
  const username = getRawValue(['username', 'Username', 'user_id', 'User ID']) || '—';
  const rawDob = getRawValue([
    'dob',
    'date_of_birth',
    'birth_date',
    'DOB',
    'Date of Birth',
    'birthdate',
  ]);
  const dob = formatDOB(rawDob);
  const rawAddress = getRawValue([
    'address',
    'residential_address',
    'location',
    'Address',
    'home_address',
  ]);
  const address = rawAddress || '—';
  const rawSex = getRawValue(['sex', 'gender', 'Sex', 'Gender']);
  const sex = formatSex(rawSex);

  // Initialize edit form when edit modal opens
  useEffect(() => {
    if (activeModal === 'edit_profile' && targetUser) {
      setEditForm({
        fname: targetUser.fname || targetUser.name?.split(' ')[0] || '',
        mname: targetUser.mname || '',
        lname: targetUser.lname || targetUser.name?.split(' ')[1] || '',
        email: email !== '—' ? email : '',
        phone: phone !== '—' ? phone : '',
        dob: rawDob || '',
        sex: sex !== '—' ? sex : 'Male',
        address: address !== '—' ? address : '',
      });
    }
  }, [activeModal, targetUser, email, phone, rawDob, sex, address]);

  const handleOpenMenu = (e) => {
    e.stopPropagation();
    setMenuAnchorEl(e.currentTarget);
  };

  const handleCloseMenu = () => {
    setMenuAnchorEl(null);
  };

  const showToast = (message, severity = 'success') => {
    setToast({ open: true, message, severity });
  };

  const handleMenuItemClick = (actionType) => {
    handleCloseMenu();
    if (actionType === 'print_profile') {
      window.print();
    } else {
      setActiveModal(actionType);
    }
    if (onAction) {
      onAction(actionType, targetUser);
    }
  };

  const fullName = targetUser
    ? targetUser.full_name ||
      (targetUser.fname && targetUser.lname
        ? `${targetUser.fname} ${targetUser.mname ? targetUser.mname + ' ' : ''}${targetUser.lname}`.trim()
        : targetUser.name || 'System User')
    : 'User Profile';

  const organizationName =
    targetUser?.organization?.organization_name || targetUser?.organization?.name || '—';

  const status = String(targetUser?.status || 'active').toLowerCase();
  const createdDate = targetUser?.created_at
    ? new Date(targetUser.created_at).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';

  const getInitials = () => {
    if (!targetUser) return 'U';
    if (targetUser.fname && targetUser.lname) {
      return `${targetUser.fname.charAt(0)}${targetUser.lname.charAt(0)}`.toUpperCase();
    }
    if (fullName && fullName !== 'System User') {
      const parts = fullName.split(' ');
      if (parts.length >= 2) {
        return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
      }
      return fullName.charAt(0).toUpperCase();
    }
    return 'U';
  };

  const handleCopy = (text, fieldName) => {
    if (!text || text === '—') return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleEditFormChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const [submittingProfile, setSubmittingProfile] = useState(false);

  const handleSaveProfile = async () => {
    const newFullName =
      `${editForm.fname} ${editForm.mname ? editForm.mname + ' ' : ''}${editForm.lname}`.trim();
    const targetId = targetUser?.id || targetUser?.user_id;

    setSubmittingProfile(true);

    if (isLandlordView) {
      api
        .post('/v1/landlord/update_agent_profile', {
          ...(targetId ? { user_id: targetId } : {}),
          ...editForm,
        })
        .then((res) => {
          const updatedData = res.data?.data || res.data;
          if (updatedData) setProfileData((prev) => ({ ...(prev || {}), ...updatedData }));
          showToast('Profile details updated successfully!');
          setActiveModal(null);
        })
        .catch((err) => {
          console.error('Failed to save profile changes to database:', err);
          showToast('Failed to save profile changes on server', 'error');
        })
        .finally(() => {
          setSubmittingProfile(false);
        });
      return;
    }

    const payload = new FormData();
    if (targetId) payload.append('user_id', targetId);
    payload.append('fname', editForm.fname || '');
    if (editForm.mname) payload.append('mname', editForm.mname);
    payload.append('lname', editForm.lname || '');
    payload.append('email', editForm.email || '');
    payload.append('phone', editForm.phone || '');
    payload.append('address', editForm.address || '');
    if (editForm.dob) payload.append('dob', editForm.dob);
    if (editForm.sex) payload.append('sex', editForm.sex);

    try {
      let updatedUser = null;
      let msg = 'Profile details updated successfully!';

      if (updateUser) {
        const result = await updateUser(payload, true);
        if (result?.success) {
          updatedUser = result.user;
        } else {
          showToast(result?.error || 'Update failed', 'error');
          return;
        }
      } else {
        const res = await tenantApi.post('/update_user', payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        updatedUser = res.data?.data || res.data?.user;
        msg = res.data?.message || msg;
      }

      const updatedObj = {
        fname: editForm.fname,
        mname: editForm.mname,
        lname: editForm.lname,
        email: editForm.email,
        phone: editForm.phone,
        dob: editForm.dob,
        sex: editForm.sex,
        address: editForm.address,
        full_name: newFullName,
        ...(updatedUser || {}),
      };

      setProfileData((prev) => ({ ...(prev || {}), ...updatedObj }));
      setCurrentUser((prev) => ({ ...(prev || {}), ...updatedObj }));
      setActiveModal(null);
      showToast(msg);
    } catch (err) {
      console.error('Failed to save profile changes:', err);
      showToast(
        err.response?.data?.error ||
          err.response?.data?.message ||
          'Failed to save profile changes',
        'error',
      );
    } finally {
      setSubmittingProfile(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const [submittingPicture, setSubmittingPicture] = useState(false);

  const handleSavePicture = async () => {
    if (!imageFile && !imagePreview) return;

    const targetId = targetUser?.id || targetUser?.user_id;
    setSubmittingPicture(true);

    if (isLandlordView) {
      api
        .post('/v1/landlord/update_agent_profile', {
          ...(targetId ? { user_id: targetId } : {}),
          avatar: imagePreview,
        })
        .then((res) => {
          const updatedData = res.data?.data || res.data;
          if (updatedData) setProfileData((prev) => ({ ...(prev || {}), ...updatedData }));
          showToast('Profile picture updated successfully!');
          setActiveModal(null);
          setImageFile(null);
          setImagePreview(null);
        })
        .catch((err) => {
          console.error('Failed to update picture on server:', err);
          showToast('Failed to update picture on server', 'error');
        })
        .finally(() => {
          setSubmittingPicture(false);
        });
      return;
    }

    const payload = new FormData();
    if (targetId) payload.append('user_id', targetId);
    if (imageFile) {
      payload.append('avatar', imageFile);
    }

    try {
      let updatedUser = null;
      let msg = 'Profile picture updated successfully!';

      if (updateUser) {
        const result = await updateUser(payload, true);
        if (result?.success) {
          updatedUser = result.user;
        } else {
          showToast(result?.error || 'Failed to update profile picture', 'error');
          return;
        }
      } else {
        const res = await tenantApi.post('/update_user', payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        updatedUser = res.data?.data || res.data?.user;
        msg = res.data?.message || msg;
      }

      if (updatedUser) {
        setProfileData((prev) => ({ ...(prev || {}), ...updatedUser }));
        setCurrentUser((prev) => ({ ...(prev || {}), ...updatedUser }));
      }
      showToast(msg);
      setActiveModal(null);
      setImageFile(null);
      setImagePreview(null);
    } catch (err) {
      console.error('Failed to update profile picture:', err);
      showToast(err.response?.data?.error || 'Failed to update profile picture', 'error');
    } finally {
      setSubmittingPicture(false);
    }
  };

  const [passwordError, setPasswordError] = useState('');
  const [submittingPassword, setSubmittingPassword] = useState(false);

  const handleSavePassword = () => {
    setPasswordError('');
    if (!passwordForm.current_password) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (!passwordForm.new_password) {
      setPasswordError('Please enter a new password.');
      return;
    }
    if (passwordForm.new_password.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordError('New passwords do not match.');
      return;
    }

    const targetId = targetUser?.id || targetUser?.user_id;
    setSubmittingPassword(true);

    const updatePromise = isLandlordView
      ? api.put('/v1/landlord/change_password', {
          ...(targetId ? { user_id: targetId } : {}),
          current_password: passwordForm.current_password,
          password: passwordForm.new_password,
          password_confirmation: passwordForm.confirm_password,
        })
      : tenantApi.put('/change_password', {
          ...(targetId ? { user_id: targetId } : {}),
          current_password: passwordForm.current_password,
          password: passwordForm.new_password,
          password_confirmation: passwordForm.confirm_password,
        });

    updatePromise
      .then((res) => {
        setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
        setPasswordError('');
        setActiveModal(null);
        showToast(res?.data?.message || 'Password changed successfully!');
      })
      .catch((err) => {
        console.error('Failed to change password:', err);
        const msg =
          err.response?.data?.message ||
          err.response?.data?.error ||
          'Failed to update password. Please try again.';
        setPasswordError(msg);
        showToast(msg, 'error');
      })
      .finally(() => {
        setSubmittingPassword(false);
      });
  };

  const renderBasicRow = (icon, label, value, copyableKey = null) => (
    <Box
      display="flex"
      alignItems="center"
      justifyContent="space-between"
      py={1.25}
      px={1}
      sx={{
        transition: 'all 0.2s ease',
        borderRadius: 1.5,
        '&:hover': {
          bgcolor:
            theme.palette.mode === 'dark' ? alpha(theme.palette.background.paper, 0.5) : 'grey.50',
        },
      }}
    >
      <Box display="flex" alignItems="center" gap={1.75} flex={1} minWidth={0}>
        <Box
          sx={{
            color: 'primary.main',
            bgcolor: alpha(theme.palette.primary.main, 0.1),
            p: 1,
            borderRadius: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
        <Box minWidth={0} flex={1}>
          <Typography
            variant="caption"
            color="text.secondary"
            fontWeight={600}
            display="block"
            sx={{ textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.675rem' }}
          >
            {label}
          </Typography>
          <Typography
            variant="body2"
            fontWeight={600}
            color="text.primary"
            noWrap
            sx={{ fontSize: '0.875rem' }}
          >
            {value || '—'}
          </Typography>
        </Box>
      </Box>

      {copyableKey && value && value !== '—' && (
        <Tooltip title={copiedField === copyableKey ? 'Copied!' : 'Copy'} placement="top">
          <IconButton
            size="small"
            onClick={() => handleCopy(value, copyableKey)}
            sx={{
              color: copiedField === copyableKey ? 'success.main' : 'text.secondary',
              bgcolor: alpha(theme.palette.divider, 0.3),
              '&:hover': {
                bgcolor: alpha(theme.palette.primary.main, 0.15),
                color: 'primary.main',
              },
              ml: 1,
            }}
          >
            {copiedField === copyableKey ? <IconCheck size={16} /> : <IconCopy size={16} />}
          </IconButton>
        </Tooltip>
      )}
    </Box>
  );

  const getRoleSx = (roleName) => {
    if (!roleName) return {};
    const normalized = String(roleName)
      .toLowerCase()
      .trim()
      .replace(/[\s-]+/g, '_');

    const roleStyles = {
      user: {
        backgroundColor: theme.palette.success?.light || alpha(theme.palette.success.main, 0.15),
        color: theme.palette.success?.main || 'success.main',
        borderColor: alpha(theme.palette.success.main, 0.3),
      },
      admin: {
        backgroundColor: theme.palette.error?.light || alpha(theme.palette.error.main, 0.15),
        color: theme.palette.error?.main || 'error.main',
        borderColor: alpha(theme.palette.error.main, 0.3),
      },
      tenant_admin: {
        backgroundColor: theme.palette.error?.light || alpha(theme.palette.error.main, 0.15),
        color: theme.palette.error?.main || 'error.main',
        borderColor: alpha(theme.palette.error.main, 0.3),
      },
      super_admin: {
        backgroundColor: theme.palette.primary?.light || alpha(theme.palette.primary.main, 0.15),
        color: theme.palette.primary?.main || 'primary.main',
        borderColor: alpha(theme.palette.primary.main, 0.3),
      },
      teacher: {
        backgroundColor: theme.palette.warning?.light || alpha(theme.palette.warning.main, 0.15),
        color: theme.palette.warning?.main || 'warning.main',
        borderColor: alpha(theme.palette.warning.main, 0.3),
      },
      staff: {
        backgroundColor: theme.palette.info?.light || alpha(theme.palette.info.main, 0.15),
        color: theme.palette.info?.main || 'info.main',
        borderColor: alpha(theme.palette.info.main, 0.3),
      },
      subject_teacher: {
        backgroundColor:
          theme.palette.secondary?.light || alpha(theme.palette.secondary.main, 0.15),
        color: theme.palette.secondary?.main || 'secondary.main',
        borderColor: alpha(theme.palette.secondary.main, 0.3),
      },
      student: {
        backgroundColor: alpha(theme.palette.purple?.A50 || theme.palette.primary.main, 0.15),
        color: theme.palette.purple?.A100 || theme.palette.primary.dark,
        borderColor: alpha(theme.palette.primary.main, 0.3),
      },
      learner: {
        backgroundColor: alpha(theme.palette.purple?.A50 || theme.palette.primary.main, 0.15),
        color: theme.palette.purple?.A100 || theme.palette.primary.dark,
        borderColor: alpha(theme.palette.primary.main, 0.3),
      },
      bursar: {
        backgroundColor: alpha(theme.palette.primary.main, 0.12),
        color: theme.palette.primary.dark,
        borderColor: alpha(theme.palette.primary.main, 0.3),
      },
      parent: {
        backgroundColor: alpha(theme.palette.secondary.main, 0.15),
        color: theme.palette.secondary.main,
        borderColor: alpha(theme.palette.secondary.main, 0.3),
      },
    };

    return (
      roleStyles[normalized] || {
        backgroundColor: alpha(theme.palette.primary.main, 0.12),
        color: theme.palette.primary.main,
        borderColor: alpha(theme.palette.primary.main, 0.25),
      }
    );
  };

  const renderRolesRow = (icon, label, roles) => (
    <Box
      display="flex"
      alignItems="center"
      justifyContent="space-between"
      py={1.25}
      px={1}
      sx={{
        transition: 'all 0.2s ease',
        borderRadius: 1.5,
        '&:hover': {
          bgcolor:
            theme.palette.mode === 'dark' ? alpha(theme.palette.background.paper, 0.5) : 'grey.50',
        },
      }}
    >
      <Box display="flex" alignItems="center" gap={1.75} flex={1} minWidth={0}>
        <Box
          sx={{
            color: 'primary.main',
            bgcolor: alpha(theme.palette.primary.main, 0.1),
            p: 1,
            borderRadius: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
        <Box minWidth={0} flex={1}>
          <Typography
            variant="caption"
            color="text.secondary"
            fontWeight={600}
            display="block"
            sx={{ textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.675rem' }}
          >
            {label}
          </Typography>
          <Box display="flex" flexWrap="wrap" gap={0.5} mt={0.5}>
            {roles.map((roleName, i) => (
              <Chip
                key={i}
                size="small"
                label={roleName}
                sx={{
                  fontWeight: 700,
                  fontSize: '0.725rem',
                  height: 22,
                  borderRadius: '8px',
                  border: '1px solid',
                  ...getRoleSx(roleName),
                }}
              />
            ))}
          </Box>
        </Box>
      </Box>
    </Box>
  );

  return (
    <>
      <Drawer
        anchor="right"
        open={Boolean(open && targetUser)}
        onClose={onClose}
        PaperProps={{
          sx: {
            width: { xs: '100%', sm: 420, md: 460 },
            boxSizing: 'border-box',
            bgcolor: 'background.default',
          },
        }}
      >
        {loading ? (
          <Box sx={{ py: 4, px: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Skeleton variant="circular" width={60} height={60} />
              <Box sx={{ flex: 1 }}>
                <Skeleton variant="text" width="60%" height={24} />
                <Skeleton variant="text" width="40%" height={16} />
              </Box>
            </Box>
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} variant="text" height={40} sx={{ mb: 1 }} />
            ))}
          </Box>
        ) : (
          <Box display="flex" flexDirection="column" height="100%">
            {/* Hero Banner Header */}
            <Box
              sx={{
                position: 'relative',
                background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
                pt: 3,
                pb: 6,
                px: 3,
                color: '#fff',
                overflow: 'hidden',
              }}
            >
              {/* Decorative background glow elements */}
              <Box
                sx={{
                  position: 'absolute',
                  top: -40,
                  right: -40,
                  width: 140,
                  height: 140,
                  borderRadius: '50%',
                  background: 'rgba(255, 255, 255, 0.12)',
                  filter: 'blur(20px)',
                }}
              />
              <Box
                sx={{
                  position: 'absolute',
                  bottom: -30,
                  left: -30,
                  width: 120,
                  height: 120,
                  borderRadius: '50%',
                  background: 'rgba(255, 255, 255, 0.08)',
                  filter: 'blur(15px)',
                }}
              />

              <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                <Box display="flex" alignItems="center" gap={1}>
                  <IconUser size={20} style={{ opacity: 0.9 }} />
                  <Typography
                    variant="subtitle2"
                    fontWeight={700}
                    sx={{
                      textTransform: 'uppercase',
                      letterSpacing: 1,
                      fontSize: '0.75rem',
                      opacity: 0.9,
                    }}
                  >
                    User Profile Card
                  </Typography>
                </Box>
                <IconButton
                  onClick={onClose}
                  size="small"
                  sx={{
                    color: '#fff',
                    bgcolor: 'rgba(255, 255, 255, 0.15)',
                    backdropFilter: 'blur(8px)',
                    '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.28)' },
                  }}
                >
                  <IconX size={18} />
                </IconButton>
              </Box>
            </Box>

            {/* Profile Card (Overlapping Hero Banner) */}
            <Box px={3} sx={{ mt: -4, mb: 2, position: 'relative', zIndex: 1 }}>
              <Paper
                elevation={3}
                sx={{
                  p: 2.5,
                  borderRadius: 3,
                  bgcolor: 'background.paper',
                  border: `1px solid ${theme.palette.divider}`,
                }}
              >
                <Box display="flex" alignItems="center" gap={2.5}>
                  <Box position="relative">
                    <Avatar
                      src={targetUser?.avatar}
                      sx={{
                        width: 72,
                        height: 72,
                        bgcolor: 'primary.main',
                        fontSize: 26,
                        fontWeight: 700,
                        boxShadow: '0 8px 20px rgba(0,0,0,0.15)',
                        border: `3px solid ${theme.palette.background.paper}`,
                      }}
                    >
                      {getInitials()}
                    </Avatar>
                    <Tooltip title="Change Profile Picture">
                      <IconButton
                        size="small"
                        onClick={() => handleMenuItemClick('change_picture')}
                        sx={{
                          position: 'absolute',
                          bottom: -2,
                          right: -2,
                          width: 28,
                          height: 28,
                          minWidth: 28,
                          minHeight: 28,
                          borderRadius: '50%',
                          p: 0,
                          bgcolor: 'primary.main',
                          color: '#fff',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                          border: `2px solid ${theme.palette.background.paper}`,
                          '&:hover': { bgcolor: 'primary.main' },
                        }}
                      >
                        <IconCamera size={14} />
                      </IconButton>
                    </Tooltip>
                  </Box>
                  <Box flex={1} minWidth={0}>
                    <Typography
                      variant="h6"
                      fontWeight={700}
                      noWrap
                      sx={{ fontSize: '1.15rem', color: 'text.primary' }}
                    >
                      {fullName}
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      noWrap
                      sx={{ mb: 1, fontSize: '0.825rem' }}
                    >
                      {email}
                    </Typography>
                    <Box display="flex" flexWrap="wrap" gap={0.75} alignItems="center">
                      {parsedRoles.map((r, idx) => (
                        <Chip
                          key={idx}
                          size="small"
                          label={r}
                          sx={{
                            fontWeight: 700,
                            fontSize: '0.7rem',
                            height: 22,
                            borderRadius: '8px',
                            border: '1px solid',
                            ...getRoleSx(r),
                          }}
                        />
                      ))}
                      <Chip
                        size="small"
                        label={status.toUpperCase()}
                        sx={{
                          fontWeight: 700,
                          fontSize: '0.675rem',
                          height: 22,
                          bgcolor:
                            status === 'active' || status === '1'
                              ? alpha(theme.palette.success.main, 0.12)
                              : alpha(theme.palette.grey[500], 0.12),
                          color:
                            status === 'active' || status === '1'
                              ? 'success.main'
                              : 'text.secondary',
                        }}
                      />
                    </Box>
                  </Box>
                </Box>
              </Paper>
            </Box>

            <Box px={3} py={1} flex={1} sx={{ overflowY: 'auto' }}>
              <Paper
                elevation={0}
                sx={{
                  borderRadius: 3,
                  border: `1px solid ${theme.palette.divider}`,
                  overflow: 'hidden',
                  mb: 3,
                }}
              >
                <Box
                  display="flex"
                  alignItems="center"
                  justifyContent="space-between"
                  px={2.5}
                  py={1.5}
                  sx={{
                    bgcolor:
                      theme.palette.mode === 'dark'
                        ? alpha(theme.palette.background.paper, 0.6)
                        : 'grey.50',
                    borderBottom: `1px solid ${theme.palette.divider}`,
                  }}
                >
                  <Typography
                    variant="subtitle2"
                    fontWeight={700}
                    color="text.primary"
                    sx={{ textTransform: 'uppercase', letterSpacing: 0.8, fontSize: '0.75rem' }}
                  >
                    Basic Information
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    color="primary"
                    startIcon={<IconSettings size={16} />}
                    endIcon={<IconChevronDown size={14} />}
                    onClick={handleOpenMenu}
                    sx={{
                      borderRadius: '8px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      textTransform: 'none',
                      px: 1.5,
                      py: 0.4,
                    }}
                  >
                    Manage Account
                  </Button>
                </Box>

                <Box p={2}>
                  <Stack spacing={1} divider={<Divider flexItem sx={{ borderStyle: 'dashed' }} />}>
                    {renderBasicRow(<IconMail size={18} />, 'Email Address', email, 'email')}
                    {renderBasicRow(<IconPhone size={18} />, 'Phone Number', phone, 'phone')}
                    {!isLandlordView &&
                      renderBasicRow(<IconCake size={18} />, 'Date of Birth (DOB)', dob)}
                    {renderBasicRow(<IconMapPin size={18} />, 'Address', address)}
                    {!isLandlordView &&
                      renderBasicRow(<IconGenderGenderless size={18} />, 'Gender', sex)}
                  </Stack>
                </Box>
              </Paper>

              <Menu
                anchorEl={menuAnchorEl}
                open={Boolean(menuAnchorEl)}
                onClose={handleCloseMenu}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                PaperProps={{
                  elevation: 4,
                  sx: {
                    borderRadius: 2,
                    minWidth: 220,
                    mt: 0.5,
                    border: `1px solid ${theme.palette.divider}`,
                  },
                }}
              >
                <MenuItem
                  onClick={() => handleMenuItemClick('edit_profile')}
                  sx={{
                    borderRadius: 1,
                    mx: 0.5,
                    my: 0.25,
                    transition: 'all 0.15s ease-in-out',
                    '&:hover': {
                      bgcolor: alpha(theme.palette.primary.main, 0.08),
                      color: 'primary.main',
                      '& .MuiListItemIcon-root': {
                        color: 'primary.main',
                      },
                    },
                  }}
                >
                  <ListItemIcon sx={{ color: 'text.secondary', minWidth: 32 }}>
                    <IconEdit size={18} />
                  </ListItemIcon>
                  <ListItemText
                    primary="Edit Profile Details"
                    primaryTypographyProps={{ variant: 'body2', fontWeight: 600 }}
                  />
                </MenuItem>

                <MenuItem
                  onClick={() => handleMenuItemClick('change_picture')}
                  sx={{
                    borderRadius: 1,
                    mx: 0.5,
                    my: 0.25,
                    transition: 'all 0.15s ease-in-out',
                    '&:hover': {
                      bgcolor: alpha(theme.palette.primary.main, 0.08),
                      color: 'primary.main',
                      '& .MuiListItemIcon-root': {
                        color: 'primary.main',
                      },
                    },
                  }}
                >
                  <ListItemIcon sx={{ color: 'text.secondary', minWidth: 32 }}>
                    <IconCamera size={18} />
                  </ListItemIcon>
                  <ListItemText
                    primary="Change Profile Picture"
                    primaryTypographyProps={{ variant: 'body2', fontWeight: 600 }}
                  />
                </MenuItem>

                <MenuItem
                  onClick={() => handleMenuItemClick('change_password')}
                  sx={{
                    borderRadius: 1,
                    mx: 0.5,
                    my: 0.25,
                    transition: 'all 0.15s ease-in-out',
                    '&:hover': {
                      bgcolor: alpha(theme.palette.primary.main, 0.08),
                      color: 'primary.main',
                      '& .MuiListItemIcon-root': {
                        color: 'primary.main',
                      },
                    },
                  }}
                >
                  <ListItemIcon sx={{ color: 'text.secondary', minWidth: 32 }}>
                    <IconLock size={18} />
                  </ListItemIcon>
                  <ListItemText
                    primary="Change Password"
                    primaryTypographyProps={{ variant: 'body2', fontWeight: 600 }}
                  />
                </MenuItem>

                <MenuItem
                  onClick={() => handleMenuItemClick('view_activity')}
                  sx={{
                    borderRadius: 1,
                    mx: 0.5,
                    my: 0.25,
                    transition: 'all 0.15s ease-in-out',
                    '&:hover': {
                      bgcolor: alpha(theme.palette.primary.main, 0.08),
                      color: 'primary.main',
                      '& .MuiListItemIcon-root': {
                        color: 'primary.main',
                      },
                    },
                  }}
                >
                  <ListItemIcon sx={{ color: 'text.secondary', minWidth: 32 }}>
                    <IconHistory size={18} />
                  </ListItemIcon>
                  <ListItemText
                    primary="View Activity Log"
                    primaryTypographyProps={{ variant: 'body2', fontWeight: 600 }}
                  />
                </MenuItem>

                <MenuItem
                  sx={{
                    borderRadius: 1,
                    mx: 0.5,
                    my: 0.25,
                    transition: 'all 0.15s ease-in-out',
                    '&:hover': {
                      bgcolor: alpha(theme.palette.primary.main, 0.08),
                      color: 'primary.main',
                      '& .MuiListItemIcon-root': {
                        color: 'primary.main',
                      },
                    },
                  }}
                >
                  <ListItemIcon sx={{ color: 'text.secondary', minWidth: 32 }}>
                    <IconPrinter size={18} />
                  </ListItemIcon>
                  <ListItemText
                    primary="Print Profile"
                    primaryTypographyProps={{ variant: 'body2', fontWeight: 600 }}
                  />
                </MenuItem>
                {/* <MenuItem onClick={() => handleMenuItemClick('print_profile')}>
                  <ListItemIcon><IconPrinter size={18} /></ListItemIcon>
                  <ListItemText primary="Print Profile" primaryTypographyProps={{ variant: 'body2', fontWeight: 600 }} />
                </MenuItem> */}
              </Menu>

              <Paper
                elevation={0}
                sx={{
                  borderRadius: 3,
                  border: `1px solid ${theme.palette.divider}`,
                  overflow: 'hidden',
                  mb: 3,
                }}
              >
                <Box
                  display="flex"
                  alignItems="center"
                  justifyContent="space-between"
                  px={2.5}
                  py={1.5}
                  sx={{
                    bgcolor:
                      theme.palette.mode === 'dark'
                        ? alpha(theme.palette.background.paper, 0.6)
                        : 'grey.50',
                    borderBottom: `1px solid ${theme.palette.divider}`,
                  }}
                >
                  <Typography
                    variant="subtitle2"
                    fontWeight={700}
                    color="text.primary"
                    sx={{ textTransform: 'uppercase', letterSpacing: 0.8, fontSize: '0.75rem' }}
                  >
                    Account & Role Specs
                  </Typography>
                  <Button
                    size="small"
                    variant="outlined"
                    color="primary"
                    startIcon={<IconShieldCheck size={16} />}
                    onClick={() => setActiveModal('view_permissions')}
                    sx={{
                      textTransform: 'none',
                      borderRadius: 1.5,
                      fontWeight: 600,
                      fontSize: '0.725rem',
                      py: 0.25,
                      px: 1.25,
                    }}
                  >
                    View Permissions
                  </Button>
                </Box>

                <Box p={2}>
                  <Stack spacing={1} divider={<Divider flexItem sx={{ borderStyle: 'dashed' }} />}>
                    {renderRolesRow(<IconShieldCheck size={18} />, 'User Role', parsedRoles)}
                    {username !== '—' &&
                      renderBasicRow(<IconId size={18} />, 'User ID', username, 'username')}
                    {organizationName !== '—' &&
                      renderBasicRow(<IconBuilding size={18} />, 'Organization', organizationName)}
                    {renderBasicRow(<IconCalendar size={18} />, 'Date Joined', createdDate)}
                  </Stack>
                </Box>
              </Paper>
            </Box>
          </Box>
        )}
      </Drawer>

      {/*  Edit Profile Details Modal */}
      <Dialog
        open={activeModal === 'edit_profile'}
        onClose={() => setActiveModal(null)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6" fontWeight={700}>
            Edit Profile Details
          </Typography>
          <IconButton
            onClick={() => setActiveModal(null)}
            size="small"
            disabled={submittingProfile}
          >
            <IconX size={20} />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 2.5 }}>
          <Grid container spacing={2}>
            <Grid item size={{ xs: 6, md: 6, sm: 12 }}>
              <TextField
                fullWidth
                size="small"
                label="First Name"
                name="fname"
                value={editForm.fname}
                onChange={handleEditFormChange}
                disabled={submittingProfile}
              />
            </Grid>
            <Grid item size={{ xs: 6, md: 6, sm: 12 }}>
              <TextField
                fullWidth
                size="small"
                label="Middle Name"
                name="mname"
                value={editForm.mname}
                onChange={handleEditFormChange}
                disabled={submittingProfile}
              />
            </Grid>
            <Grid item size={{ xs: 6, md: 6, sm: 12 }}>
              <TextField
                fullWidth
                size="small"
                label="Last Name"
                name="lname"
                value={editForm.lname}
                onChange={handleEditFormChange}
                disabled={submittingProfile}
              />
            </Grid>
            <Grid item size={{ xs: 6, md: 6, sm: 12 }}>
              <TextField
                fullWidth
                size="small"
                label="Email Address"
                type="email"
                name="email"
                value={editForm.email}
                onChange={handleEditFormChange}
                disabled={submittingProfile}
              />
            </Grid>
            <Grid item size={{ xs: 6, md: 6, sm: 12 }}>
              <TextField
                fullWidth
                size="small"
                label="Phone Number"
                name="phone"
                value={editForm.phone}
                onChange={handleEditFormChange}
                disabled={submittingProfile}
              />
            </Grid>
            {!isLandlordView && (
              <Grid item size={{ xs: 6, md: 6, sm: 12 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Date of Birth"
                  type="date"
                  name="dob"
                  value={editForm.dob}
                  InputLabelProps={{ shrink: true }}
                  onChange={handleEditFormChange}
                  disabled={submittingProfile}
                />
              </Grid>
            )}
            {!isLandlordView && (
              <Grid item size={{ xs: 12, md: 12, sm: 12 }}>
                <TextField
                  fullWidth
                  size="small"
                  select
                  label="Gender"
                  name="sex"
                  value={editForm.sex}
                  onChange={handleEditFormChange}
                  disabled={submittingProfile}
                >
                  <MenuItem value="Male">Male</MenuItem>
                  <MenuItem value="Female">Female</MenuItem>
                </TextField>
              </Grid>
            )}
            <Grid item size={{ xs: 12, md: 12, sm: 12 }}>
              <TextField
                fullWidth
                multiline
                rows={2}
                size="small"
                label="Address"
                name="address"
                value={editForm.address}
                onChange={handleEditFormChange}
                disabled={submittingProfile}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setActiveModal(null)}
            variant="outlined"
            size="small"
            disabled={submittingProfile}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSaveProfile}
            variant="contained"
            size="small"
            color="primary"
            disabled={submittingProfile}
            startIcon={
              submittingProfile ? <Skeleton variant="text" width={16} height={16} /> : null
            }
          >
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Change Profile Picture Modal */}
      <Dialog
        open={activeModal === 'change_picture'}
        onClose={() => setActiveModal(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6" fontWeight={700}>
            Change Profile Picture
          </Typography>
          <IconButton
            onClick={() => setActiveModal(null)}
            size="small"
            disabled={submittingPicture}
          >
            <IconX size={20} />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 3, textAlign: 'center' }}>
          <Avatar
            src={imagePreview || targetUser?.avatar || ''}
            sx={{
              width: 100,
              height: 100,
              mx: 'auto',
              mb: 2.5,
              border: `3px solid ${theme.palette.primary.main}`,
              boxShadow: 3,
            }}
          >
            {getInitials()}
          </Avatar>
          <Button
            variant="outlined"
            size="small"
            component="label"
            disabled={submittingPicture}
            startIcon={<IconUpload size={18} />}
          >
            Select Image
            <input
              type="file"
              hidden
              accept="image/*"
              onChange={handleImageChange}
              disabled={submittingPicture}
            />
          </Button>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setActiveModal(null)}
            variant="outlined"
            size="small"
            disabled={submittingPicture}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSavePicture}
            variant="contained"
            size="small"
            color="primary"
            disabled={!imagePreview || submittingPicture}
            startIcon={
              submittingPicture ? <Skeleton variant="text" width={16} height={16} /> : null
            }
          >
            Update Picture
          </Button>
        </DialogActions>
      </Dialog>

      {/* Change Password Modal */}
      <Dialog
        open={activeModal === 'change_password'}
        onClose={() => setActiveModal(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6" fontWeight={700}>
            Change Password
          </Typography>
          <IconButton
            onClick={() => setActiveModal(null)}
            size="small"
            disabled={submittingPassword}
          >
            <IconX size={20} />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 2.5 }}>
          {passwordError && (
            <Alert severity="error" sx={{ mb: 2, fontSize: '0.8rem' }}>
              {passwordError}
            </Alert>
          )}
          <Stack spacing={2}>
            <TextField
              fullWidth
              size="small"
              label="Current Password"
              type={showPasswords.current ? 'text' : 'password'}
              value={passwordForm.current_password}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, current_password: e.target.value })
              }
              inputProps={{ autoComplete: 'current-password' }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() =>
                        setShowPasswords({ ...showPasswords, current: !showPasswords.current })
                      }
                    >
                      {showPasswords.current ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              fullWidth
              size="small"
              label="New Password"
              type={showPasswords.new ? 'text' : 'password'}
              value={passwordForm.new_password}
              onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
              inputProps={{ autoComplete: 'new-password' }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() =>
                        setShowPasswords({ ...showPasswords, new: !showPasswords.new })
                      }
                    >
                      {showPasswords.new ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <TextField
              fullWidth
              size="small"
              label="Confirm New Password"
              type={showPasswords.confirm ? 'text' : 'password'}
              value={passwordForm.confirm_password}
              onChange={(e) =>
                setPasswordForm({ ...passwordForm, confirm_password: e.target.value })
              }
              inputProps={{ autoComplete: 'new-password' }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() =>
                        setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })
                      }
                    >
                      {showPasswords.confirm ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setActiveModal(null)}
            variant="outlined"
            size="small"
            disabled={submittingPassword}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSavePassword}
            variant="contained"
            size="small"
            color="primary"
            disabled={submittingPassword}
            startIcon={
              submittingPassword ? <Skeleton variant="text" width={16} height={16} /> : null
            }
          >
            Update Password
          </Button>
        </DialogActions>
      </Dialog>

      {/* View Activity Log Modal */}
      <Dialog
        open={activeModal === 'view_activity'}
        onClose={() => setActiveModal(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle display="flex" justifyContent="space-between" alignItems="center">
          <Box display="flex" alignItems="center" gap={1.5}>
            <Box
              sx={{
                bgcolor: alpha(theme.palette.primary.main, 0.1),
                color: 'primary.main',
                p: 1,
                borderRadius: 2,
                display: 'flex',
              }}
            >
              <IconHistory size={22} />
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={700}>
                User Activity Log
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Audit trail of system activities performed by{' '}
                <Typography
                  component="span"
                  variant="caption"
                  color="primary.main"
                  fontWeight={700}
                >
                  {fullName}
                </Typography>
              </Typography>
            </Box>
          </Box>
          <IconButton onClick={() => setActiveModal(null)} size="small">
            <IconX size={20} />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ p: 3 }}>
          {/* Search bar */}
          <Box mb={2} display="flex" gap={1} alignItems="center">
            <TextField
              size="small"
              fullWidth
              placeholder="Search user activities..."
              value={activitySearchInput}
              onChange={handleActivitySearchChange}
              onKeyDown={handleActivitySearchKeyDown}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <IconSearch size={18} color={theme.palette.text.secondary} />
                  </InputAdornment>
                ),
              }}
            />
            <Button
              variant="contained"
              color="primary"
              size="small"
              onClick={handleExecuteActivitySearch}
              startIcon={<IconSearch size={16} />}
              sx={{
                height: 38,
                px: 2.5,
                fontWeight: 600,
                flexShrink: 0,
                borderRadius: '8px',
                textTransform: 'none',
              }}
            >
              Search
            </Button>
          </Box>

          {fetchingActivities ? (
            <Box sx={{ py: 2 }}>
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} variant="text" height={50} sx={{ mb: 1, borderRadius: 1 }} />
              ))}
            </Box>
          ) : filteredUserActivities.length === 0 ? (
            <Paper
              elevation={0}
              sx={{
                p: 4,
                textAlign: 'center',
                bgcolor: alpha(theme.palette.background.paper, 0.5),
                border: `1px dashed ${theme.palette.divider}`,
                borderRadius: 2,
              }}
            >
              <IconHistory size={40} color={theme.palette.text.disabled} />
              <Typography variant="subtitle1" fontWeight={600} mt={1} color="text.secondary">
                {activitySearchQuery
                  ? `No Activity Records Found for "${activitySearchQuery}"`
                  : 'No Activity Records Found'}
              </Typography>
              <Typography variant="body2" color="text.disabled">
                {activitySearchQuery
                  ? 'Try searching for a different keyword or module name.'
                  : 'There are no recorded system actions for this user yet.'}
              </Typography>
            </Paper>
          ) : (
            <Paper
              elevation={0}
              sx={{
                border: `1px solid ${theme.palette.divider}`,
                borderRadius: 2,
                overflow: 'hidden',
              }}
            >
              <TableContainer sx={{ maxHeight: 380 }}>
                <Table stickyHeader size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell
                        sx={{
                          fontWeight: 700,
                          width: 60,
                          bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.100',
                        }}
                      >
                        S/N
                      </TableCell>
                      <TableCell
                        sx={{
                          fontWeight: 700,
                          width: 140,
                          bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.100',
                        }}
                      >
                        Activity
                      </TableCell>
                      <TableCell
                        sx={{
                          fontWeight: 700,
                          bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.100',
                        }}
                      >
                        Description
                      </TableCell>
                      <TableCell
                        sx={{
                          fontWeight: 700,
                          bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.100',
                        }}
                      >
                        Date Performed
                      </TableCell>
                      <TableCell
                        align="center"
                        sx={{
                          fontWeight: 700,
                          bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.100',
                        }}
                      >
                        Action
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredUserActivities.map((item, idx) => (
                      <TableRow
                        key={item.id || idx}
                        hover
                        sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
                      >
                        <TableCell
                          sx={{ fontWeight: 600, color: 'text.secondary', fontSize: '0.8rem' }}
                        >
                          {activityPage * activityRowsPerPage + idx + 1}
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={item.log_name ? item.log_name.toUpperCase() : 'SYSTEM'}
                            color="primary"
                            sx={{
                              height: 22,
                              fontSize: '0.65rem',
                              fontWeight: 700,
                              borderRadius: '6px',
                              bgcolor: alpha(theme.palette.primary.main, 0.1),
                              color: 'primary.main',
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600} color="text.primary">
                            {item.description?.startsWith(' performed action as')
                              ? `${fullName}${item.description}`
                              : item.description || 'System Activity Executed'}
                          </Typography>
                        </TableCell>
                        <TableCell
                          sx={{
                            color: 'text.secondary',
                            fontSize: '0.775rem',
                            whiteSpace: 'nowrap',
                            fontWeight: 500,
                          }}
                        >
                          {formatActivityDate(item.created_at, item.my_updated_at)}
                        </TableCell>
                        <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}>
                          <Button
                            size="small"
                            variant="outlined"
                            color="primary"
                            startIcon={<IconEye size={15} />}
                            onClick={() => setSelectedActivityDetail(item)}
                            sx={{
                              borderRadius: '8px',
                              fontSize: '0.725rem',
                              fontWeight: 600,
                              textTransform: 'none',
                              px: 1.25,
                              py: 0.25,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            View Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <TablePagination
                rowsPerPageOptions={[5, 10, 25, 50]}
                component="div"
                count={activityTotal}
                rowsPerPage={activityRowsPerPage}
                page={activityPage}
                onPageChange={handleChangeActivityPage}
                onRowsPerPageChange={handleChangeActivityRowsPerPage}
              />
            </Paper>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: `1px solid ${theme.palette.divider}` }}>
          <Button
            onClick={() => setActiveModal(null)}
            variant="contained"
            size="small"
            color="primary"
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Activity Log Details Dialog matching ActivityLog.jsx */}
      <Dialog
        open={Boolean(selectedActivityDetail)}
        onClose={() => setSelectedActivityDetail(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle
          sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          Activity Details
          <IconButton onClick={() => setSelectedActivityDetail(null)}>
            <IconX size={20} />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {selectedActivityDetail && (
            <Box>
              <Box mb={2}>
                <Typography variant="subtitle2" gutterBottom fontWeight={700}>
                  Basic Information
                </Typography>
                <Table size="small">
                  <TableBody>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600, width: '150px' }}>Description</TableCell>
                      <TableCell>{selectedActivityDetail.description || '—'}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>Action By</TableCell>
                      <TableCell>
                        <Typography
                          component="span"
                          sx={{
                            color: 'primary.main',
                            fontWeight: 600,
                          }}
                        >
                          {selectedActivityDetail.causer?.full_name ||
                            (selectedActivityDetail.causer?.fname &&
                            selectedActivityDetail.causer?.lname
                              ? `${selectedActivityDetail.causer.fname} ${selectedActivityDetail.causer.lname}`
                              : selectedActivityDetail.causer?.name || fullName || 'System')}
                        </Typography>
                        {selectedActivityDetail.causer?.email || email
                          ? ` (${selectedActivityDetail.causer?.email || email})`
                          : ''}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>Date</TableCell>
                      <TableCell>
                        {formatActivityDate(
                          selectedActivityDetail.created_at,
                          selectedActivityDetail.my_updated_at,
                        )}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </Box>

              {selectedActivityDetail.properties &&
                Object.keys(selectedActivityDetail.properties).length > 0 && (
                  <Box>
                    <Typography variant="subtitle2" gutterBottom fontWeight={700}>
                      Additional Information
                    </Typography>
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>
                              <Typography variant="subtitle2" fontWeight={700}>
                                What changed
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="subtitle2" fontWeight={700}>
                                Value Changed
                              </Typography>
                            </TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {Object.entries(selectedActivityDetail.properties).map(([key, value]) => (
                            <TableRow key={key}>
                              <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                                {key}
                              </TableCell>
                              <TableCell>
                                {Array.isArray(value) ? (
                                  value
                                    .map((v) =>
                                      typeof v === 'object' ? JSON.stringify(v) : String(v),
                                    )
                                    .join(', ')
                                ) : typeof value === 'boolean' ? (
                                  value ? (
                                    'True'
                                  ) : (
                                    'False'
                                  )
                                ) : typeof value === 'object' && value !== null ? (
                                  <pre
                                    style={{
                                      margin: 0,
                                      fontFamily: 'monospace',
                                      fontSize: '12px',
                                      whiteSpace: 'pre-wrap',
                                      wordBreak: 'break-word',
                                    }}
                                  >
                                    {JSON.stringify(value, null, 2)}
                                  </pre>
                                ) : (
                                  String(value)
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                )}

              {(!selectedActivityDetail.properties ||
                Object.keys(selectedActivityDetail.properties).length === 0) && (
                <Typography color="text.secondary" fontStyle="italic">
                  No additional properties available for this activity.
                </Typography>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            variant="contained"
            size="small"
            onClick={() => setSelectedActivityDetail(null)}
            color="primary"
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* View User Permissions Modal  */}
      <Dialog
        open={activeModal === 'view_permissions'}
        onClose={() => setActiveModal(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle display="flex" justifyContent="space-between" alignItems="center">
          <Box display="flex" alignItems="center" gap={1}>
            <IconShieldCheck size={22} color={theme.palette.primary.main} />
            <Typography variant="h6" fontWeight={700}>
              Permissions Granted to -{' '}
              <Box component="span" color="primary.main">
                {fullName}
              </Box>
            </Typography>
          </Box>
          <IconButton onClick={() => setActiveModal(null)} size="small">
            <IconX size={20} />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ p: 3 }}>
          {/* Search bar */}
          <Box mb={2.5} display="flex" gap={1} alignItems="center">
            <TextField
              placeholder="Search permissions..."
              type="text"
              fullWidth
              size="small"
              value={permissionSearchInput}
              onChange={handlePermissionSearchChange}
              onKeyDown={handlePermissionSearchKeyDown}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <IconSearch size={18} color={theme.palette.text.secondary} />
                  </InputAdornment>
                ),
              }}
            />
            <Button
              variant="contained"
              color="primary"
              size="small"
              onClick={handleExecutePermissionSearch}
              startIcon={<IconSearch size={16} />}
              sx={{
                height: 38,
                px: 2.5,
                fontWeight: 600,
                flexShrink: 0,
                borderRadius: '8px',
                textTransform: 'none',
              }}
            >
              Search
            </Button>
          </Box>

          {/* Clean Grouped Permissions */}
          {groupedPermissions.length === 0 ? (
            <Typography variant="body2" color="textSecondary" sx={{ p: 3, textAlign: 'center' }}>
              No matching permissions found.
            </Typography>
          ) : (
            <Box sx={{ maxHeight: 420, overflowY: 'auto', pr: 0.5 }}>
              {groupedPermissions.map((group) => (
                <Box
                  key={group.module}
                  sx={{
                    mb: 2.5,
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 2,
                    overflow: 'hidden',
                    bgcolor: (theme) =>
                      theme.palette.mode === 'dark' ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.02)',
                  }}
                >
                  {/* Module Header */}
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      px: 2,
                      py: 1.25,
                      borderBottom: '1px solid',
                      borderColor: 'divider',
                      bgcolor: (theme) =>
                        theme.palette.mode === 'dark' ? 'rgba(0,0,0,0.15)' : 'rgba(0,0,0,0.04)',
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          bgcolor: 'primary.main',
                        }}
                      />
                      <Typography
                        variant="subtitle2"
                        sx={{
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: 0.5,
                          fontSize: '0.75rem',
                        }}
                      >
                        {prettifyModuleName(group.module)}
                      </Typography>
                    </Box>
                    <Chip
                      label={`${group.permissions.length} Permissions`}
                      size="small"
                      variant="outlined"
                      sx={{ fontWeight: 600, fontSize: '0.7rem' }}
                    />
                  </Box>

                  {/* Module Item List */}
                  <Stack divider={<Divider flexItem />}>
                    {group.permissions.map((permission, index) => (
                      <Box
                        key={permission.name || index}
                        sx={{
                          px: 2,
                          py: 1.25,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          bgcolor: 'background.paper',
                        }}
                      >
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.5,
                            flex: 1,
                            minWidth: 0,
                          }}
                        >
                          <Box
                            sx={{
                              width: 18,
                              height: 18,
                              borderRadius: '4px',
                              bgcolor: 'primary.main',
                              color: '#fff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '12px',
                              fontWeight: 700,
                              flexShrink: 0,
                            }}
                          >
                            ✓
                          </Box>
                          <Box minWidth={0} flex={1}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                              {permission.description || permission.name}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ fontSize: '0.7rem' }}
                              noWrap
                              display="block"
                            >
                              {permission.name}
                            </Typography>
                          </Box>
                        </Box>
                        {permission.isDirect ? (
                          <Chip
                            label="Direct Permission"
                            size="small"
                            sx={{
                              fontSize: '0.65rem',
                              height: 20,
                              fontWeight: 700,
                              bgcolor: alpha(theme.palette.secondary.main, 0.12),
                              color: 'secondary.main',
                              border: `1px solid ${alpha(theme.palette.secondary.main, 0.3)}`,
                            }}
                          />
                        ) : (
                          <Chip
                            label="From Role"
                            size="small"
                            sx={{
                              fontSize: '0.65rem',
                              height: 20,
                              fontWeight: 700,
                              bgcolor: alpha(theme.palette.primary.main, 0.12),
                              color: 'primary.main',
                              border: `1px solid ${alpha(theme.palette.primary.main, 0.3)}`,
                            }}
                          />
                        )}
                      </Box>
                    ))}
                  </Stack>
                </Box>
              ))}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={() => setActiveModal(null)}
            variant="contained"
            size="small"
            color="primary"
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar Toast Notifications */}
      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast({ ...toast, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert
          severity={toast.severity}
          onClose={() => setToast({ ...toast, open: false })}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </>
  );
};

export default UserProfileDrawer;
