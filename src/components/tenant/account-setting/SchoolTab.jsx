import React, { useState, useEffect, useContext } from 'react';
import {
  Grid,
  CardContent,
  Typography,
  Button,
  Stack,
  Box,
  Avatar,
  CircularProgress,
  Paper,
  Divider,
  Alert,
} from '@mui/material';
import { IconSchool, IconUpload, IconCheck } from '@tabler/icons-react';
import BlankCard from '@/components/shared/BlankCard';
import CustomTextField from '@/components/forms/theme-elements/CustomTextField';
import CustomFormLabel from '@/components/forms/theme-elements/CustomFormLabel';
import { getTenantInfo, updateSchoolLogo, updateSchoolInfo, updateColorScheme } from '@/api/tenant/tenant_api';
import { useNotification } from '@/hooks/useNotification';
import { TenantAuthContext } from '@/context/TenantContext/auth';
import SchoolColorSchemeForm from '@/components/shared/SchoolColorSchemeForm';
import { IconPalette } from '@tabler/icons-react';

// Some tenants' `color` column still carries a pre-hex legacy value (e.g. a
// literal "default"/named-color string from before the color-scheme feature
// was hex-only) — loading that straight into editable state would silently
// round-trip it back to the server on save and get rejected by the backend's
// hex-format validation, even for regions the user never touched. Treat
// anything that isn't a real 6-digit hex as "no override" (falls back to
// Default) instead.
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const asHexColor = (value) => (typeof value === 'string' && HEX_COLOR_RE.test(value) ? value : null);

/** Compact "current scheme at a glance" swatch — header as a top strip,
 * sidebar/body as the left/right halves beneath it. Falls back to a neutral
 * gray for any region still on "Default" so the icon never looks broken
 * before a school has picked anything. */
const CurrentSchemeSwatch = ({ header, sidebar, body, size = 56 }) => {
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
      {/* `.MuiBox-root` carries a global `border-radius` (see Components.jsx's
          MuiCssBaseline override) — without flattening it here, each strip
          rounds its own corners independently instead of butting flush
          against its neighbors, which is what actually produced the blobby
          overlapping-pill look rather than a clean split square. */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '30%',
          bgcolor: header || fallback,
          borderRadius: 0,
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          top: '30%',
          left: 0,
          bottom: 0,
          width: '50%',
          bgcolor: sidebar || fallback,
          borderRadius: 0,
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          top: '30%',
          right: 0,
          bottom: 0,
          width: '50%',
          bgcolor: body || fallback,
          borderRadius: 0,
        }}
      />
    </Box>
  );
};

const initialsFrom = (name) =>
  (name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || 'S';

/**
 * School-wide info a school_admin/school_owner/school_head can update
 * themselves — logo, name, address, contact email/phone. Deliberately
 * does not expose tenant_short_name ("Tenant ID"): the landlord uses it
 * to resolve which database this tenant even is, so it stays read-only
 * here, shown only for reference.
 */
const SchoolTab = () => {
  const notify = useNotification();
  const { fetchTenantOnboardingInfo, tenantInfo } = useContext(TenantAuthContext);

  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [logoFile, setLogoFile] = useState(null);
  const [isLogoSaving, setIsLogoSaving] = useState(false);
  const [isInfoSaving, setIsInfoSaving] = useState(false);
  const [colorScheme, setColorScheme] = useState({ header: null, sidebar: null, body: null });
  const [isColorSaving, setIsColorSaving] = useState(false);

  const [formData, setFormData] = useState({
    tenant_name: '',
    address: '',
    tenant_email: '',
    phone: '',
  });

  const applyTenant = (data) => {
    setTenant(data);
    setFormData({
      tenant_name: data?.tenant_name || '',
      address: data?.address || '',
      tenant_email: data?.tenant_email || '',
      phone: data?.administrator_info?.school_spa?.admin_phone || '',
    });
    setColorScheme({
      header: asHexColor(data?.color?.headcolor),
      sidebar: asHexColor(data?.color?.sidecolor),
      body: asHexColor(data?.color?.bodycolor),
    });
  };

  const handleColorChange = (region, hex) => {
    setColorScheme((prev) => ({ ...prev, [region]: hex }));
  };

  const handleColorSubmit = async () => {
    setIsColorSaving(true);
    try {
      const result = await updateColorScheme({
        headcolor: colorScheme.header,
        sidecolor: colorScheme.sidebar,
        bodycolor: colorScheme.body,
      });
      notify.success(result.message || 'Color scheme updated successfully!', 'Success');
      setTenant((prev) => ({ ...prev, color: result.data?.color }));
      await fetchTenantOnboardingInfo?.();
    } catch (err) {
      notify.error(err.response?.data?.message || 'Failed to update color scheme', 'Error');
    } finally {
      setIsColorSaving(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    getTenantInfo()
      .then((res) => {
        if (mounted && res?.status) applyTenant(res.data);
      })
      .catch((err) => console.error('Failed to load school info:', err))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file) setLogoFile(file);
  };

  const handleLogoSubmit = async () => {
    if (!logoFile) return;

    setIsLogoSaving(true);
    const payload = new FormData();
    payload.append('school_logo', logoFile);

    try {
      const result = await updateSchoolLogo(payload);
      notify.success(result.message || 'School logo updated successfully!', 'Success');
      setTenant((prev) => ({ ...prev, school_logo: result.data?.school_logo }));
      setLogoFile(null);
      await fetchTenantOnboardingInfo?.();
    } catch (err) {
      notify.error(err.response?.data?.message || 'Failed to update school logo', 'Error');
    } finally {
      setIsLogoSaving(false);
    }
  };

  const handleInfoSubmit = async (e) => {
    e.preventDefault();
    setIsInfoSaving(true);

    try {
      const result = await updateSchoolInfo(formData);
      notify.success(result.message || 'School info updated successfully!', 'Success');
      applyTenant({ ...tenant, ...result.data });
      await fetchTenantOnboardingInfo?.();
    } catch (err) {
      notify.error(err.response?.data?.message || 'Failed to update school info', 'Error');
    } finally {
      setIsInfoSaving(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={6}>
        <CircularProgress />
      </Box>
    );
  }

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
                <IconSchool size={24} />
              </Box>
              <Box>
                <Typography variant="h5" fontWeight={700}>
                  School Profile
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Update your school's logo and general information
                </Typography>
              </Box>
            </Stack>

            <Divider sx={{ mb: 3 }} />

            <Grid container spacing={3}>
              {/* ── Left column: Logo + General info ── */}
              <Grid size={{ xs: 12, md: 6 }}>
                <Stack spacing={3} sx={{ height: '100%' }}>
                  {/* Logo */}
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
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} alignItems="center">
                      <Avatar
                        key={logoFile ? 'preview' : tenant?.school_logo}
                        src={logoFile ? URL.createObjectURL(logoFile) : tenant?.school_logo || undefined}
                        alt={tenant?.tenant_name}
                        sx={{
                          width: 90,
                          height: 90,
                          boxShadow: '0 4px 14px rgba(0,0,0,0.12)',
                          border: '3px solid #ffffff',
                          fontSize: 28,
                          fontWeight: 700,
                        }}
                      >
                        {!logoFile && !tenant?.school_logo && initialsFrom(tenant?.tenant_name)}
                      </Avatar>
                      <Box sx={{ textAlign: { xs: 'center', sm: 'left' } }}>
                        <Typography variant="subtitle1" fontWeight={700} mb={0.5}>
                          School Logo
                        </Typography>
                        <Typography variant="caption" color="textSecondary" display="block" mb={2}>
                          Allowed formats: JPG, PNG, GIF or SVG. Max size of 2MB.
                        </Typography>
                        <Stack
                          direction="row"
                          spacing={1.5}
                          justifyContent={{ xs: 'center', sm: 'flex-start' }}
                        >
                          <Button
                            variant="contained"
                            size="small"
                            color="primary"
                            component="label"
                            startIcon={<IconUpload size={16} />}
                            sx={{ borderRadius: '8px', textTransform: 'none', px: 2 }}
                          >
                            Upload Logo
                            <input hidden accept="image/*" type="file" onChange={handleLogoChange} />
                          </Button>
                          {logoFile && (
                            <Button
                              variant="contained"
                              size="small"
                              color="success"
                              type="button"
                              onClick={handleLogoSubmit}
                              disabled={isLogoSaving}
                              startIcon={
                                isLogoSaving ? (
                                  <CircularProgress size={14} color="inherit" />
                                ) : (
                                  <IconCheck size={16} />
                                )
                              }
                              sx={{ borderRadius: '8px', textTransform: 'none', px: 2 }}
                            >
                              {isLogoSaving ? 'Saving...' : 'Save Logo'}
                            </Button>
                          )}
                        </Stack>
                      </Box>
                    </Stack>
                  </Paper>

                  {/* General info */}
                  <Box component="form" onSubmit={handleInfoSubmit}>
                    <Box mb={2}>
                      <CustomFormLabel htmlFor="tenant_short_name">Tenant ID</CustomFormLabel>
                      <CustomTextField
                        id="tenant_short_name"
                        value={tenant?.tenant_short_name || ''}
                        fullWidth
                        disabled
                      />
                      <Typography
                        variant="caption"
                        sx={{
                          color: (theme) => theme.palette.warning.main,
                          fontWeight: 700,
                          fontSize: 16,
                        }}
                      >
                        Used by the system to identify your school's database — this can't be
                        changed here. Contact support if it needs to change.
                      </Typography>
                    </Box>

                    <Box mb={2}>
                      <CustomFormLabel htmlFor="tenant_name">School Name</CustomFormLabel>
                      <CustomTextField
                        id="tenant_name"
                        name="tenant_name"
                        value={formData.tenant_name}
                        onChange={handleChange}
                        fullWidth
                        required
                        placeholder="Enter school name"
                      />
                    </Box>

                    <Grid container spacing={2}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <CustomFormLabel htmlFor="tenant_email">Contact Email</CustomFormLabel>
                        <CustomTextField
                          id="tenant_email"
                          name="tenant_email"
                          type="email"
                          value={formData.tenant_email}
                          onChange={handleChange}
                          fullWidth
                          placeholder="school@example.com"
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <CustomFormLabel htmlFor="phone">Contact Phone</CustomFormLabel>
                        <CustomTextField
                          id="phone"
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          fullWidth
                          placeholder="+234..."
                        />
                      </Grid>
                    </Grid>

                    <Box mt={2}>
                      <CustomFormLabel htmlFor="address">Address</CustomFormLabel>
                      <CustomTextField
                        id="address"
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        fullWidth
                        multiline
                        minRows={2}
                        maxRows={4}
                        placeholder="Enter school address"
                      />
                    </Box>

                    <Alert severity="info" sx={{ mt: 3, borderRadius: '12px', fontSize: '13px' }}>
                      This information appears on payment receipts and other documents shared with
                      parents.
                    </Alert>

                    <Stack direction="row" spacing={2} mt={3} justifyContent="flex-end">
                      <Button
                        variant="outlined"
                        color="primary"
                        disabled={isInfoSaving}
                        sx={{ borderRadius: '8px', textTransform: 'none', px: 3 }}
                        onClick={() => applyTenant(tenant)}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="contained"
                        color="primary"
                        type="submit"
                        disabled={isInfoSaving}
                        startIcon={
                          isInfoSaving ? (
                            <CircularProgress size={16} color="inherit" />
                          ) : (
                            <IconCheck size={18} />
                          )
                        }
                        sx={{ borderRadius: '8px', textTransform: 'none', px: 3.5, py: 1 }}
                      >
                        {isInfoSaving ? 'Saving Changes...' : 'Save Changes'}
                      </Button>
                    </Stack>
                  </Box>
                </Stack>
              </Grid>

              {/* ── Right column: Color Scheme ── */}
              <Grid size={{ xs: 12, md: 6 }}>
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
                  <Stack
                    direction="row"
                    spacing={2}
                    alignItems="center"
                    justifyContent="space-between"
                    mb={2.5}
                  >
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Box
                        sx={{
                          width: 36,
                          height: 36,
                          borderRadius: '10px',
                          bgcolor: 'primary.light',
                          color: 'primary.main',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <IconPalette size={20} />
                      </Box>
                      <Box>
                        <Typography variant="subtitle1" fontWeight={700}>
                          Color Scheme
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          Choose how your school's header, sidebar, and body look. Leave a region
                          on "Default" to use your agent's color instead.
                        </Typography>
                      </Box>
                    </Stack>

                    <Stack alignItems="center" spacing={0.5} sx={{ flexShrink: 0 }}>
                      <Typography
                        variant="caption"
                        fontWeight={700}
                        color="textSecondary"
                        sx={{ whiteSpace: 'nowrap' }}
                      >
                        Current :
                      </Typography>
                      <CurrentSchemeSwatch
                        header={tenantInfo?.colors?.header}
                        sidebar={tenantInfo?.colors?.sidebar}
                        body={tenantInfo?.colors?.body}
                      />
                    </Stack>
                  </Stack>

                  <SchoolColorSchemeForm
                    value={colorScheme}
                    onChange={handleColorChange}
                    effectiveDefaults={{
                      header: tenantInfo?.colors?.header,
                      sidebar: tenantInfo?.colors?.sidebar,
                      body: tenantInfo?.colors?.body,
                    }}
                  />

                  <Stack direction="row" justifyContent="flex-end" mt={2.5}>
                    <Button
                      variant="contained"
                      size="small"
                      color="primary"
                      onClick={handleColorSubmit}
                      disabled={isColorSaving}
                      startIcon={
                        isColorSaving ? (
                          <CircularProgress size={14} color="inherit" />
                        ) : (
                          <IconCheck size={16} />
                        )
                      }
                      sx={{ borderRadius: '8px', textTransform: 'none', px: 2 }}
                    >
                      {isColorSaving ? 'Saving...' : 'Save Color Scheme'}
                    </Button>
                  </Stack>
                </Paper>
              </Grid>
            </Grid>
          </CardContent>
        </BlankCard>
      </Grid>
    </Grid>
  );
};

export default SchoolTab;
