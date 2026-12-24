import React, { lazy, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import Loadable from '@/layouts/landlord/shared/loadable/Loadable';
import LandlordProtectedRoute from '@/components/protectedroutes/LandlordProtectedRoute';
import { useAuth } from '@/hooks/useAuth';
import RouteErrorBoundary from '@/components/shared/RouteErrorBoundary';

/* ***Layouts**** */
const FullLayout = Loadable(lazy(() => import('@/layouts/landlord/FullLayout')));
const BlankLayout = Loadable(lazy(() => import('@/layouts/blank/BlankLayout')));

/* ****Pages***** */
const AnalyticalDashboard = Loadable(lazy(() => import('@/pages/landlord/dashboard/Analytical')));
const PackageManager = Loadable(lazy(() => import('@/pages/landlord/dashboard/PackageManager')));

const SchoolDashboard = Loadable(
  lazy(() => import('@/pages/landlord/views/agent/components/SchoolsTab/SchoolsTab')),
);

const AlcManager = Loadable(lazy(() => import('@/pages/landlord/views/alc-manager/AlcManager')));

const Agent = Loadable(lazy(() => import('@/pages/landlord/views/agent/Agent')));
const ViewAgent = Loadable(lazy(() => import('@/pages/landlord/views/agent/ViewAgent')));
const AgentDashboard = Loadable(lazy(() => import('@/pages/landlord/views/agent/AgentDashboard')));
const Gateway = Loadable(lazy(() => import('@/pages/landlord/views/gateway/Gateway')));
const CalendarManagement = Loadable(
  lazy(() => import('@/pages/landlord/views/calendar/CalendarManagement')),
);
const ViewSchool = Loadable(
  lazy(() => import('@/components/landlord/add-school/component/ViewSchool')),
);
const SchoolDivisionsManager = Loadable(
  lazy(() => import('@/pages/landlord/dashboard/SchoolDivisionsManager')),
);
const DataMigration = Loadable(lazy(() => import('@/pages/landlord/data-migration/DataMigration')));
const AgentSubscriptionManagement = Loadable(
  lazy(() => import('@/pages/landlord/views/agent/subscriptions/AgentSubscriptionIndex')),
);
const ActivityLog = Loadable(lazy(() => import('@/pages/landlord/views/activity-log/ActivityLog')));
const ErrorMonitoring = Loadable(lazy(() => import('@/pages/landlord/error-monitoring/ErrorMonitoring')));
const DocsPage = Loadable(lazy(() => import('@/pages/landlord/docs/DocsPage')));
const VerifyResult = Loadable(lazy(() => import('@/pages/tenant/public/VerifyResult')));
const CommissionManagement = Loadable(
  lazy(() => import('@/pages/landlord/views/commission/CommissionManagement')),
);
const MyCommissionBySubscription = Loadable(
  lazy(() => import('@/pages/landlord/views/commission/MyCommissionBySubscription')),
);
const MyCommissionByTransaction = Loadable(
  lazy(() => import('@/pages/landlord/views/commission/MyCommissionByTransaction')),
);

const SubjectAndTopics = Loadable(
  lazy(() => import('@/pages/landlord/views/phet/subjectandtopics')),
);
const StimulationLinks = Loadable(
  lazy(() => import('@/pages/landlord/views/phet/stimulation-links')),
);
const AgentCurriculumManager = Loadable(
  lazy(() => import('@/pages/landlord/views/curriculum-manager/AgentCurriculumManager')),
);

// Pages
const AccountSetting = Loadable(
  lazy(() => import('@/pages/landlord/views/pages/account-setting/AccountSetting')),
);

// Authentication
const Login = Loadable(lazy(() => import('@/pages/landlord/auth/Login')));
const AuthForgotPassword = Loadable(
  lazy(() => import('@/components/landlord/auth/AuthForgotPassword')),
);
const ResetPassword = Loadable(lazy(() => import('@/components/landlord/auth/AuthResetPassword')));
const VerifyOtp = Loadable(lazy(() => import('@/components/landlord/auth/AuthVerifyOtp')));
const Error = Loadable(lazy(() => import('../utils/Auth/Error')));

const Analytics_ = Loadable(lazy(() => import('@/pages/landlord/views/analytics_/index')));

const appMode = import.meta.env.MODE;
const CENTRAL_DOMAIN =
  appMode === 'production'
    ? import.meta.env.VITE_CENTRAL_DOMAIN_PROD
    : import.meta.env.VITE_CENTRAL_DOMAIN_LOCAL;

// const WebsiteRedirect = () => {
//   useEffect(() => {
//     const currentHost = window.location.hostname;
//     const targetHost = new URL(CENTRAL_DOMAIN).hostname;

//     if (currentHost !== targetHost) {
//       window.location.replace(CENTRAL_DOMAIN);
//     }
//   }, []);

//   const currentHost = window.location.hostname;
//   const targetHost = new URL(CENTRAL_DOMAIN).hostname;

//   if (currentHost !== targetHost) return null;

//   return <FrontendPages />;
// };

const DashboardRouteWrapper = () => {
  const { user } = useAuth();
  if (user && user.organization.access_level > 1 && user.organization.access_level <= 5) {
    return <AgentDashboard />;
  }
  if (user && user.organization.access_level === 1) {
    return <AnalyticalDashboard />;
  }
  return <Error message="You are not authorized to be in this app" />;
};

// Backward-compat for any old /agent/* bookmark or hardcoded link now that
// feature routes live at their bare paths (this whole app is the agent
// portal — see the /dashboard route below for the same reasoning).
const AgentPrefixRedirect = () => {
  const location = useLocation();
  const stripped = location.pathname.replace(/^\/agent/, '');
  const target = stripped === '' || stripped === '/' ? '/dashboard' : stripped;
  return <Navigate to={target + location.search} replace />;
};

const AgentRoutes = [
  // Root — redirect to login
  {
    path: '/',
    element: <Navigate to="/agent/login" replace />,
  },

  // Shared layout route — FullLayout (sidebar/header/footer) is declared
  // ONCE here and every page below is nested as its child, instead of each
  // page re-wrapping its own <FullLayout/> at the top level. Previously,
  // navigating between e.g. /dashboard and /organization matched two
  // disjoint top-level route branches, so react-router unmounted and
  // remounted the entire layout (sidebar included) on every navigation —
  // that full-subtree teardown/rebuild was the "flickers like a page
  // reload" bug. Nesting under one layout route means only the <Outlet/>
  // content swaps; FullLayout/Sidebar stay mounted, matching how
  // TenantRoutes.jsx's SchoolLayout already works. This layout route is
  // pathless (no `path` key) so each child below still matches its own
  // bare absolute-feeling path (`dashboard`, `gateway`, `view/:id`, …)
  // exactly as before — only the leading `/` is dropped since nested paths
  // are given relative to their parent.
  {
    element: (
      <LandlordProtectedRoute>
        <FullLayout />
      </LandlordProtectedRoute>
    ),
    children: [
      // Dashboard — lives at the bare /dashboard URL rather than nested
      // under /agent: this whole app already is the agent portal, so
      // /agent in the dashboard's own URL was redundant (mirrors how
      // TenantRoutes.jsx never prefixes its own routes with /tenant).
      {
        path: 'dashboard',
        element: (
          <LandlordProtectedRoute permission="landlord.dashboard">
            <DashboardRouteWrapper />
          </LandlordProtectedRoute>
        ),
      },

      // Protected agent app routes — each lives at its own bare path (this
      // whole app is the agent portal, so /agent in every route was
      // redundant — same reasoning as /dashboard above). Old /agent/*
      // links still work via the AgentPrefixRedirect catch-all further
      // down.
      {
        path: 'analytics_',
        element: (
          <LandlordProtectedRoute permission="landlord.tenant_analytics_for_landlord_level_one_only.index">
            <Analytics_ />
          </LandlordProtectedRoute>
        ),
      },
      {
        path: 'acl_manager',
        element: (
          <LandlordProtectedRoute permission="landlord.acl.index">
            <AlcManager />
          </LandlordProtectedRoute>
        ),
      },
      {
        path: 'organization',
        element: (
          <LandlordProtectedRoute permission="landlord.organization.index">
            <Agent />
          </LandlordProtectedRoute>
        ),
      },
      { path: 'view/:id', element: <ViewAgent /> },
      {
        path: 'help/*',
        element: (
          <LandlordProtectedRoute permission="landlord.help.index">
            <DocsPage />
          </LandlordProtectedRoute>
        ),
      },
      {
        path: 'gateway',
        element: (
          <LandlordProtectedRoute permission="landlord.gateway.index">
            <Gateway />
          </LandlordProtectedRoute>
        ),
      },
      {
        path: 'calendar',
        element: (
          <LandlordProtectedRoute permission="landlord.calendar.index">
            <CalendarManagement />
          </LandlordProtectedRoute>
        ),
      },
      {
        path: 'school',
        element: (
          <LandlordProtectedRoute permission="landlord.school.index">
            <SchoolDashboard />
          </LandlordProtectedRoute>
        ),
      },
      { path: 'view-school/:id', element: <ViewSchool /> },
      {
        path: 'school/divisions',
        element: (
          <LandlordProtectedRoute permission="landlord.school.index">
            <SchoolDivisionsManager />
          </LandlordProtectedRoute>
        ),
      },
      {
        path: 'organization/subscriptions',
        element: (
          <LandlordProtectedRoute permission="landlord.subscription.index">
            <AgentSubscriptionManagement />
          </LandlordProtectedRoute>
        ),
      },
      {
        path: 'activity_log',
        element: (
          <LandlordProtectedRoute permission="landlord.activity_log.index">
            <ActivityLog />
          </LandlordProtectedRoute>
        ),
      },
      {
        path: 'organization/commissions',
        element: (
          <LandlordProtectedRoute permission="landlord.commission.index">
            <CommissionManagement />
          </LandlordProtectedRoute>
        ),
      },
      {
        path: 'commission/subscription',
        element: (
          <LandlordProtectedRoute permission="landlord.commission.index">
            <MyCommissionBySubscription />
          </LandlordProtectedRoute>
        ),
      },
      {
        path: 'commission/transaction',
        element: (
          <LandlordProtectedRoute permission="landlord.commission.index">
            <MyCommissionByTransaction />
          </LandlordProtectedRoute>
        ),
      },
      {
        path: 'plan',
        element: (
          <LandlordProtectedRoute permission="landlord.plan.index">
            <PackageManager />
          </LandlordProtectedRoute>
        ),
      },
      {
        path: 'phet/subject_topics',
        element: (
          <LandlordProtectedRoute permission="landlord.phet_simulation.index">
            <SubjectAndTopics />
          </LandlordProtectedRoute>
        ),
      },
      {
        path: 'phet/stimulation_links',
        element: (
          <LandlordProtectedRoute permission="landlord.phet_simulation.index">
            <StimulationLinks />
          </LandlordProtectedRoute>
        ),
      },
      {
        path: 'curriculum-manager',
        element: (
          <LandlordProtectedRoute permission="landlord.curriculum.index">
            <AgentCurriculumManager />
          </LandlordProtectedRoute>
        ),
      },
      {
        path: 'pages/account-settings',
        element: (
          <LandlordProtectedRoute anyOf={['landlord.profile.view', 'landlord.profile.edit']}>
            <AccountSetting />
          </LandlordProtectedRoute>
        ),
      },
      {
        // Platform super-admin only — mirrors Analytics's own route guard
        // exactly (same permission-naming convention, seeded to the
        // super_admin role only in AgentModuleSeeder.php). The page itself
        // also re-checks access_level === 1 directly, matching the
        // backend's real enforcement (denyIfNotL1()) as a second layer.
        path: 'data-migration',
        element: (
          <LandlordProtectedRoute permission="landlord.tenant_migration_for_landlord_level_one_only.index">
            <DataMigration />
          </LandlordProtectedRoute>
        ),
      },
      {
        path: 'error-monitoring',
        element: (
          <LandlordProtectedRoute permission="landlord.monitoring.error_logs">
            <ErrorMonitoring />
          </LandlordProtectedRoute>
        ),
      },
    ],
  },

  // Backward-compat: any old bookmarked /agent/* URL redirects to its new
  // bare path above.
  { path: '/agent/*', element: <AgentPrefixRedirect /> },

  // Auth routes — blank layout, no FrontendPages wrapper
  {
    path: '/',
    element: <BlankLayout />,
    children: [
      { path: '/auth/404', element: <Error /> },
      { path: '/agent/login', element: <Login /> },
      { path: '/agent/forgot_password', element: <AuthForgotPassword /> },
      { path: '/agent/verify_otp', element: <VerifyOtp /> },
      { path: '/agent/reset_password', element: <ResetPassword /> },
      // Same public result link as TenantRoutes, so a localhost/central-domain
      // dev server resolves it instead of falling through to the 404 catch-all.
      { path: '/verifyresult/:tenantId/:regId', element: <VerifyResult /> },
      { path: '*', element: <Navigate to="/auth/404" /> },
    ],
  },
].map((route) => ({ errorElement: <RouteErrorBoundary />, ...route }));

export default AgentRoutes;
