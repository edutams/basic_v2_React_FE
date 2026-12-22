import { useContext, useEffect, useRef } from 'react';
import { styled, Container, Box, Typography, useTheme } from '@mui/material';
import { Outlet, useLocation, useNavigate, Navigate } from 'react-router-dom';
import SchoolHeader from './vertical/header/SchoolHeader';
import ImpersonationBar from './vertical/header/ImpersonationBar';
import SubscriptionBanner from './vertical/header/SubscriptionBanner';
import SchoolSidebar from './vertical/sidebar/SchoolSidebar';
import Customizer from '../landlord/shared/customizer/Customizer';
import DashboardFooter from '@/components/shared/DashboardFooter';
import { CustomizerContext } from 'src/context/CustomizerContext';
import { TenantAuthContext } from '@/context/TenantContext/auth';
import Navigation from './horizontal/navbar/SchoolNavigation';
import HorizontalHeader from './horizontal/header/SchoolHeader';
import ScrollToTop from '@/components/shared/ScrollToTop';
import SupportChatWidget from '@/components/shared/SupportChatWidget';
import AccountLockedScreen from '@/components/protectedroutes/AccountLockedScreen';
import { isAdminTier, isSubscriptionOwner } from '@/utils/roleLabels';
// import LoadingBar from '@/LoadingBar';
import config from 'src/context/config';

const MainWrapper = styled('div')(() => ({
  display: 'flex',
  minHeight: '100vh',
  width: '100%',
  overflowX: 'auto',
}));

const PageWrapper = styled('div')(({ theme }) => ({
  display: 'flex',
  flexGrow: 1,
  flexDirection: 'column',
  zIndex: 1,
  backgroundColor: theme.palette.mode === 'dark' ? theme.palette.background.default : '#e4e4e4a9',
  overflowX: 'auto',
}));

const SchoolLayout = () => {
  // const { isCollapse } = useContext(CustomizerContext);
  const { activeLayout, isLayout, activeMode, isCollapse } = useContext(CustomizerContext);
  const { isImpersonated, subscriptionStatus, roles, isPathBlocked, refreshBlockedModuleHrefs } =
    useContext(TenantAuthContext);
  const MiniSidebarWidth = config.miniSidebarWidth;
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const pathnameRef = useRef(location.pathname);
  pathnameRef.current = location.pathname;

  // Mirrors config/subscription.php's `admin_allowed` list, translated to
  // frontend routes — the pages an admin can still use to actually fix a
  // lock (pay, or switch back to a session-term that doesn't need paying
  // for). A stray 402 from some unrelated background call (a sidebar badge,
  // a dashboard widget) used to force-navigate an admin away from one of
  // these pages even while its own data loaded fine, trapping them in a
  // redirect loop right as they tried to use the one place that could get
  // them unstuck.
  const ADMIN_ALLOWED_ROUTES = ['/subscriptions', '/subscriptions-history', '/school-calendar'];

  // An admin clicking into a page while the subscription is locked (e.g. a
  // stale bookmark, or TenantProtectedRoute letting admins through so they
  // can still reach /subscriptions from anywhere) previously just hit a page
  // that silently never loaded any data — every data call 402s with the
  // same "subscription_locked" payload tenant_api.js already turns into
  // this event. Land admins on the subscription page itself; no toast here
  // — SubscriptionBanner (admin-tier) and AccountLockedScreen (everyone
  // else) already show this exact message persistently, so a toast on top
  // was pure duplicate noise, and re-firing on every background 402 (e.g.
  // the header bell's 30s unread-count poll) made it look like it was
  // spamming every few seconds.
  useEffect(() => {
    const handleLocked = (event) => {
      // A 402 can still be in flight from a background fetch (dashboard
      // stats, a poll, whatever was on screen) at the exact moment the user
      // logs out — logout itself already cleared the token and is about to
      // navigate to /login. Racing that with a navigate('/subscriptions')
      // here previously meant whichever call finished last decided where
      // the user actually landed, so logout could visibly "fail" even
      // though the server-side logout had already succeeded. Once there's
      // no token, the session is gone or going — this event is stale,
      // ignore it entirely rather than fighting over where to redirect.
      if (!localStorage.getItem('tenant_access_token')) {
        return;
      }

      const detail = event.detail || {};
      const alreadyOnAllowedRoute = ADMIN_ALLOWED_ROUTES.some((route) =>
        pathnameRef.current.startsWith(route),
      );
      if (detail.audience === 'admin' && !alreadyOnAllowedRoute) {
        navigate('/subscriptions');
      }
    };
    window.addEventListener('tenant_subscription:locked', handleLocked);
    return () => window.removeEventListener('tenant_subscription:locked', handleLocked);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A direct hit on a route the current plan doesn't include. The
  // blockedModuleHrefs check below (fed from the sidebar fetch on login)
  // is the primary, proactive guard — this just means that list is stale
  // (e.g. an agent changed the plan mid-session), so refresh it; the
  // guard then swaps the content area on the very next render.
  useEffect(() => {
    const handleModuleNotInPlan = () => {
      refreshBlockedModuleHrefs();
    };
    window.addEventListener('tenant_module:not_in_plan', handleModuleNotInPlan);
    return () => window.removeEventListener('tenant_module:not_in_plan', handleModuleNotInPlan);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const subscriptionTier = subscriptionStatus?.tier;
  // Must mirror SubscriptionBanner.jsx's own null-return condition exactly —
  // otherwise this reserves paddingTop for a banner that then renders
  // nothing (e.g. for a parent/student/teacher at a non-admin-tier role),
  // leaving a permanent blank gap between the header and the page content.
  const showSubscriptionBanner =
    subscriptionTier && subscriptionTier !== 'active' && subscriptionTier !== 'not_configured' && isAdminTier(roles);

  // Locked + not admin-tier (teacher/student/parent/etc): this is the ONLY
  // thing they get, for every route under this layout — no sidebar, no
  // header, no page content underneath. Replaces the old approach of
  // rendering the real page and relying on a toast/overlay on top of it.
  if (subscriptionTier === 'locked' && !isAdminTier(roles)) {
    return <AccountLockedScreen />;
  }

  // Locked + the subscription OWNER roles (school_admin/school_owner/
  // school_head) landing on the Dashboard: send them straight to
  // /subscriptions on the very first render, from this same layout-level
  // check — not a separate route-level check further down the tree, which
  // only caught this reactively (after some other locked API call's 402
  // fired the global listener below) rather than the moment the dashboard
  // itself loads.
  if (
    subscriptionTier === 'locked' &&
    isSubscriptionOwner(roles) &&
    location.pathname.startsWith('/dashboard')
  ) {
    return <Navigate to="/subscriptions" replace />;
  }

  return (
    <>
      {/* <LoadingBar /> */}
      <SupportChatWidget />

      <MainWrapper>
        {activeLayout === 'horizontal' ? '' : <SchoolSidebar />}
        <PageWrapper
          className="page-wrapper"
          sx={{
            display: 'flex',
            flexDirection: 'column',
            minHeight: '100vh',
            ...(activeLayout === 'vertical' && {
              paddingTop: `${
                config.topbarHeight +
                (isImpersonated ? config.impersonationBarHeight : 0) +
                (showSubscriptionBanner ? config.subscriptionBannerHeight : 0)
              }px`,
            }),
            ...(isCollapse === 'mini-sidebar' && {
              [theme.breakpoints.up('lg')]: { ml: `${MiniSidebarWidth}px` },
            }),
          }}
        >
          {activeLayout === 'horizontal' ? (
            <HorizontalHeader />
          ) : (
            <>
              <SchoolHeader />
              <ImpersonationBar />
              <SubscriptionBanner />
            </>
          )}

          {activeLayout === 'horizontal' ? <Navigation /> : ''}

          <Container
            sx={{
              maxWidth: isLayout === 'boxed' ? '1300px !important' : '100%!important',
              overflowX: 'auto',
              overflowY: 'auto',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              px: { xs: 1, sm: 1.5 },
              pb: `${config.footerHeight}px`,
            }}
          >
            <Box sx={{ flex: 1, overflowX: 'auto', overflowY: 'auto', py: 1 }}>
              <ScrollToTop>
                {isPathBlocked(location.pathname) ? (
                  <Box
                    sx={{
                      flex: 1,
                      minHeight: '60vh',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textAlign: 'center',
                      px: 3,
                    }}
                  >
                    <Typography variant="h6" gutterBottom>
                      Not available on your plan
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>
                      This feature isn&apos;t included in your school&apos;s current plan. Please
                      contact your school administrator or your Agent for support.
                    </Typography>
                  </Box>
                ) : (
                  <Outlet />
                )}
              </ScrollToTop>
            </Box>
          </Container>
          <DashboardFooter />
        </PageWrapper>
        {/* <Customizer /> */}
      </MainWrapper>
    </>
  );
};

export default SchoolLayout;
