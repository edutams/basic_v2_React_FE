import { useState } from 'react';
import {
  Box,
  Typography,
  FormGroup,
  FormControlLabel,
  Button,
  Stack,
  Alert,
  CircularProgress,
  Divider,
} from '@mui/material';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { alpha } from '@mui/material/styles';

import CustomCheckbox from '@/components/forms/theme-elements/CustomCheckbox';
import CustomTextField from '@/components/forms/theme-elements/CustomTextField';
import CustomFormLabel from '@/components/forms/theme-elements/CustomFormLabel';
import { useTenantAuth } from '@/hooks/useTenantAuth';
import { useNotification } from '@/hooks/useNotification';
import { Avatar } from '@mui/material';
import { IconSchool } from '@tabler/icons-react';

const AuthTenantLogin = ({ title, subtitle, subtext, onCreateAccount, onForgotPassword }) => {
  const [formData, setFormData] = useState({
    login: '',
    password: '',
    // Was previously a disconnected `defaultChecked` on the checkbox itself
    // (visually on, but never actually read) — defaulting here instead so
    // the checked state and the value actually sent to `login()` agree.
    rememberMe: true,
  });
  const [formErrors, setFormErrors] = useState({});

  const { login, isLoading, error, clearError, tenantInfo } = useTenantAuth();
  const schoolName = tenantInfo?.school_name || tenantInfo?.name || tenantInfo?.tenant_name || '';
  const schoolLogo = tenantInfo?.logo_url || tenantInfo?.logo || null;
  const navigate = useNavigate();
  const location = useLocation();
  const successMessage = location.state?.message;
  const notify = useNotification();

  // After login, always land on a /dashboard-prefixed URL — never the bare
  // root. Other protected pages (class-ledger, etc.) still return as before.
  const from = location.state?.from?.pathname;
  const redirectTo = !from || from === '/' ? '/dashboard' : from;

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    if (formErrors[name]) {
      setFormErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.login.trim()) {
      errors.login = 'login is required';
    }
    if (!formData.password.trim()) {
      errors.password = 'Password is required';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    clearError();

    const result = await login({
      login: formData.login,
      password: formData.password,
      remember: formData.rememberMe,
    });

    if (result.success) {
      notify.success('Login successful!', 'Welcome back');
      navigate(redirectTo, { replace: true });
    } else {
      notify.error(result.error || 'Login failed', 'Authentication Error');
    }
  };

  // Local-only input polish — kept scoped to this login form via a single
  // sx object rather than touching CustomTextField itself, which is a
  // shared component used across the entire app.
  const inputSx = {
    '& .MuiOutlinedInput-root': {
      borderRadius: '12px',
      bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.015)'),
      transition: 'box-shadow 150ms ease, border-color 150ms ease',
      '&.Mui-focused': {
        boxShadow: (t) => `0 0 0 3px ${alpha(t.palette.primary.main, 0.16)}`,
      },
    },
    '& .MuiOutlinedInput-input': { py: 1.4 },
  };

  return (
    <>
      {title ? (
        <Box mb={3} textAlign="center">
          {/* School logo */}
          <Box display="flex" justifyContent="center" mb={2}>
            <Avatar
              src={schoolLogo || undefined}
              alt={schoolName || 'School Logo'}
              variant="rounded"
              sx={{
                width: 76,
                height: 76,
                borderRadius: '18px',
                bgcolor: schoolLogo ? 'transparent' : 'grey.100',
                border: '1px solid',
                borderColor: 'divider',
                boxShadow: (t) =>
                  t.palette.mode === 'dark'
                    ? '0 8px 24px rgba(0,0,0,0.4)'
                    : '0 8px 24px rgba(15,23,42,0.1)',
              }}
            >
              {!schoolLogo && <IconSchool size={40} color="#9e9e9e" />}
            </Avatar>
          </Box>

          {schoolName && (
            <Typography fontWeight={800} variant="h4" sx={{ letterSpacing: '-0.01em' }}>
              {schoolName}
            </Typography>
          )}
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Sign in to continue to your dashboard
          </Typography>
        </Box>
      ) : null}

      {subtext}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {successMessage && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {successMessage}
        </Alert>
      )}
      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={2.25}>
          <Box>
            <CustomFormLabel htmlFor="login">Email/Phone No</CustomFormLabel>
            <CustomTextField
              id="login"
              name="login"
              fullWidth
              value={formData.login}
              onChange={handleInputChange}
              error={!!formErrors.login}
              helperText={formErrors.login}
              disabled={isLoading}
              sx={inputSx}
            />
          </Box>
          <Box>
            <CustomFormLabel htmlFor="password">Password</CustomFormLabel>
            <CustomTextField
              id="password"
              name="password"
              type="password"
              fullWidth
              value={formData.password}
              onChange={handleInputChange}
              error={!!formErrors.password}
              helperText={formErrors.password}
              disabled={isLoading}
              sx={inputSx}
            />
          </Box>
          <Stack justifyContent="space-between" direction="row" alignItems="center">
            <FormGroup>
              <FormControlLabel
                control={
                  <CustomCheckbox
                    name="rememberMe"
                    checked={formData.rememberMe}
                    onChange={handleInputChange}
                    disabled={isLoading}
                  />
                }
                label="Remember this Device"
              />
            </FormGroup>
            <Typography
              {...(onForgotPassword
                ? { component: 'button', onClick: onForgotPassword, type: 'button' }
                : { component: Link, to: '/forgot_password' })}
              fontWeight="500"
              sx={{
                textDecoration: 'none',
                color: 'primary.main',
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontSize: 'inherit',
              }}
            >
              Forgot Password?
            </Typography>
          </Stack>
        </Stack>
        <Box mt={3}>
          <Button
            variant="contained"
            color="primary"
            fullWidth
            type="submit"
            disabled={isLoading}
            startIcon={isLoading ? <CircularProgress size={16} color="inherit" /> : null}
            sx={{
              borderRadius: '12px',
              py: 1.3,
              textTransform: 'none',
              fontWeight: 700,
              fontSize: 15,
              boxShadow: (t) => `0 10px 24px ${alpha(t.palette.primary.main, 0.32)}`,
              transition: 'transform 150ms ease, box-shadow 150ms ease',
              '&:hover': {
                transform: 'translateY(-1px)',
                boxShadow: (t) => `0 14px 28px ${alpha(t.palette.primary.main, 0.42)}`,
              },
            }}
          >
            {isLoading ? 'Signing In...' : 'Login to Dashboard'}
          </Button>
        </Box>

        <Divider sx={{ my: 2.5 }}>
          <Typography variant="caption" color="text.secondary">
            New here?
          </Typography>
        </Divider>

        <Button
          variant="outlined"
          {...(onCreateAccount
            ? { onClick: onCreateAccount }
            : { component: Link, to: '/admission/apply' })}
          fullWidth
          color="primary"
          disabled={isLoading}
          sx={{ borderRadius: '12px', py: 1.2, textTransform: 'none', fontWeight: 600 }}
        >
          Create Parent Account
        </Button>
      </Box>

      {subtitle}
    </>
  );
};

export default AuthTenantLogin;
