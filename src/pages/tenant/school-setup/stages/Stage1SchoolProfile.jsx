import { useState, useEffect, useContext, useMemo } from 'react';
import { Box, Typography, Link, Chip, Skeleton, useTheme, Button } from '@mui/material';
import { IconUpload, IconPhoto, IconCircleCheck } from '@tabler/icons-react';
import { getTenantInfo } from '@/api/tenant/tenant_api';
import { getFullImageUrl } from '@/helpers/ImageHelper';
import { TenantAuthContext } from '@/context/TenantContext/auth';
import UploadLogoModal from '@/components/tenant/school/UploadLogoModal';
import SetupShell from './SetupShell';
import ParentCard from '@/components/shared/ParentCard';
import ArrowHint from '@/components/shared/ArrowHint';

const AdminCard = ({ admin, index }) => {
  const fields = [
    { label: 'Surname', value: admin.lastName },
    { label: 'First Name', value: admin.firstName },
    { label: 'Other Name', value: admin.otherName },
    { label: 'Phone', value: admin.phone },
    { label: 'Email', value: admin.email },
  ];

  return (
    <Box
      sx={{
        flex: '1 1 200px',
        bgcolor: 'background.paper',
        borderRadius: '12px !important',
        border: '1px solid',
        borderColor: 'divider',
        p: 2.5,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <Box
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.75,
          bgcolor: 'primary.main',
          color: '#fff',
          px: 1.5,
          py: 0.5,
          borderRadius: '20px !important',
          alignSelf: 'flex-start',
          mb: 0.5,
        }}
      >
        <Box
          sx={{
            width: 18,
            height: 18,
            borderRadius: '50% !important',
            bgcolor: 'rgba(255,255,255,0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 10,
            fontWeight: 700,
          }}
        >
          {index + 1}
        </Box>
        <Typography sx={{ fontSize: 12, fontWeight: 600 }}>{admin.title}</Typography>
      </Box>

      {fields.map(({ label, value }) => (
        <Box
          key={label}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            flexWrap: 'wrap',
          }}
        >
          <Typography
            sx={{
              fontSize: 13,
              fontWeight: 700,
              color: 'text.primary',
            }}
          >
            {label}:
          </Typography>

          <Typography
            sx={{
              fontSize: 13,
              color: 'text.secondary',
            }}
          >
            {value || 'N/A'}
          </Typography>
        </Box>
      ))}
    </Box>
  );
};

const Stage1SchoolProfile = ({ onNext, onBack, onSkip }) => {
  const { refreshTenantInfo } = useContext(TenantAuthContext);
  const theme = useTheme();
  const primary = theme.palette.primary.main;

  const [tenantData, setTenantData] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [logo, setLogo] = useState(null);
  const [saving, setSaving] = useState(false);
  const [logoModalOpen, setLogoModalOpen] = useState(false);

  useEffect(() => {
    getTenantInfo()
      .then((res) => {
        const d = res.data;

        let schoolType = d.school_type;
        if (typeof schoolType === 'string') {
          try {
            schoolType = JSON.parse(schoolType);
          } catch {
            /* keep as string */
          }
        }
        const schoolTypeLabel = Array.isArray(schoolType)
          ? schoolType.map((t) => String(t).replace(/-/g, ' ')).join(', ')
          : schoolType
            ? String(schoolType).replace(/-/g, ' ')
            : '';

        setTenantData({
          name: d.tenant_name || '',
          shortName: d.tenant_short_name || '',
          address: d.address || '',
          schoolType: schoolTypeLabel,
        });

        setLogo(getFullImageUrl(d.school_logo));

        setAdmins([
          {
            title: 'School Owner Detail',
            lastName: d.administrator_info?.school_owner?.school_owner_last_name || '',
            firstName: d.administrator_info?.school_owner?.school_owner_first_name || '',
            otherName: d.administrator_info?.school_owner?.school_owner_middle_name || '',
            phone: d.administrator_info?.school_owner?.school_owner_phone || '',
            email: d.administrator_info?.school_owner?.school_owner_email || '',
          },
          {
            title: 'School Head Detail',
            lastName: d.administrator_info?.school_head?.school_head_last_name || '',
            firstName: d.administrator_info?.school_head?.school_head_first_name || '',
            otherName: d.administrator_info?.school_head?.school_head_middle_name || '',
            phone: d.administrator_info?.school_head?.school_head_phone || '',
            email: d.administrator_info?.school_head?.school_head_email || '',
          },
          {
            title: 'Portal Admin',
            lastName: d.administrator_info?.school_spa?.admin_last_name || '',
            firstName: d.administrator_info?.school_spa?.admin_first_name || '',
            otherName: d.administrator_info?.school_spa?.admin_middle_name || '',
            phone: d.administrator_info?.school_spa?.admin_phone || '',
            email: d.administrator_info?.school_spa?.admin_email || '',
          },
        ]);
      })
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const handleLogoUploaded = (newLogoUrl) => {
    setLogo(newLogoUrl);
    refreshTenantInfo();
  };

  // A single profile page doesn't have list-like counts the way the other
  // stages do (sessions, classes, learners) — a stat-card row here would
  // just restate what's already visible below. Completeness is the one
  // metric that's actually meaningful for a page like this.
  const completeness = useMemo(() => {
    const items = [
      !!logo,
      !!tenantData?.name,
      !!tenantData?.address,
      !!tenantData?.schoolType,
      ...admins.map((a) => !!(a.firstName && a.lastName)),
    ];
    const done = items.filter(Boolean).length;
    return { done, total: items.length };
  }, [logo, tenantData, admins]);

  const handleSave = async () => {
    setSaving(true);
    try {
      onNext();
    } finally {
      setSaving(false);
    }
  };

  return (
    <SetupShell
      stage={1}
      totalStages={5}
      onBack={onBack}
      onSkip={onSkip}
      onSaveAndContinue={handleSave}
      saving={saving}
      canContinue={!!logo}
      leftVariant="dark"
      leftTitle="Set up your school profile."
      leftSubtitle="Upload your logo, confirm your school details and admin information to get started."
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
          mb: 1,
        }}
      >
        <Typography sx={{ fontSize: { xs: 20, sm: 26 }, fontWeight: 800, color: 'text.primary' }}>
          Set Up Your School Profile
        </Typography>
        {!loading && (
          <Chip
            icon={<IconCircleCheck size={16} />}
            label={`Profile ${completeness.done}/${completeness.total} complete`}
            size="small"
            color={completeness.done === completeness.total ? 'success' : 'default'}
            variant={completeness.done === completeness.total ? 'filled' : 'outlined'}
          />
        )}
      </Box>
      <Typography
        sx={{
          fontSize: 13,
          color: 'text.secondary',
          mb: { xs: 3, sm: 4 },
          maxWidth: 480,
          lineHeight: 1.6,
        }}
      >
        Upload your school logo and check your school details. If the details are incorrect click{' '}
        <Link href="#" sx={{ fontWeight: 600, color: 'primary.main' }}>
          (Get Help)
        </Link>{' '}
        to make a complaint.
      </Typography>

      <>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            gap: { xs: 3, sm: 4 },
            alignItems: 'flex-start',
            mb: 3,
          }}
        >
          <Box
              sx={{
                flexShrink: 0,
                width: { xs: '100%', sm: 'auto' },
                display: 'flex',
                flexDirection: 'column',
                alignItems: { xs: 'center', sm: 'flex-start' },
              }}
            >
              <Box
                onClick={() => setLogoModalOpen(true)}
                sx={{
                  width: 160,
                  height: 160,
                  border: '1.5px dashed',
                  borderColor: 'divider',
                  borderRadius: '12px !important',
                  bgcolor: 'background.paper',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  overflow: 'hidden',
                  '&:hover': { borderColor: 'primary.main' },
                }}
              >
                {logo ? (
                  <Box
                    component="img"
                    src={logo}
                    alt="School logo"
                    sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                ) : (
                  <IconPhoto size={48} color="#bbb" strokeWidth={1} />
                )}
              </Box>

              <Button variant="contained" size="small" onClick={() => setLogoModalOpen(true)}
                sx={{
                  width: '100%',
                  mt: 1.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 0.75,
                  cursor: 'pointer',
                  border: '1px solid',
                  borderColor: logo ? 'divider' : 'primary.main',
                  borderRadius: '8px !important',
                  py: 0.75,
                  bgcolor: 'background.paper',
                  transition: 'all 0.2s',

                  '&:hover': {
                    borderColor: 'primary.main',
                    bgcolor: 'primary.main',

                    '& .browse-text': {
                      color: '#fff',
                    },

                    '& .browse-icon': {
                      color: '#fff',
                    },
                  },

                  ...(!logo && {
                    boxShadow: `0 0 0 3px ${primary}22`,
                  }),
                }}
              >
                <IconUpload
                  size={15}
                  className="browse-icon"
                  style={{
                    color: logo ? theme.palette.text.secondary : primary,
                    transition: 'color 0.2s',
                  }}
                />

                <Typography
                  className="browse-text"
                  sx={{
                    fontSize: 13,
                    fontWeight: 500,
                    color: logo ? 'text.primary' : 'primary.main',
                    transition: 'color 0.2s',
                  }}
                >
                  Browse
                </Typography>
              </Button>

              {!logo && (
                <ArrowHint
                  show
                  label="👆 Click here to upload logo"
                  direction="up-right"
                  mode="persistent"
                  delay="0.6s"
                  sx={{ width: 160, mt: 0.5 }}
                />
              )}
            </Box>

            <Box sx={{ flex: 1, width: { xs: '100%', sm: 'auto' } }}>
              <ParentCard>
                <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      School Name:
                    </Typography>

                    {loading ? (
                      <Skeleton variant="text" width={160} height={32} />
                    ) : (
                      <Typography variant="h6" sx={{ color: 'text.secondary' }}>
                        {tenantData?.name || 'No school name available'}
                      </Typography>
                    )}
                  </Box>

                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      Acronym:
                    </Typography>

                    {loading ? (
                      <Skeleton variant="text" width={100} height={32} />
                    ) : (
                      <Typography variant="h6" sx={{ color: 'text.secondary' }}>
                        {tenantData?.shortName || 'No acronym available'}
                      </Typography>
                    )}
                  </Box>

                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      School Type:
                    </Typography>

                    {loading ? (
                      <Skeleton variant="text" width={120} height={32} />
                    ) : (
                      <Typography
                        variant="h6"
                        sx={{
                          color: 'text.secondary',
                          textTransform: 'capitalize',
                        }}
                      >
                        {tenantData?.schoolType || 'No school type available'}
                      </Typography>
                    )}
                  </Box>

                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      Address:
                    </Typography>

                    {loading ? (
                      <Skeleton variant="text" width={220} height={32} />
                    ) : (
                      <Typography variant="h6" sx={{ color: 'text.secondary' }}>
                        {tenantData?.address || 'No address available'}
                      </Typography>
                    )}
                  </Box>
                </Box>
              </ParentCard>
            </Box>
          </Box>

          <Box>
            <ParentCard>
              <Typography sx={{ fontSize: 20, fontWeight: 800, color: 'text.primary', mb: 0.75 }}>
                Confirm School Head / Admin Detail
              </Typography>
              <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 3, lineHeight: 1.6 }}>
                Confirm your school owner details. If the details are incorrect click{' '}
                <Link href="#" sx={{ fontWeight: 700, color: 'primary.main' }}>
                  Get Help
                </Link>
                .
              </Typography>

              <Box sx={{ display: 'flex', gap: 2.5, flexWrap: 'wrap' }}>
                {loading
                  ? Array.from({ length: 2 }).map((_, i) => (
                      <Box
                        key={i}
                        sx={{
                          flex: '1 1 200px',
                          borderRadius: '12px !important',
                          border: '1px solid',
                          borderColor: 'divider',
                          p: 2.5,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 2,
                        }}
                      >
                        <Skeleton variant="rounded" width={90} height={22} sx={{ borderRadius: '20px' }} />
                        {Array.from({ length: 5 }).map((__, j) => (
                          <Skeleton key={j} variant="text" width="80%" />
                        ))}
                      </Box>
                    ))
                  : admins.map((admin, i) => <AdminCard key={admin.title} admin={admin} index={i} />)}
              </Box>
            </ParentCard>
          </Box>
        </>

      <UploadLogoModal
        open={logoModalOpen}
        onClose={() => setLogoModalOpen(false)}
        onUploaded={handleLogoUploaded}
      />
    </SetupShell>
  );
};

export default Stage1SchoolProfile;
