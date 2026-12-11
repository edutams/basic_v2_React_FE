import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Grid, Box, Typography, Button, Alert, Paper } from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import GradeIcon from '@mui/icons-material/Grade';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import PageContainer from '@/components/container/PageContainer';
import img1 from '@/assets/images/backgrounds/login-bg.svg';
import AuthTenantLogin from '@/components/tenant/auth/AuthTenantLogin';
import AuthForgotPassword from '@/components/tenant/auth/AuthForgotPassword';
import AuthVerifyOtp from '@/components/tenant/auth/AuthVerifyOtp';
import AuthResetPassword from '@/components/tenant/auth/AuthResetPassword';
import EduTAMSLogo from '@/assets/images/logos/EduTAMS.jpeg';
import ParentForm from '@/components/tenant/parents/ParentForm';
import guardianApi from '@/api/tenant/guardians/parentApi';
import { fetchLandingStatus } from '@/api/tenant/public/publicApi';
import { useTenantAuth } from '@/hooks/useTenantAuth';

// Each status card keeps its own fixed, always-white-on-gradient brand
// treatment regardless of light/dark mode — these are small marketing
// callouts (same convention this codebase already treats as intentionally
// static elsewhere, e.g. icon badges), not app chrome, so they don't adapt
// to the viewer's theme.
const STATUS_CARD_THEMES = {
  admission: {
    background: 'linear-gradient(135deg, #4F46E5 0%, #4338CA 100%)',
    shadow: 'rgba(67, 56, 202, 0.35)',
    icon: SchoolIcon,
  },
  result: {
    background: 'linear-gradient(135deg, #433018 0%, #241B0D 100%)',
    shadow: 'rgba(36, 27, 13, 0.4)',
    icon: GradeIcon,
  },
  status: {
    background: 'linear-gradient(135deg, #38BDF8 0%, #0EA5E9 100%)',
    shadow: 'rgba(14, 165, 233, 0.35)',
    icon: FactCheckIcon,
  },
};

const IconBadge = ({ children }) => (
  <Box
    sx={{
      width: 34,
      height: 34,
      borderRadius: '10px',
      bgcolor: 'rgba(255,255,255,0.18)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      position: 'relative',
      zIndex: 1,
    }}
  >
    {children}
  </Box>
);

const StatusCard = ({ themeKey, eyebrow, headline, disabled, buttonLabel, onClick }) => {
  const cardTheme = STATUS_CARD_THEMES[themeKey];
  const Icon = cardTheme.icon;
  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        p: 2.5,
        borderRadius: '20px',
        color: '#fff',
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        height: '100%',
        background: cardTheme.background,
        boxShadow: `0 14px 32px ${cardTheme.shadow}`,
        transition: 'transform 220ms ease, box-shadow 220ms ease',
        opacity: disabled ? 0.65 : 1,
        '&:hover': disabled ? {} : { transform: 'translateY(-5px)' },
      }}
    >
      {/* Oversized faded icon watermark — same accent convention used on
          StatCard.jsx elsewhere in this app, reused here for consistency. */}
      <Icon
        sx={{
          position: 'absolute',
          right: -16,
          bottom: -18,
          fontSize: 96,
          opacity: 0.16,
          transform: 'rotate(-8deg)',
          zIndex: 0,
        }}
      />

      <Box display="flex" alignItems="center" gap={1.25} sx={{ position: 'relative', zIndex: 1 }}>
        <IconBadge>
          <Icon sx={{ fontSize: 18 }} />
        </IconBadge>
        <Typography
          variant="caption"
          fontWeight={700}
          sx={{ opacity: 0.85, textTransform: 'uppercase', letterSpacing: '0.06em' }}
        >
          {eyebrow}
        </Typography>
      </Box>
      <Typography
        variant="h4"
        fontWeight={800}
        textAlign="center"
        sx={{ my: 0.5, position: 'relative', zIndex: 1, letterSpacing: '-0.01em' }}
      >
        {headline}
      </Typography>
      <Button
        variant="contained"
        size="small"
        disabled={disabled}
        onClick={onClick}
        sx={{
          mt: 'auto',
          position: 'relative',
          zIndex: 1,
          borderRadius: '10px',
          textTransform: 'none',
          fontWeight: 700,
          bgcolor: 'rgba(255,255,255,0.18)',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.32)',
          backdropFilter: 'blur(6px)',
          '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' },
          '&.Mui-disabled': {
            color: 'rgba(255,255,255,0.55)',
            border: '1px solid rgba(255,255,255,0.16)',
          },
        }}
      >
        {buttonLabel}
      </Button>
    </Box>
  );
};

// Soft, blurred color blobs for an atmospheric hero backdrop rather than a
// flat gradient — purely decorative, `pointerEvents: none` so they never
// intercept clicks on the cards/illustration above them.
const HeroBackdrop = () => (
  <>
    <Box
      sx={{
        position: 'absolute',
        top: -140,
        left: -120,
        width: 420,
        height: 420,
        borderRadius: '50%',
        background: (t) =>
          t.palette.mode === 'dark'
            ? 'radial-gradient(circle, rgba(79,70,229,0.4), transparent 70%)'
            : 'radial-gradient(circle, rgba(79,70,229,0.22), transparent 70%)',
        filter: 'blur(20px)',
        pointerEvents: 'none',
      }}
    />
    <Box
      sx={{
        position: 'absolute',
        bottom: -180,
        right: -160,
        width: 520,
        height: 520,
        borderRadius: '50%',
        background: (t) =>
          t.palette.mode === 'dark'
            ? 'radial-gradient(circle, rgba(14,165,233,0.32), transparent 70%)'
            : 'radial-gradient(circle, rgba(14,165,233,0.18), transparent 70%)',
        filter: 'blur(20px)',
        pointerEvents: 'none',
      }}
    />
    <Box
      sx={{
        position: 'absolute',
        top: '35%',
        right: '18%',
        width: 260,
        height: 260,
        borderRadius: '50%',
        background: (t) =>
          t.palette.mode === 'dark'
            ? 'radial-gradient(circle, rgba(236,72,153,0.22), transparent 70%)'
            : 'radial-gradient(circle, rgba(236,72,153,0.12), transparent 70%)',
        filter: 'blur(20px)',
        pointerEvents: 'none',
        display: { xs: 'none', md: 'block' },
      }}
    />
  </>
);

// Every non-login view (apply/forgot-password/verify-otp/reset-password)
// previously repeated the exact same "centered column, max-width 480"
// wrapper — now also an elevated Paper so the form reads as a distinct
// surface rather than floating directly on the panel background.
const AuthCard = ({ children, maxWidth = 460 }) => (
  <Paper
    elevation={0}
    sx={{
      position: 'relative',
      width: '100%',
      maxWidth,
      mx: 'auto',
      p: { xs: 3.5, sm: 5 },
      borderRadius: '24px',
      bgcolor: 'background.paper',
      border: '1px solid',
      borderColor: 'divider',
      boxShadow: (t) =>
        t.palette.mode === 'dark'
          ? '0 24px 60px rgba(0,0,0,0.5)'
          : '0 24px 60px rgba(15,23,42,0.1)',
    }}
  >
    {children}
  </Paper>
);

const TenantLogin = () => {
  const [view, setView] = useState('login');
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { tenantInfo } = useTenantAuth();
  const schoolName = tenantInfo?.school_name || tenantInfo?.name || tenantInfo?.tenant_name || '';

  // Pre-login landing state — whether admission is open and whether a
  // recent term's result has been published — drives the three cards below.
  // Defaults to "nothing to show yet" so the cards never claim something is
  // open/out before the real state has loaded (or if the call fails).
  const [landingStatus, setLandingStatus] = useState({
    admission: { open: false, batch_count: 0, session_label: null },
    result: { published: false, session_term_label: null },
  });

  useEffect(() => {
    let cancelled = false;

    fetchLandingStatus()
      .then((res) => {
        if (!cancelled && res?.data) {
          setLandingStatus(res.data);
        }
      })
      .catch(() => {
        // Leave the safe "closed/not out" default in place on failure.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // A prospective/existing parent checking a result or an admission
  // status doesn't have a session yet — send them to the login form and
  // let AuthTenantLogin's existing post-login redirect (location.state.from)
  // land them on the real page once authenticated.
  const goToLoginThenRedirect = (pathname) => {
    setView('login');
    navigate('/login', { state: { from: { pathname } } });
  };

  const admissionOpen = landingStatus.admission?.open ?? false;
  const admissionSessionLabel = landingStatus.admission?.session_label;
  const resultPublished = landingStatus.result?.published ?? false;
  const resultTermLabel = landingStatus.result?.session_term_label;

  const handleAdmissionSubmit = async (values) => {
    if (!values.password) {
      setError('Password is required.');
      return;
    }
    if (values.password !== values.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await guardianApi.admissionParentSignup(values);
      setView('login');
    } catch (err) {
      const data = err.response?.data;
      let msg = 'Registration failed. Please try again.';
      if (data?.errors) msg = Object.values(data.errors).flat().join(' ');
      else if (data?.message) msg = data.message;
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    setView('login');
    setError('');
  };

  return (
    <PageContainer title="School Login" description="Tenant Login page">
      <Grid container spacing={0} sx={{ overflowX: 'hidden', minHeight: '100vh' }}>
        {/* Left panel — brand / marketing side */}
        <Grid
          size={{ xs: 12, sm: 12, lg: 7, xl: 8 }}
          sx={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            minHeight: '100vh',
            overflow: 'hidden',
            bgcolor: 'background.default',
          }}
        >
          <HeroBackdrop />

          <Box
            position="relative"
            sx={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              px: { xs: 2.5, sm: 4 },
              py: { xs: 4, lg: 0 },
            }}
          >
            <Box sx={{ maxWidth: 1100, width: '100%', mx: 'auto' }}>
              <Box sx={{ mb: { xs: 3, sm: 4.5 }, textAlign: { xs: 'center', lg: 'left' } }}>
                <Typography
                  sx={{
                    fontSize: { xs: 26, sm: 36 },
                    fontWeight: 800,
                    color: 'text.primary',
                    letterSpacing: '-0.02em',
                    lineHeight: 1.1,
                  }}
                >
                  {schoolName ? `Welcome to ${schoolName}` : 'Welcome to your school portal'}
                </Typography>
                <Typography
                  sx={{ fontSize: { xs: 14, sm: 17 }, color: 'text.secondary', mt: 1.25 }}
                >
                  Admissions, results, and your school dashboard — all in one place.
                </Typography>
              </Box>

              <Grid container spacing={2.5} sx={{ justifyContent: 'center' }}>
                <Grid item xs={12} sm={6} md={4}>
                  <StatusCard
                    themeKey="admission"
                    eyebrow={`${admissionSessionLabel || '2026/2027'} Admission`}
                    headline={admissionOpen ? 'NOW OPEN' : 'CLOSED'}
                    disabled={!admissionOpen}
                    buttonLabel="Apply Now"
                    onClick={() => setView('apply')}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={4}>
                  <StatusCard
                    themeKey="result"
                    eyebrow={`${resultPublished && resultTermLabel ? resultTermLabel : '2026/2027'} Result`}
                    headline={resultPublished ? 'IS OUT' : 'NOT OUT YET'}
                    disabled={!resultPublished}
                    buttonLabel="Check Result"
                    onClick={() => goToLoginThenRedirect('/result-reportcard')}
                  />
                </Grid>

                <Grid item xs={12} sm={6} md={4}>
                  <StatusCard
                    themeKey="status"
                    eyebrow="Check Admission"
                    headline="STATUS"
                    buttonLabel="Check Admission"
                    onClick={() => goToLoginThenRedirect('/admission_manager/my_applications')}
                  />
                </Grid>
              </Grid>

              <Box sx={{ display: { xs: 'none', lg: 'flex' }, justifyContent: 'center', mt: 5 }}>
                <img
                  src={img1}
                  alt=""
                  style={{ width: '100%', maxWidth: '420px', opacity: 0.92 }}
                />
              </Box>
            </Box>
          </Box>
        </Grid>

        {/* Right panel — auth form */}
        <Grid
          size={{ xs: 12, sm: 12, lg: 5, xl: 4 }}
          sx={{
            position: 'relative',
            minHeight: '100vh',
            maxHeight: { xs: 'none', lg: '100vh' },
            overflowY: 'auto',
            overflowX: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            bgcolor: 'background.paper',
            borderLeft: { xs: 'none', lg: '1px solid' },
            borderColor: 'divider',
          }}
        >
          {/* A quiet echo of the left panel's atmosphere so the seam
              between panels doesn't feel like two unrelated pages. */}
          <Box
            sx={{
              position: 'absolute',
              top: -120,
              right: -140,
              width: 320,
              height: 320,
              borderRadius: '50%',
              background: (t) =>
                t.palette.mode === 'dark'
                  ? 'radial-gradient(circle, rgba(79,70,229,0.14), transparent 70%)'
                  : 'radial-gradient(circle, rgba(79,70,229,0.08), transparent 70%)',
              filter: 'blur(10px)',
              pointerEvents: 'none',
            }}
          />

          <Box
            sx={{
              position: 'relative',
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              px: { xs: 2.5, sm: 4 },
              py: { xs: 5, sm: 6 },
            }}
          >
            {view === 'login' && (
              <AuthCard>
                <AuthTenantLogin
                  title="Institution Portal"
                  onCreateAccount={() => setView('apply')}
                  onForgotPassword={() => setView('forgot-password')}
                />
              </AuthCard>
            )}

            {view === 'apply' && (
              // Wider than the other auth views — ParentForm lays its
              // fields out two-per-row above the `sm` viewport breakpoint
              // (a plain MUI breakpoint, not container-width-aware), so
              // squeezing it into the same ~460px card as a 2-field login
              // form crushed every field to ~190px. Elsewhere in the app
              // this same form already renders in a wide modal/page — this
              // just gives it equivalent room here too.
              <AuthCard maxWidth={720}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: '12px',
                      bgcolor: 'primary.light',
                      color: 'primary.main',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <PersonAddAlt1Icon fontSize="small" />
                  </Box>
                  <Box>
                    <Typography variant="h5" fontWeight={700}>
                      Create Parent Account
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Fill in your details to create an account and apply for admission.
                    </Typography>
                  </Box>
                </Box>

                {error && (
                  <Alert severity="error" sx={{ mt: 2.5, mb: 1 }}>
                    {error}
                  </Alert>
                )}

                <Box sx={{ mt: 2.5 }}>
                  <ParentForm
                    onSubmit={handleAdmissionSubmit}
                    onCancel={handleBackToLogin}
                    isLoading={loading}
                    submitText="Create Account"
                    cancelLabel="← Back to Login"
                    showConfirmPassword
                    hideWardLink
                  />
                </Box>
              </AuthCard>
            )}

            {view === 'forgot-password' && (
              <AuthCard>
                <Typography variant="h5" fontWeight={700} mb={1}>
                  Forgot your password?
                </Typography>

                <Typography color="textSecondary" variant="subtitle2" fontWeight="400" mt={2}>
                  Please enter the email address associated with your account and we will email
                  you a link to reset your password.
                </Typography>

                <AuthForgotPassword
                  onBackToLogin={handleBackToLogin}
                  onSuccess={(email) => {
                    setResetEmail(email);
                    setView('verify-otp');
                  }}
                />
              </AuthCard>
            )}

            {view === 'verify-otp' && (
              <AuthCard>
                <Typography variant="h5" fontWeight={700} mb={1}>
                  Verify OTP
                </Typography>

                <Typography color="textSecondary" variant="subtitle2" fontWeight="400" mt={2}>
                  Enter the OTP sent to your email to verify your identity.
                </Typography>

                <AuthVerifyOtp
                  emailProp={resetEmail}
                  onSuccess={(email, token) => {
                    setResetEmail(email);
                    setResetToken(token);
                    setView('reset-password');
                  }}
                />

                <Box mt={3}>
                  <Button
                    variant="text"
                    size="small"
                    fullWidth
                    onClick={handleBackToLogin}
                    sx={{ color: 'text.secondary', textTransform: 'none' }}
                  >
                    ← Back to Login
                  </Button>
                </Box>
              </AuthCard>
            )}

            {view === 'reset-password' && (
              <AuthCard>
                <Typography variant="h5" fontWeight={700} mb={1}>
                  Reset Password
                </Typography>

                <Typography color="textSecondary" variant="subtitle2" fontWeight="400" mt={2}>
                  Enter your new password below.
                </Typography>

                <AuthResetPassword
                  emailProp={resetEmail}
                  tokenProp={resetToken}
                  onSuccess={() => {
                    setView('login');
                  }}
                />

                <Box mt={3}>
                  <Button
                    variant="text"
                    size="small"
                    fullWidth
                    onClick={handleBackToLogin}
                    sx={{ color: 'text.secondary', textTransform: 'none' }}
                  >
                    ← Back to Login
                  </Button>
                </Box>
              </AuthCard>
            )}
          </Box>

          <Box
            sx={{
              position: 'relative',
              pb: 3,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
            }}
          >
            <Typography variant="caption" color="text.secondary">
              Powered by
            </Typography>
            <Box
              component="img"
              src={EduTAMSLogo}
              alt="EduTAMS"
              sx={{ height: 24, objectFit: 'contain', borderRadius: '4px' }}
            />
          </Box>
        </Grid>
      </Grid>
    </PageContainer>
  );
};

export default TenantLogin;
