import React, { useContext, useState } from 'react';
import { Grid, CardContent, Typography, Stack, Box, Paper, Alert, Button, CircularProgress } from '@mui/material';
import { useFormik } from 'formik';
import * as yup from 'yup';
import { IconPalette, IconCheck } from '@tabler/icons-react';
import BlankCard from '@/components/shared/BlankCard';
import { useAuth } from '@/hooks/useAuth';
import { useNotification } from '@/hooks/useNotification';
import { CustomizerContext } from '@/context/CustomizerContext';
import agentApi from '@/api/landlord/organizations/agent';
import ColorSchemeSelector from '@/components/landlord/add-agent/components/ColorSchemeSelector';

/** Read-only swatch of the organization's current color — header on top, primary on bottom. */
const CurrentSchemeSwatch = ({ header, primary, size = 64 }) => {
  const fallback = '#cbd5e1';
  return (
    <Box
      sx={{
        width: size,
        height: size,
        borderRadius: '16px',
        overflow: 'hidden',
        position: 'relative',
        boxShadow: '0 2px 10px rgba(0,0,0,0.18)',
        flexShrink: 0,
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '50%',
          bgcolor: header || fallback,
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          top: '50%',
          left: 0,
          right: 0,
          bottom: 0,
          bgcolor: primary || fallback,
        }}
      />
    </Box>
  );
};

const validationSchema = yup.object({
  primaryColor: yup.string().required('Primary color is required'),
  headerColor: yup.string().nullable(),
});

/**
 * Every agent can see their own organization's color scheme here. Only a
 * level-1 (root) user can actually change it from this tab — any other
 * access level sees it strictly read-only, matching the "Change Color
 * Scheme" action's own level-1 gate on the /organization page.
 */
const AgentColorSchemeTab = () => {
  const { user, updateUser } = useAuth();
  const notify = useNotification();
  const { setPrimaryColor, setSchoolColors } = useContext(CustomizerContext);

  const accessLevel = user?.organization?.access_level ?? 1;
  const canEdit = accessLevel === 1;

  const primaryColor = user?.organization?.primary_color || null;
  const headerColor = user?.organization?.header_color || null;

  const [isSaving, setIsSaving] = useState(false);

  const formik = useFormik({
    initialValues: {
      primaryColor: primaryColor || '#1976d2',
      headerColor: headerColor || primaryColor || '#1976d2',
    },
    validationSchema,
    enableReinitialize: true,
    onSubmit: async (values) => {
      setIsSaving(true);
      try {
        const response = await agentApi.update(user.organization.id, {
          primary_color: values.primaryColor,
          header_color: values.headerColor,
        });

        if (response.status === true) {
          notify.success('Color scheme updated successfully!');
          setPrimaryColor(values.primaryColor);
          setSchoolColors({ header: values.headerColor });
          if (typeof updateUser === 'function') {
            updateUser((prev) => ({
              ...prev,
              organization: {
                ...prev.organization,
                primary_color: values.primaryColor,
                header_color: values.headerColor,
              },
            }));
          }
        } else {
          notify.error('Failed to update color scheme.');
        }
      } catch (err) {
        notify.error(err?.response?.data?.message || 'Failed to update color scheme.');
      } finally {
        setIsSaving(false);
      }
    },
  });

  return (
    <Grid container spacing={3}>
      <Grid size={12}>
        <BlankCard>
          <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
            <Stack direction="row" spacing={2} alignItems="center" mb={3}>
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
                }}
              >
                <IconPalette size={24} />
              </Box>
              <Box>
                <Typography variant="h5" fontWeight={700}>
                  Agent Color Scheme
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  The header background and primary color used across your dashboard and every
                  school under your organization
                </Typography>
              </Box>
            </Stack>

            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: '14px',
                bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'grey.800' : 'grey.50'),
                border: '1px solid',
                borderColor: (theme) => (theme.palette.mode === 'dark' ? 'grey.700' : 'grey.200'),
              }}
            >
              <Stack direction="row" spacing={2.5} alignItems="center" mb={canEdit ? 3 : 0}>
                <CurrentSchemeSwatch header={headerColor} primary={primaryColor} />
                <Box>
                  <Typography variant="subtitle1" fontWeight={700}>
                    Current Colors
                  </Typography>
                  <Typography variant="body2" color="textSecondary" sx={{ fontFamily: 'monospace' }}>
                    Header: {headerColor ? headerColor.toUpperCase() : 'Default'}
                  </Typography>
                  <Typography variant="body2" color="textSecondary" sx={{ fontFamily: 'monospace' }}>
                    Primary: {primaryColor ? primaryColor.toUpperCase() : 'Default'}
                  </Typography>
                </Box>
              </Stack>

              {canEdit && (
                <Box component="form" onSubmit={formik.handleSubmit}>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <ColorSchemeSelector formik={formik} field="headerColor" label="Header Color" />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <ColorSchemeSelector formik={formik} field="primaryColor" label="Primary Color" />
                    </Grid>
                  </Grid>
                  <Stack direction="row" justifyContent="flex-end" mt={2.5}>
                    <Button
                      variant="contained"
                      size="small"
                      color="primary"
                      type="submit"
                      disabled={isSaving}
                      startIcon={
                        isSaving ? <CircularProgress size={14} color="inherit" /> : <IconCheck size={16} />
                      }
                      sx={{ borderRadius: '8px', textTransform: 'none', px: 2 }}
                    >
                      {isSaving ? 'Saving...' : 'Save Color Scheme'}
                    </Button>
                  </Stack>
                </Box>
              )}
            </Paper>

            {!canEdit && (
              <Alert severity="info" sx={{ mt: 2.5, borderRadius: '12px', fontSize: '13px' }}>
                This color is managed by your platform administrator and can't be changed from
                here.
              </Alert>
            )}
          </CardContent>
        </BlankCard>
      </Grid>
    </Grid>
  );
};

export default AgentColorSchemeTab;
