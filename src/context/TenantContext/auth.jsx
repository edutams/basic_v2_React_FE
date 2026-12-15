import React, { createContext, useState, useEffect, useContext, useCallback, useMemo } from 'react';
import api from '@/api/tenant/tenant_api';
import { PermissionProvider } from './permissions';
import { validateTenantDomain } from '../../api/tenant/set-up/tenant-setup';
import { CustomizerContext } from '../CustomizerContext';
import tenantApi from '@/api/tenant/tenant_api';
import impersonationApi from '@/api/tenant/impersonation/impersonationApi';
import { fetchSubscriptionStatus } from '@/api/tenant/subscription/subscriptionApi';

export const TenantAuthContext = createContext(undefined);

const defaultAuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
  permissions: [],
  isImpersonated: false,
  impersonatorId: null,
  tenantInfo: null,
  subscriptionStatus: null,
};

export const TenantAuthProvider = ({ children }) => {
  const [user, setUser] = useState(defaultAuthState.user);
  const [isAuthenticated, setIsAuthenticated] = useState(defaultAuthState.isAuthenticated);
  const [isLoading, setIsLoading] = useState(defaultAuthState.isLoading);
  const [error, setError] = useState(defaultAuthState.error);
  const [permissions, setPermissions] = useState(defaultAuthState.permissions);
  const [roles, setRoles] = useState([]);
  const [isImpersonated, setIsImpersonated] = useState(false);
  const [impersonatorId, setImpersonatorId] = useState(null);
  const [tenantInfo, setTenantInfo] = useState(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState(null);
  // Hrefs the user has permission for but the current plan excludes (see
  // MenuController::collectBlockedHrefs) — lets a route guard swap a page
  // for a blocked message even when the user navigates straight to it
  // (quick action, bookmark, typed URL) instead of only reacting after an
  // API call 403s.
  const [blockedModuleHrefs, setBlockedModuleHrefs] = useState([]);

  const { setPrimaryColor, setSchoolColors } = useContext(CustomizerContext);

  // ── shared internal helper ──────────────────────────────────────────
  const _applyImpersonationToken = useCallback((res) => {
    const { access_token, expires_in } = res.data;

    // Preserve the admin token so stopImpersonation can restore it
    const currentToken = localStorage.getItem('tenant_access_token');
    if (currentToken) {
      localStorage.setItem('tenant_original_access_token', currentToken);
    }

    localStorage.setItem('tenant_access_token', access_token);
    localStorage.setItem('tenant_token_expires_in', String(expires_in));
    localStorage.setItem('isImpersonating', 'true');
  }, []);

  // ── impersonateStaff ────────────────────────────────────────────────
  const impersonateStaff = useCallback(async (staffId) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await impersonationApi.impersonateStaff(staffId);
      _applyImpersonationToken(res);

      // Fetch the staff user's profile with the new token
      const meRes = await api.get('/me');
      const { user: staffUser, permissions: perms, roles: userRoles } = meRes.data;

      setUser(staffUser);
      setPermissions(perms || []);
      setRoles(userRoles || []);
      setIsImpersonated(true);
      setIsAuthenticated(true);

      return { success: true, user: staffUser };
    } catch (err) {
      const msg = err.response?.data?.message || 'Staff impersonation failed';
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setIsLoading(false);
    }
  }, [_applyImpersonationToken]);

  // ── impersonateStudent ──────────────────────────────────────────────
  const impersonateStudent = useCallback(async (studentId) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await impersonationApi.impersonateStudent(studentId);
      _applyImpersonationToken(res);

      const meRes = await api.get('/me');
      const { user: studentUser, permissions: perms, roles: userRoles } = meRes.data;

      setUser(studentUser);
      setPermissions(perms || []);
      setRoles(userRoles || []);
      setIsImpersonated(true);
      setIsAuthenticated(true);

      return { success: true, user: studentUser };
    } catch (err) {
      const msg = err.response?.data?.message || 'Student impersonation failed';
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setIsLoading(false);
    }
  }, [_applyImpersonationToken]);

  // ── impersonateParent ───────────────────────────────────────────────
  const impersonateParent = useCallback(async (parentId) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await impersonationApi.impersonateParent(parentId);
      _applyImpersonationToken(res);

      const meRes = await api.get('/me');
      const { user: parentUser, permissions: perms, roles: userRoles } = meRes.data;

      setUser(parentUser);
      setPermissions(perms || []);
      setRoles(userRoles || []);
      setIsImpersonated(true);
      setIsAuthenticated(true);

      return { success: true, user: parentUser };
    } catch (err) {
      const msg = err.response?.data?.message || 'Parent impersonation failed';
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setIsLoading(false);
    }
  }, [_applyImpersonationToken]);

  const checkTenantDomain = useCallback(async () => {
    if (window.location.pathname === '/school-not-found') return;

    const hostname = window.location.hostname;
    const data = await validateTenantDomain(hostname);

    if (!data || data.status === false) {
      window.location.replace('/school-not-found');
    } else {
      setTenantInfo(data);
      // Apply the org's brand color immediately — even on public pages
      if (data.primary_color) {
        setPrimaryColor(data.primary_color);
      }
    }
  }, [setPrimaryColor]);

  // refreshTenantInfo is declared before fetchTenantOnboardingInfo (which calls
  // it) since a useCallback dependency array can't reference a const declared
  // later in the same scope.
  const refreshTenantInfo = useCallback(async () => {
    try {
      const res = await tenantApi.get('/school_setup/get_academic_info');
      const { academic_session, academic_term, academic_week, logo_url, colors, primary_color } =
        res.data;
      setTenantInfo((prev) => ({
        ...prev,
        academic_session,
        academic_term,
        academic_week,
        logo_url,
        colors,
        primary_color,
      }));
      if (colors) {
        setSchoolColors(colors);
      }
      // Already resolved on the backend (the school's own override if it set
      // one, else the agent's) — applying it live here is what makes saving
      // a new Primary Color on the School Settings tab repaint every button/
      // tab immediately, without needing a full page reload.
      if (primary_color) {
        setPrimaryColor(primary_color);
      }
    } catch (err) {
      console.error('Failed to refresh academic info', err);
    }
  }, [setSchoolColors, setPrimaryColor]);

  // Resolved grace/lock tier for the tenant's active session-term — see
  // SubscriptionStatusService on the backend. Safe to call even when the
  // request itself gets a 402 (that's handled by the tenant_subscription:locked
  // listener below), so failures here are logged and swallowed.
  const refreshSubscriptionStatus = useCallback(async () => {
    try {
      const res = await fetchSubscriptionStatus();
      setSubscriptionStatus(res.tier || null);
    } catch (err) {
      console.error('Failed to refresh subscription status', err);
    }
  }, []);

  const refreshBlockedModuleHrefs = useCallback(async () => {
    try {
      const res = await tenantApi.get('/tenant-sidebar-modules');
      setBlockedModuleHrefs(res.data?.blocked_hrefs || []);
    } catch (err) {
      console.error('Failed to refresh blocked module hrefs', err);
    }
  }, []);

  // Exact match or a sub-path of a blocked module's own href (e.g. the
  // module href is "/learner-management", a specific learner's profile page
  // is "/learner-management/42") — module hrefs are always a feature's base
  // path, never a leaf's own deep-linked detail route.
  const isPathBlocked = useCallback(
    (pathname) =>
      blockedModuleHrefs.some((href) => pathname === href || pathname.startsWith(`${href}/`)),
    [blockedModuleHrefs],
  );

  const fetchTenantOnboardingInfo = useCallback(async () => {
    try {
      const res = await tenantApi.get('/school_setup/get_current_tenant');
      const freshData = res.data?.data;
      if (freshData) {
        setTenantInfo((prev) => ({ ...prev, ...freshData }));
      }
      await refreshTenantInfo();
      await refreshSubscriptionStatus();
      await refreshBlockedModuleHrefs();
    } catch (err) {
      console.error('Failed to fetch tenant onboarding info', err);
    }
  }, [refreshTenantInfo, refreshSubscriptionStatus, refreshBlockedModuleHrefs]);

  useEffect(() => {
    const restoreUser = async () => {
      const token = localStorage.getItem('tenant_access_token');

      if (!token) {
        setIsLoading(false);
        setIsAuthenticated(false);
        return;
      }

      // Check if this is an impersonation token
      const isImpersonating = localStorage.getItem('isImpersonating') === 'true';
      const impId = localStorage.getItem('impersonator_id');
      setIsImpersonated(isImpersonating);
      setImpersonatorId(impId);

      setIsLoading(true);
      try {
        const res = await api.get('/me');
        const { user: userData, permissions: perms, roles: userRoles, primary_color } = res.data;

        setUser(userData);
        setPermissions(perms || []);
        setRoles(userRoles || []);
        setIsAuthenticated(true);

        // Restore the agent's primary_color as the tenant's theme color
        if (primary_color) {
          setPrimaryColor(primary_color);
        }

        await fetchTenantOnboardingInfo();
      } catch (err) {
        localStorage.removeItem('tenant_access_token');
        localStorage.removeItem('isImpersonating');
        localStorage.removeItem('impersonator_id');
        setUser(null);
        setIsAuthenticated(false);
        setIsImpersonated(false);
        setImpersonatorId(null);
        setRoles([]);
      } finally {
        setIsLoading(false);
      }
    };

    restoreUser();
    checkTenantDomain();
  }, [checkTenantDomain, fetchTenantOnboardingInfo]);

  useEffect(() => {
    const handleAuthExpired = () => {
      localStorage.removeItem('tenant_access_token');
      localStorage.removeItem('tenant_token_expires_in');
      localStorage.removeItem('tenant_user');
      localStorage.removeItem('tenant_permissions');
      localStorage.removeItem('tenant_roles');

      setUser(null);
      setIsAuthenticated(false);
      setIsImpersonated(false);
      setImpersonatorId(null);
      setSubscriptionStatus(null);
      // TenantProtectedRoute will catch isAuthenticated: false
      // and redirect to /login with state={{ from: location }}
    };

    window.addEventListener('tenant_auth:expired', handleAuthExpired);
    return () => window.removeEventListener('tenant_auth:expired', handleAuthExpired);
  }, []);

  useEffect(() => {
    // A 402 just told us, definitively, that the tier is locked — reflect
    // that immediately rather than waiting for the next poll, so the banner
    // and route guard react on the very request that got blocked.
    const handleSubscriptionLocked = (event) => {
      const detail = event.detail || {};
      setSubscriptionStatus((prev) => ({
        ...prev,
        tier: 'locked',
        message: detail.message,
        due_date: detail.due_date ?? prev?.due_date ?? null,
        session_name: detail.session_name ?? prev?.session_name ?? null,
        term_name: detail.term_name ?? prev?.term_name ?? null,
        audience: detail.audience,
      }));
    };

    window.addEventListener('tenant_subscription:locked', handleSubscriptionLocked);
    return () => window.removeEventListener('tenant_subscription:locked', handleSubscriptionLocked);
  }, []);

  const login = useCallback(async (credentials) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.post('/login', credentials);
      const {
        access_token,
        expires_in,
        user: userData,
        permissions: perms,
        roles,
        primary_color,
      } = res.data;

      // A normal login must never inherit a stale impersonation flag left
      // behind by a previous session that wasn't ended cleanly (e.g. the
      // tab was closed instead of clicking "Return to my account") —
      // without this, restoreUser() would read that stale flag back on the
      // next page load and show the impersonation banner for the real
      // account owner, under their own name.
      localStorage.removeItem('isImpersonating');
      localStorage.removeItem('impersonator_id');
      localStorage.removeItem('tenant_original_access_token');

      localStorage.setItem('tenant_access_token', access_token);
      localStorage.setItem('tenant_token_expires_in', String(expires_in));
      localStorage.setItem('tenant_user', JSON.stringify(userData));
      localStorage.setItem('tenant_permissions', JSON.stringify(perms || []));
      localStorage.setItem('tenant_roles', JSON.stringify(roles || []));

      setUser(userData);
      setPermissions(perms || []);
      setRoles(roles || []);
      setIsAuthenticated(true);
      setIsImpersonated(false);
      setImpersonatorId(null);

      // Set the agent's primary_color as the tenant's theme color
      if (primary_color) {
        setPrimaryColor(primary_color);
      }

      await fetchTenantOnboardingInfo();

      return { success: true, user: { ...userData, roles: roles || [] } };
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Login failed';
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setIsLoading(false);
    }
  }, [fetchTenantOnboardingInfo, setPrimaryColor]);

  const logout = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      await api.post('/logout');

      localStorage.removeItem('tenant_access_token');
      localStorage.removeItem('tenant_token_expires_in');
      localStorage.removeItem('tenant_user');
      localStorage.removeItem('tenant_permissions');
      localStorage.removeItem('tenant_roles');
      // Same reasoning as login() — don't leave a stale flag for whoever
      // logs in next on this browser.
      localStorage.removeItem('isImpersonating');
      localStorage.removeItem('impersonator_id');
      localStorage.removeItem('tenant_original_access_token');

      setUser(null);
      setIsAuthenticated(false);
      setIsImpersonated(false);
      setImpersonatorId(null);
      setSubscriptionStatus(null);
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.error || 'Logout failed';
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const updateUser = useCallback(async (data, isMultipart = false) => {
    setError(null);
    try {
      const res = await api.post('/update_user', data, {
        headers: isMultipart ? { 'Content-Type': 'multipart/form-data' } : undefined,
      });
      const userData = res.data?.data;
      setUser(userData);
      return { success: true, user: userData };
    } catch (err) {
      const msg = err.response?.data?.error || 'Update failed';
      setError(msg);
      return { success: false, error: msg };
    }
  }, []);

  const changePassword = useCallback(async (passwordData) => {
    setError(null);
    const res = await api.put('/change_password', passwordData);

    return res.data;
  }, []);

  const stopImpersonation = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await impersonationApi.stopImpersonation();
      const { access_token } = res.data;

      // Restore admin token
      localStorage.setItem('tenant_access_token', access_token);
      localStorage.removeItem('tenant_original_access_token');
      localStorage.removeItem('isImpersonating');
      localStorage.removeItem('impersonator_id');

      // Re-fetch admin profile
      const meRes = await api.get('/me');
      const { user: adminUser, permissions: perms, roles: userRoles } = meRes.data;

      setUser(adminUser);
      setPermissions(perms || []);
      setRoles(userRoles || []);
      setIsImpersonated(false);
      setImpersonatorId(null);
      setIsAuthenticated(true);

      // Hard-navigate to a known-safe route rather than reloading whatever
      // URL is current — the impersonated session may have drilled into a
      // route the restored account has no permission for, which would 404.
      window.location.href = '/dashboard';

      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to stop impersonation';
      setError(msg);
      return { success: false, error: msg };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const contextValue = useMemo(() => ({
    user,
    isAuthenticated,
    isLoading,
    error,
    login,
    logout,
    updateUser,
    changePassword,
    clearError,
    permissions,
    roles,
    isParent:
      Array.isArray(roles) && roles.some((r) => (typeof r === 'string' ? r : r?.name) === 'parent'),
    isImpersonated,
    impersonatorId,
    impersonateStaff,
    impersonateStudent,
    impersonateParent,
    stopImpersonation,
    tenantInfo,
    refreshTenantInfo,
    fetchTenantOnboardingInfo,
    subscriptionStatus,
    refreshSubscriptionStatus,
    blockedModuleHrefs,
    isPathBlocked,
    refreshBlockedModuleHrefs,
  }), [
    user,
    isAuthenticated,
    isLoading,
    error,
    login,
    logout,
    updateUser,
    changePassword,
    clearError,
    permissions,
    roles,
    isImpersonated,
    impersonatorId,
    impersonateStaff,
    impersonateStudent,
    impersonateParent,
    stopImpersonation,
    tenantInfo,
    refreshTenantInfo,
    fetchTenantOnboardingInfo,
    subscriptionStatus,
    refreshSubscriptionStatus,
    blockedModuleHrefs,
    isPathBlocked,
    refreshBlockedModuleHrefs,
  ]);

  return (
    <TenantAuthContext.Provider value={contextValue}>
      <PermissionProvider permissions={permissions || []}>{children}</PermissionProvider>
    </TenantAuthContext.Provider>
  );
};
