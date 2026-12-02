import React, { useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Button, useTheme } from '@mui/material';
import { IconShieldCheck, IconArrowLeft, IconLogout } from '@tabler/icons-react';
import { TenantAuthContext } from '@/context/TenantContext/auth';

// ── Keyframes ────────────────────────────────────────────────────────────────
const keyframes = {
  '@keyframes fadeUp': {
    from: { opacity: 0, transform: 'translateY(28px)' },
    to: { opacity: 1, transform: 'translateY(0)' },
  },
  '@keyframes scaleIn': {
    from: { opacity: 0, transform: 'scale(0.7)' },
    to: { opacity: 1, transform: 'scale(1)' },
  },
  '@keyframes ripple': {
    '0%': { transform: 'scale(0.85)', opacity: 0.6 },
    '100%': { transform: 'scale(1.6)', opacity: 0 },
  },
  '@keyframes fadeIn': {
    from: { opacity: 0 },
    to: { opacity: 1 },
  },
  '@keyframes pulse': {
    '0%, 100%': { opacity: 1 },
    '50%': { opacity: 0.35 },
  },
};

const anim = (name, duration = '0.6s', delay = '0s') =>
  `${name} ${duration} cubic-bezier(0.22,1,0.36,1) ${delay} both`;

const CompleteSetup = () => {
  const navigate = useNavigate();
  const { tenantInfo, refreshTenantInfo, logout } = useContext(TenantAuthContext);
  const theme = useTheme();
  const primary = theme.palette.primary.main;

  const status = tenantInfo?.onboarding_status || 'pending';
  const isApproved = status === 'approved';

  const schoolName = tenantInfo?.tenant_name || tenantInfo?.name || 'Your School';

  useEffect(() => {
    refreshTenantInfo();
  }, []); // ← runs once on mount

  // Poll every 15s while waiting for approval
  // SetupRedirectHandler will auto-navigate to '/dashboard' once approved
  useEffect(() => {
    if (isApproved) return;
    const interval = setInterval(refreshTenantInfo, 15000);
    return () => clearInterval(interval);
  }, [isApproved, refreshTenantInfo]);

  // Once tenantInfo updates to 'approved', SetupRedirectHandler
  // will see hasSeenWelcome is not set → navigate to /complete-setup
  // which they're already on → so the page just re-renders showing
  // "Welcome! Continue to Dashboard"

  const handleContinue = () => {
    navigate('/dashboard');
  };

  const handleBack = () => navigate('/school-profile?stage=1&edit=true'); // or stage=1

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <Box
      sx={{
        ...keyframes,
        width: '100vw',
        height: '100vh',
        display: 'flex',
        overflow: 'hidden',
        m: 0,
        p: 0,
      }}
    >
      <Box
        sx={{
          width: '60%',
          flexShrink: 0,
          bgcolor: 'primary.main',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          px: 6,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Ripple rings behind icon */}
        {[0, 1].map((i) => (
          <Box
            key={i}
            sx={{
              position: 'absolute',
              width: 220,
              height: 220,
              borderRadius: '50% !important',
              border: '1.5px solid rgba(255,255,255,0.18)',
              animation: `ripple 3.5s ease-out ${i * 1.4}s infinite`,
              pointerEvents: 'none',
            }}
          />
        ))}

        <Box
          sx={{
            width: 120,
            height: 120,
            borderRadius: '50% !important',
            bgcolor: 'rgba(255,255,255,0.15)',
            border: '2px solid rgba(255,255,255,0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 4,
            animation: anim('scaleIn', '0.7s', '0.1s'),
            position: 'relative',
            zIndex: 1,
          }}
        >
          <IconShieldCheck size={56} color="#fff" strokeWidth={1.5} />
        </Box>

        <Typography
          sx={{
            color: '#fff',
            fontSize: { xs: 18, md: 22 },
            fontWeight: 800,
            textAlign: 'center',
            lineHeight: 1.4,
            maxWidth: 380,
            mb: 4,
            animation: anim('fadeUp', '0.6s', '0.3s'),
            position: 'relative',
            zIndex: 1,
          }}
        >
          {isApproved ? `Welcome back, ${schoolName}!` : `Congratulations ${schoolName}!`}
          <br />
          {isApproved
            ? 'Your school has been approved.'
            : "You've successfully completed your school setup."}
        </Typography>

        <Box sx={{ display: 'flex', gap: 2 }}>
          {!isApproved && (
            <Button variant="outlined" size="small" onClick={handleBack} startIcon={<IconArrowLeft />}
              sx={{ color: '#fff', borderColor: 'rgba(205, 218, 217, 0.5)' }}
            >
              Review / Edit Setup
            </Button>
          )}

          <Button
            variant="contained"
            size="small"
            onClick={handleContinue}
            disabled={!isApproved}
            sx={{
              bgcolor: '#fff',
              color: 'primary.main',
              fontWeight: 700,
              px: 4,
              py: 1.25,
              borderRadius: '10px !important',
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              '&.Mui-disabled': {
                bgcolor: 'rgba(255,255,255,0.75)',
                color: 'primary.main',
              },
            }}
          >
            {!isApproved && (
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50% !important',
                  bgcolor: 'primary.main',
                  animation: 'pulse 1.6s ease-in-out infinite',
                }}
              />
            )}
            {isApproved ? 'Continue to Dashboard' : 'Waiting for Approval'}
          </Button>
        </Box>

        <Button variant="contained" size="small" onClick={handleLogout} startIcon={<IconLogout />}
          sx={{
            mt: 3,
            textTransform: 'none',
            '&:hover': {
              color: '#fff',
            },
            position: 'relative',
            zIndex: 1,
          }}
        >
          Log out
        </Button>
      </Box>

      <Box sx={{ flex: 1, bgcolor: 'background.default', color: 'text.primary', p: { xs: 4, md: 6 } }}>
        {isApproved ? (
          <Typography sx={{ fontSize: 18, lineHeight: 1.7 }}>
            Your school is now fully active. You can start using all features.
          </Typography>
        ) : (
          <>
            <Typography sx={{ fontSize: 18, lineHeight: 1.7, mb: 3 }}>
              A support agent will review your configuration to ensure everything is in order and
              will contact you shortly.
            </Typography>
            <Typography sx={{ fontSize: 18, lineHeight: 1.7, mb: 3 }}>
              Thank you for choosing <strong>EduTAMS</strong>.
            </Typography>
            <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
              This page updates automatically once you're approved — no need to refresh.
            </Typography>
          </>
        )}
      </Box>
    </Box>
  );
};

export default CompleteSetup;
