import React, { useState } from 'react';
import { Box, Button, Alert, CircularProgress, Stack } from '@mui/material';
import { Link, useNavigate } from 'react-router-dom';
import api from '@/api/landlord/landlord_api';

import CustomTextField from '@/components/forms/theme-elements/CustomTextField';
import CustomFormLabel from '@/components/forms/theme-elements/CustomFormLabel';

const AuthForgotPassword = ({ loginPath = '/agent/login', verifyOtpPath = '/agent/verify_otp', onBackToLogin, onSuccess }) => {
  const resolvedLoginPath = loginPath;
  const resolvedVerifyOtpPath = verifyOtpPath;

  const apiEndpoint = '/v1/landlord/auth/forgot_password';
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    setError('');

    try {
      const res = await api.post(apiEndpoint, { email });

      setMessage(res.data.message || 'Reset link sent to your email!');

      if (onSuccess) {
        onSuccess(email);
      } else {
        navigate(`${resolvedVerifyOtpPath}?email=${encodeURIComponent(email)}`, {
          replace: true,
          state: {
            message: 'Reset link sent to your email. Please verify your OTP.',
          },
        });
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send reset link');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ mt: 3 }}>
      {message && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {message}
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Stack mt={4} spacing={2}>
        <CustomFormLabel htmlFor="reset-email">Email Address</CustomFormLabel>

        <CustomTextField
          id="reset-email"
          fullWidth
          label="Email Address"
          value={email}
          size="small"
          onChange={(e) => setEmail(e.target.value)}
          required
          type="email"
          sx={{ mb: 3 }}
        />

        <Button variant="contained" size="small" fullWidth type="submit" disabled={loading} startIcon={loading ? <CircularProgress /> : null}
        >
          {loading ? 'Sending...' : 'Send Reset Link'}
        </Button>

        <Box mt={2} textAlign="center">
          <Button variant="contained" size="small" {...(onBackToLogin ? { onClick: onBackToLogin } : { component: Link, to: resolvedLoginPath })} fullWidth>
            Back to Login
          </Button>
        </Box>
      </Stack>
    </Box>
  );
};

export default AuthForgotPassword;
