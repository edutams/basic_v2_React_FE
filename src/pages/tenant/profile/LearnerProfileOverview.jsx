import React, { useEffect, useState } from 'react';
import {
  Box,
  Paper,
  Avatar,
  Typography,
  Chip,
  Grid,
  IconButton,
  Divider,
  Stack,
  Button,
  Select,
  MenuItem,
  Skeleton,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { encodeLinkParams } from '@/utils/scoreLinks';
import {
  IconArrowLeft,
  IconArrowRight,
  IconMail,
  IconPhone,
  IconSchool,
  IconCake,
  IconId,
  IconGenderBigender,
  IconUsers,
  IconMessageCircle,
  IconCash,
  IconCreditCard,
  IconChartBar,
  IconCalendarCheck,
  IconLayersSubtract,
  IconMedal,
  IconSparkles,
  IconCircleCheck,
  IconBulb,
  IconClipboardList,
  IconBook2,
} from '@tabler/icons-react';
import StatCard from '@/components/shared/StatCard';
import learnerApi from '@/api/tenant/learners/learnerApi';

const HUE = {
  blue: '#2563EB',
  green: '#16A34A',
  purple: '#7C3AED',
  red: '#DC2626',
  amber: '#D97706',
};

const SCORE_BANDS = [
  { min: 80, label: 'Excellent', color: HUE.green },
  { min: 60, label: 'Good', color: HUE.blue },
  { min: 40, label: 'Average', color: HUE.amber },
  { min: 0, label: 'Below Average', color: HUE.red },
];
const bandFor = (score) => SCORE_BANDS.find((b) => score >= b.min) || SCORE_BANDS[SCORE_BANDS.length - 1];

const money = (n) => `₦${Number(n || 0).toLocaleString('en-NG')}`;

const naira = (n, color) => (
  <Typography component="span" sx={{ fontWeight: 700, color, fontSize: 'inherit' }}>
    {n === null || n === undefined ? '–' : money(n)}
  </Typography>
);

const IdentityRow = ({ icon: Icon, label, value }) => (
  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ py: 0.6 }}>
    <Stack direction="row" alignItems="center" spacing={1}>
      <Icon size={16} color="#9CA3AF" />
      <Typography sx={{ fontSize: 12.5, color: '#6B7280', fontWeight: 500 }}>{label}</Typography>
    </Stack>
    <Typography sx={{ fontSize: 12.5, color: '#111827', fontWeight: 700 }}>{value ?? '—'}</Typography>
  </Stack>
);

const MiniStat = ({ label, value, color, icon: Icon, strike }) => (
  <Box
    sx={{
      bgcolor: `${color}14`,
      border: '1px solid',
      borderColor: `${color}33`,
      borderRadius: '10px',
      p: '10px 12px',
      display: 'flex',
      alignItems: 'center',
      gap: 1,
    }}
  >
    <Box
      sx={{
        width: 30,
        height: 30,
        borderRadius: '8px',
        bgcolor: `${color}22`,
        color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <Icon size={16} />
    </Box>
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ fontSize: 11.5, fontWeight: 700, color }}>{label}</Typography>
      <Typography
        sx={{
          fontSize: 16,
          fontWeight: 800,
          color,
          textDecoration: strike ? 'line-through' : 'none',
          textDecorationThickness: '2px',
        }}
      >
        {money(value)}
      </Typography>
    </Box>
  </Box>
);

const CardHeader = ({ icon: Icon, color = HUE.purple, title, right }) => (
  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.75 }}>
    <Stack direction="row" alignItems="center" spacing={1}>
      <Box sx={{ color, display: 'flex' }}>
        <Icon size={19} />
      </Box>
      <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#111827' }}>{title}</Typography>
    </Stack>
    {right}
  </Stack>
);

const ViewLink = ({ children, onClick }) => (
  <Stack
    direction="row"
    alignItems="center"
    spacing={0.4}
    onClick={onClick}
    sx={{ cursor: onClick ? 'pointer' : 'default', color: HUE.purple, '&:hover': onClick ? { opacity: 0.75 } : undefined }}
  >
    <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: 'inherit' }}>{children}</Typography>
    <IconArrowRight size={14} />
  </Stack>
);

const SurfaceCard = ({ children, sx }) => (
  <Paper
    elevation={0}
    sx={{
      borderRadius: '14px',
      border: '1px solid',
      borderColor: '#E5E7EB',
      p: 2.25,
      height: '100%',
      boxSizing: 'border-box',
      ...sx,
    }}
  >
    {children}
  </Paper>
);

const STATUS_CHIP = {
  Current: { bg: '#DBEAFE', color: '#1D4ED8' },
  Completed: { bg: '#DCFCE7', color: '#166534' },
};

const LearnerProfileOverview = ({ learnerId }) => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTermIndex, setSelectedTermIndex] = useState(0);

  useEffect(() => {
    if (!learnerId) {
      setLoading(false);
      setError('No learner selected.');
      return;
    }
    let mounted = true;
    setLoading(true);
    setError(null);
    learnerApi
      .getProfileOverview(learnerId)
      .then((res) => {
        if (!mounted) return;
        if (res.data?.status) {
          setData(res.data.data);
        } else {
          setError(res.data?.message || 'Failed to load learner profile.');
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err?.response?.data?.message || 'Failed to load learner profile.');
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [learnerId]);

  if (error) {
    return (
      <Box>
        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2.5 }}>
          <IconButton onClick={() => navigate(-1)} size="small">
            <IconArrowLeft size={20} />
          </IconButton>
          <Typography sx={{ fontSize: 19, fontWeight: 800, color: '#111827' }}>Learner Profile</Typography>
        </Stack>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  if (loading || !data) {
    return (
      <Box>
        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2.5 }}>
          <IconButton onClick={() => navigate(-1)} size="small">
            <IconArrowLeft size={20} />
          </IconButton>
          <Typography sx={{ fontSize: 19, fontWeight: 800, color: '#111827' }}>
            Learner Profile – Overview
          </Typography>
        </Stack>
        <Grid container spacing={2}>
          {/* Identity sidebar skeleton — shaped like the real card */}
          <Grid size={{ xs: 12, md: 3.2 }}>
            <SurfaceCard sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Skeleton variant="circular" width={64} height={64} />
                <Box sx={{ flex: 1 }}>
                  <Skeleton variant="text" width="70%" height={24} />
                  <Skeleton variant="rounded" width="50%" height={18} sx={{ mt: 0.5, borderRadius: '10px' }} />
                </Box>
              </Stack>
              <Box>
                {[...Array(4)].map((_, i) => (
                  <Stack key={i} direction="row" justifyContent="space-between" sx={{ py: 0.6 }}>
                    <Skeleton variant="text" width="40%" height={18} />
                    <Skeleton variant="text" width="30%" height={18} />
                  </Stack>
                ))}
              </Box>
              <Box>
                <Skeleton variant="rounded" height={32} sx={{ borderRadius: '8px', mb: 1.25 }} />
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                  <Skeleton variant="circular" width={30} height={30} />
                  <Skeleton variant="text" width="60%" height={20} />
                </Stack>
              </Box>
              <Skeleton variant="rounded" height={36} sx={{ borderRadius: '10px' }} />
              <Stack spacing={1}>
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} variant="rounded" height={50} sx={{ borderRadius: '10px' }} />
                ))}
              </Stack>
            </SurfaceCard>
          </Grid>

          {/* Right column skeleton — same layout as the real content */}
          <Grid size={{ xs: 12, md: 8.8 }}>
            <Grid container spacing={1.5}>
              {[...Array(4)].map((_, i) => (
                <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}>
                  <Skeleton variant="rounded" height={90} sx={{ borderRadius: '12px' }} />
                </Grid>
              ))}

              <Grid size={{ xs: 12, md: 5 }}>
                <SurfaceCard>
                  <Stack direction="row" justifyContent="space-between" sx={{ mb: 1.75 }}>
                    <Skeleton variant="text" width="45%" height={24} />
                    <Skeleton variant="rounded" width={90} height={30} sx={{ borderRadius: '8px' }} />
                  </Stack>
                  {[...Array(4)].map((_, i) => (
                    <Skeleton key={i} variant="text" height={28} sx={{ mb: 0.5 }} />
                  ))}
                </SurfaceCard>
              </Grid>
              <Grid size={{ xs: 12, md: 7 }}>
                <SurfaceCard>
                  <Skeleton variant="text" width="35%" height={24} sx={{ mb: 1.75 }} />
                  <Grid container spacing={1.5}>
                    {[...Array(3)].map((_, i) => (
                      <Grid key={i} size={{ xs: 12, sm: 4 }}>
                        <Skeleton variant="rounded" height={90} sx={{ borderRadius: '10px' }} />
                      </Grid>
                    ))}
                  </Grid>
                </SurfaceCard>
              </Grid>

              <Grid size={{ xs: 12, md: 5 }}>
                <SurfaceCard>
                  <Stack direction="row" justifyContent="space-between" sx={{ mb: 1.75 }}>
                    <Skeleton variant="text" width="60%" height={24} />
                    <Skeleton variant="rounded" width={50} height={22} sx={{ borderRadius: '999px' }} />
                  </Stack>
                  <Skeleton variant="rounded" height={110} sx={{ borderRadius: '8px' }} />
                </SurfaceCard>
              </Grid>
              <Grid size={{ xs: 12, md: 7 }}>
                <SurfaceCard>
                  <Stack direction="row" justifyContent="space-between" sx={{ mb: 1.75 }}>
                    <Skeleton variant="text" width="35%" height={24} />
                    <Skeleton variant="text" width="25%" height={20} />
                  </Stack>
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} variant="text" height={26} sx={{ mb: 0.5 }} />
                  ))}
                  <Stack direction="row" spacing={1.25} sx={{ mt: 1.75 }}>
                    <Skeleton variant="rounded" width={110} height={34} sx={{ borderRadius: '10px' }} />
                    <Skeleton variant="rounded" width={160} height={34} sx={{ borderRadius: '10px' }} />
                  </Stack>
                </SurfaceCard>
              </Grid>

              <Grid size={{ xs: 12, md: 5 }}>
                <SurfaceCard>
                  <Stack direction="row" justifyContent="space-between" sx={{ mb: 1.75 }}>
                    <Skeleton variant="text" width="55%" height={24} />
                    <Skeleton variant="rounded" width={110} height={22} sx={{ borderRadius: '999px' }} />
                  </Stack>
                  <Grid container spacing={0.5}>
                    {[...Array(6)].map((_, i) => (
                      <Grid size={{ xs: 6 }} key={i}>
                        <Skeleton variant="text" height={24} />
                      </Grid>
                    ))}
                  </Grid>
                </SurfaceCard>
              </Grid>
              <Grid size={{ xs: 12, md: 7 }}>
                <SurfaceCard>
                  <Skeleton variant="text" width="30%" height={24} sx={{ mb: 0.5 }} />
                  <Skeleton variant="text" width="55%" height={16} sx={{ mb: 1.5 }} />
                  {[...Array(4)].map((_, i) => (
                    <Skeleton key={i} variant="text" height={26} sx={{ mb: 0.5 }} />
                  ))}
                </SurfaceCard>
              </Grid>
            </Grid>
          </Grid>
        </Grid>
      </Box>
    );
  }

  const d = data;
  const maxAttendance = d.attendance_trend.length
    ? Math.max(...d.attendance_trend.map((w) => w.pct))
    : 100;

  const resultTerms = d.recent_results_by_term || [];
  const selectedTerm = resultTerms[selectedTermIndex] || resultTerms[0] || null;
  const selectedTermSubjects = selectedTerm?.subjects || [];

  const scored = selectedTermSubjects.filter((r) => r.total !== null && r.total !== undefined);
  const strongest = scored.length ? scored.reduce((a, b) => (b.total > a.total ? b : a)) : null;
  const weakest = scored.length ? scored.reduce((a, b) => (b.total < a.total ? b : a)) : null;
  const averageBand = d.overall_average !== null ? bandFor(d.overall_average) : null;

  const insights = [];
  if (d.overall_average !== null) {
    insights.push(`Overall average of ${d.overall_average}% across all terms.`);
  }
  if (strongest) {
    insights.push(`Strongest in ${strongest.subject} (${strongest.total}%) in ${selectedTerm?.label || 'the selected term'}.`);
  }
  if (weakest && weakest.subject !== strongest?.subject) {
    insights.push(`Can improve in ${weakest.subject} (${weakest.total}%) in ${selectedTerm?.label || 'the selected term'}.`);
  }
  if (d.attendance_pct !== null) {
    insights.push(
      d.attendance_pct >= 90
        ? `Excellent attendance (${d.attendance_pct}%) across all terms.`
        : `Attendance is ${d.attendance_pct}% across all terms.`,
    );
  }
  if (!insights.length) {
    insights.push('No results or attendance recorded yet.');
  }

  const recommendations = [];
  if (weakest) {
    recommendations.push(`Provide extra practice in ${weakest.subject}.`);
  }
  if (d.attendance_pct !== null && d.attendance_pct < 90) {
    recommendations.push('Encourage more consistent attendance.');
  } else if (d.attendance_pct !== null) {
    recommendations.push('Maintain high attendance.');
  }
  if (!recommendations.length) {
    recommendations.push('No recommendations available yet — check back once results are recorded.');
  }

  const goToResult = (registrationId) => {
    if (!registrationId) return;
    const token = encodeLinkParams({ student_registration_id: registrationId });
    navigate(`/result-student_dossier?t=${token}`);
  };

  const goToLedger = () => {
    const token = encodeLinkParams({
      programme_id: d.programme_id,
      class_arm_id: d.class_arm_id,
      user_id: d.user_id,
    });
    navigate(`/class-ledger?t=${token}`);
  };

  const goToCashPost = () => {
    // current_invoice_number can legitimately be 0 — only bail when there's
    // genuinely no invoice at all (null/undefined).
    if (d.current_invoice_number == null) return;
    const token = encodeLinkParams({ invoiceId: d.current_invoice_number, user_id: d.user_id });
    window.open(`/class-ledger/cash-post?t=${token}`, '_blank');
  };

  const goToPayInvoice = () => {
    if (d.current_invoice_number == null) return;
    const token = encodeLinkParams({ invoiceId: d.current_invoice_number, user_id: d.user_id });
    window.open(`/class-ledger/pay-invoice?t=${token}`, '_blank');
  };

  const goToMessageParent = () => {
    const primaryGuardian = d.guardians?.[0];
    if (!primaryGuardian) return;
    const token = encodeLinkParams({ recipient_id: primaryGuardian.user_id });
    navigate(`/communications?t=${token}`);
  };

  return (
    <Box>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2.5 }}>
        <IconButton onClick={() => navigate(-1)} size="small">
          <IconArrowLeft size={20} />
        </IconButton>
        <Typography sx={{ fontSize: 19, fontWeight: 800, color: '#111827' }}>
          Learner Profile – Overview
        </Typography>
      </Stack>

      <Grid container spacing={2}>
        {/* ───────────────────────── Left: identity sidebar ───────────────────────── */}
        <Grid size={{ xs: 12, md: 3.2 }}>
          <SurfaceCard sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Avatar src={d.avatar} sx={{ width: 64, height: 64, fontSize: 22, fontWeight: 700, bgcolor: HUE.purple }}>
                {d.name?.charAt(0)}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontSize: 16, fontWeight: 800, color: '#111827' }}>{d.name}</Typography>
                <Stack direction="row" spacing={0.75} sx={{ mt: 0.6 }}>
                  <Chip
                    size="small"
                    label="Learner"
                    sx={{ height: 20, fontSize: 10.5, fontWeight: 700, bgcolor: '#DBEAFE', color: '#1D4ED8' }}
                  />
                  <Chip
                    size="small"
                    label={d.is_active ? 'Active' : 'Inactive'}
                    sx={{
                      height: 20,
                      fontSize: 10.5,
                      fontWeight: 700,
                      bgcolor: d.is_active ? '#DCFCE7' : '#FEE2E2',
                      color: d.is_active ? '#166534' : '#991B1B',
                    }}
                  />
                </Stack>
              </Box>
            </Stack>

            <Box>
              <IdentityRow icon={IconId} label="Admission No." value={d.admission_no} />
              <IdentityRow icon={IconSchool} label="Class" value={d.class_name} />
              <IdentityRow icon={IconGenderBigender} label="Gender" value={d.gender ? d.gender.charAt(0).toUpperCase() + d.gender.slice(1) : null} />
              <IdentityRow icon={IconCake} label="Date of Birth" value={d.dob} />
            </Box>

            <Box>
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                sx={{ bgcolor: '#F5F3FF', borderRadius: '8px', px: 1.25, py: 0.75, mb: 1.25 }}
              >
                <IconUsers size={16} color={HUE.purple} />
                <Typography sx={{ fontSize: 13, fontWeight: 800, color: '#4C1D95' }}>
                  Parent / Guardian
                </Typography>
              </Stack>

              {d.guardians.length === 0 ? (
                <Typography sx={{ fontSize: 12, color: '#9CA3AF' }}>No guardian linked yet.</Typography>
              ) : (
                <Stack spacing={1.25}>
                  {d.guardians.map((g) => (
                    <Box key={g.user_id}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Avatar sx={{ width: 30, height: 30, fontSize: 12, fontWeight: 700 }}>
                          {g.name?.charAt(0)}
                        </Avatar>
                        <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#111827' }} noWrap>
                          {g.name}
                        </Typography>
                      </Stack>
                      <Stack direction="row" spacing={0.6} sx={{ mt: 0.5, ml: '38px' }}>
                        {g.relationship && (
                          <Chip
                            size="small"
                            label={g.relationship}
                            sx={{ height: 18, fontSize: 10, fontWeight: 700, bgcolor: '#DBEAFE', color: '#1D4ED8' }}
                          />
                        )}
                        {g.primary && (
                          <Chip
                            size="small"
                            label="Primary Contact"
                            sx={{ height: 18, fontSize: 10, fontWeight: 700, bgcolor: '#DCFCE7', color: '#166534' }}
                          />
                        )}
                      </Stack>
                      <Stack spacing={0.25} sx={{ mt: 0.5, ml: '38px' }}>
                        {g.phone && (
                          <Stack direction="row" spacing={0.75} alignItems="center">
                            <IconPhone size={13} color="#9CA3AF" />
                            <Typography sx={{ fontSize: 12, color: '#374151' }}>{g.phone}</Typography>
                          </Stack>
                        )}
                        {g.email && (
                          <Stack direction="row" spacing={0.75} alignItems="center">
                            <IconMail size={13} color="#9CA3AF" />
                            <Typography sx={{ fontSize: 12, color: '#374151' }} noWrap>
                              {g.email}
                            </Typography>
                          </Stack>
                        )}
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>

            <Button
              variant="outlined"
              startIcon={<IconMessageCircle size={16} />}
              onClick={goToMessageParent}
              disabled={!d.guardians?.length}
              sx={{
                borderRadius: '10px',
                textTransform: 'none',
                fontWeight: 700,
                fontSize: 13,
                borderWidth: '1.5px',
                borderColor: HUE.purple,
                color: HUE.purple,
                '&:hover': {
                  borderWidth: '1.5px',
                  borderColor: HUE.purple,
                  bgcolor: HUE.purple,
                  color: '#fff',
                },
              }}
            >
              Message Parent
            </Button>

            <Stack spacing={1}>
              <MiniStat label="Total Fees" value={d.total_fees} color={HUE.green} icon={IconCreditCard} />
              <MiniStat label="Total Paid" value={d.total_paid} color={HUE.green} icon={IconCash} />
              <MiniStat
                label="Outstanding"
                value={d.outstanding}
                color={HUE.green}
                icon={IconClipboardList}
                strike={d.outstanding === 0}
              />
              <Box
                sx={{
                  bgcolor: `${HUE.blue}14`,
                  border: '1px solid',
                  borderColor: `${HUE.blue}33`,
                  borderRadius: '10px',
                  p: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                }}
              >
                <Box
                  sx={{
                    width: 30,
                    height: 30,
                    borderRadius: '8px',
                    bgcolor: `${HUE.blue}22`,
                    color: HUE.blue,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <IconCalendarCheck size={16} />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: HUE.blue }}>Attendance</Typography>
                  <Typography sx={{ fontSize: 16, fontWeight: 800, color: HUE.blue }}>
                    {d.attendance_pct !== null ? `${d.attendance_pct}%` : '—'}
                  </Typography>
                </Box>
              </Box>
            </Stack>
          </SurfaceCard>
        </Grid>

        {/* ───────────────────────── Right column ───────────────────────── */}
        <Grid size={{ xs: 12, md: 8.8 }}>
          <Grid container spacing={1.5}>
            {/* Top stat row */}
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <StatCard
                align="left"
                icon={IconChartBar}
                colorIndex={2}
                label="Academic Performance"
                subtitle="Overall Average (All Terms)"
                count={d.overall_average !== null ? `${d.overall_average}%` : '—'}
                countFontSize={22}
                reserveProgressRow={false}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <StatCard
                align="left"
                icon={IconCalendarCheck}
                colorIndex={1}
                label="Attendance"
                subtitle="All Terms"
                count={d.attendance_pct !== null ? `${d.attendance_pct}%` : '—'}
                countFontSize={22}
                reserveProgressRow={false}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <StatCard
                align="left"
                icon={IconCreditCard}
                colorIndex={0}
                label="Fees Status"
                subtitle="Outstanding"
                count={money(d.outstanding)}
                countFontSize={22}
                valueColor="#111827"
                reserveProgressRow={false}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <StatCard
                align="left"
                icon={IconLayersSubtract}
                colorIndex={2}
                label="Subjects"
                subtitle="Registered"
                count={d.subjects.length}
                countFontSize={22}
                reserveProgressRow={false}
              />
            </Grid>

            {/* Recent Result + Intelligence Insight */}
            <Grid size={{ xs: 12, md: 5 }}>
              <SurfaceCard>
                <CardHeader
                  icon={IconMedal}
                  color={HUE.amber}
                  title="Recent Result"
                  right={
                    resultTerms.length > 0 && (
                      <Select
                        size="small"
                        value={selectedTermIndex}
                        onChange={(e) => setSelectedTermIndex(Number(e.target.value))}
                        sx={{
                          fontSize: 12,
                          height: 30,
                          '& .MuiSelect-select': { py: 0.5, px: 1.25 },
                        }}
                      >
                        {resultTerms.map((t, i) => (
                          <MenuItem key={t.session_term_id} value={i} sx={{ fontSize: 12 }}>
                            {t.label}
                          </MenuItem>
                        ))}
                      </Select>
                    )
                  }
                />
                {selectedTermSubjects.length === 0 ? (
                  <Typography sx={{ fontSize: 12.5, color: '#9CA3AF', py: 2, textAlign: 'center' }}>
                    No results recorded yet for {selectedTerm?.label || 'this term'}.
                  </Typography>
                ) : (
                  <TableContainer sx={{ maxHeight: 320, overflow: 'auto' }}>
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow>
                          {['Subject', 'CA (30)', 'Exam (70)', 'Total (100)', 'Grade'].map((h) => (
                            <TableCell key={h} sx={{ fontSize: 11, fontWeight: 700, color: '#6B7280', px: 0.75 }}>
                              {h}
                            </TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {selectedTermSubjects.map((r) => (
                          <TableRow key={r.subject}>
                            <TableCell sx={{ fontSize: 12.5, fontWeight: 600, px: 0.75 }}>{r.subject}</TableCell>
                            <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{r.ca ?? '–'}</TableCell>
                            <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{r.exam ?? '–'}</TableCell>
                            <TableCell sx={{ fontSize: 12.5, fontWeight: 700, px: 0.75 }}>{r.total}</TableCell>
                            <TableCell sx={{ fontSize: 12.5, fontWeight: 700, px: 0.75, color: bandFor(r.total).color }}>
                              {r.grade ?? '—'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
                <Box sx={{ mt: 1.5 }}>
                  <ViewLink onClick={() => goToResult(selectedTerm?.registration_id)}>
                    View Full Result
                  </ViewLink>
                </Box>
              </SurfaceCard>
            </Grid>

            <Grid size={{ xs: 12, md: 7 }}>
              <SurfaceCard
                sx={{
                  background: 'linear-gradient(135deg, #FAF5FF 0%, #F5F3FF 100%)',
                  borderColor: '#E9D5FF',
                }}
              >
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.75 }}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <IconSparkles size={19} color={HUE.purple} />
                    <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#111827' }}>
                      Insight Summary
                    </Typography>
                  </Stack>
                </Stack>

                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <Box sx={{ bgcolor: '#fff', borderRadius: '10px', p: 1.5, height: '100%' }}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box
                          sx={{
                            width: 30,
                            height: 30,
                            borderRadius: '50%',
                            bgcolor: averageBand ? `${averageBand.color}22` : '#F1F5F9',
                            color: averageBand?.color || '#9CA3AF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <IconCircleCheck size={16} />
                        </Box>
                        <Typography sx={{ fontSize: 11, color: '#6B7280', fontWeight: 600 }}>
                          Overall Performance
                        </Typography>
                      </Stack>
                      <Typography sx={{ fontSize: 15, fontWeight: 800, color: averageBand?.color || '#9CA3AF', mt: 1 }}>
                        {averageBand?.label || 'No data yet'}
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <Box sx={{ bgcolor: '#fff', borderRadius: '10px', p: 1.5, height: '100%' }}>
                      <Typography sx={{ fontSize: 12, fontWeight: 800, color: '#111827', mb: 1 }}>
                        Key Insights
                      </Typography>
                      <Stack spacing={0.9}>
                        {insights.map((t) => (
                          <Stack direction="row" spacing={0.6} alignItems="flex-start" key={t}>
                            <Box sx={{ color: HUE.green, mt: '1px' }}>
                              <IconCircleCheck size={13} />
                            </Box>
                            <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: '#374151', lineHeight: 1.35 }}>{t}</Typography>
                          </Stack>
                        ))}
                      </Stack>
                    </Box>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <Box sx={{ bgcolor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '10px', p: 1.5, height: '100%' }}>
                      <Stack direction="row" spacing={0.6} alignItems="center" sx={{ mb: 1 }}>
                        <IconBulb size={15} color={HUE.amber} />
                        <Typography sx={{ fontSize: 12, fontWeight: 800, color: '#92400E' }}>
                          Recommendations
                        </Typography>
                      </Stack>
                      <Stack spacing={0.6} component="ul" sx={{ pl: 2, m: 0 }}>
                        {recommendations.map((t) => (
                          <Typography key={t} component="li" sx={{ fontSize: 11.5, fontWeight: 700, color: '#78350F', lineHeight: 1.35 }}>
                            {t}
                          </Typography>
                        ))}
                      </Stack>
                    </Box>
                  </Grid>
                </Grid>
              </SurfaceCard>
            </Grid>

            {/* Attendance Trend + Financial Ledger */}
            <Grid size={{ xs: 12, md: 5 }}>
              <SurfaceCard>
                <CardHeader
                  icon={IconChartBar}
                  color={HUE.blue}
                  title="Attendance Trend (All Terms)"
                  right={
                    d.attendance_pct !== null && (
                      <Chip
                        size="small"
                        label={`${d.attendance_pct}%`}
                        sx={{ height: 22, fontSize: 11.5, fontWeight: 800, bgcolor: '#DCFCE7', color: HUE.green }}
                      />
                    )
                  }
                />
                {d.attendance_trend.length === 0 ? (
                  <Typography sx={{ fontSize: 12.5, color: '#9CA3AF', py: 2, textAlign: 'center' }}>
                    No attendance recorded yet.
                  </Typography>
                ) : (
                  <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1, height: 110, px: 0.5 }}>
                    {d.attendance_trend.map((w) => (
                      <Box key={w.week} sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
                        <Typography sx={{ fontSize: 10.5, fontWeight: 700, color: '#374151', mb: 0.5 }}>
                          {w.pct}%
                        </Typography>
                        <Box
                          sx={{
                            width: '100%',
                            maxWidth: 28,
                            height: `${(w.pct / maxAttendance) * 70}px`,
                            borderRadius: '4px',
                            bgcolor: w.pct < 95 ? '#FBBF24' : HUE.green,
                          }}
                        />
                        <Typography
                          noWrap
                          title={w.week}
                          sx={{ fontSize: 9.5, color: '#9CA3AF', mt: 0.5, fontWeight: 600, maxWidth: '100%', textAlign: 'center' }}
                        >
                          {w.week}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                )}
              </SurfaceCard>
            </Grid>

            <Grid size={{ xs: 12, md: 7 }}>
              <SurfaceCard>
                <CardHeader
                  icon={IconClipboardList}
                  color={HUE.purple}
                  title="Financial Ledger"
                  right={<ViewLink onClick={goToLedger}>View Full Ledger</ViewLink>}
                />
                {d.ledger.length === 0 ? (
                  <Typography sx={{ fontSize: 12.5, color: '#9CA3AF', py: 2, textAlign: 'center' }}>
                    No fee items or payments recorded yet.
                  </Typography>
                ) : (
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          {['Date', 'Description', 'Debit (₦)', 'Credit (₦)', 'Balance (₦)'].map((h) => (
                            <TableCell key={h} sx={{ fontSize: 11, fontWeight: 700, color: '#6B7280', px: 0.75 }}>
                              {h}
                            </TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {d.ledger.map((row, i) => (
                          <TableRow key={`${row.date}-${i}`}>
                            <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>
                              {new Date(row.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                            </TableCell>
                            <TableCell sx={{ fontSize: 12.5, fontWeight: 600, px: 0.75 }}>{row.description}</TableCell>
                            <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>
                              {row.debit ? naira(row.debit, HUE.red) : '–'}
                            </TableCell>
                            <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>
                              {row.credit ? naira(row.credit, HUE.green) : '–'}
                            </TableCell>
                            <TableCell sx={{ fontSize: 12.5, fontWeight: 700, px: 0.75 }}>
                              {Number(row.balance).toLocaleString('en-NG')}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
                <Stack direction="row" spacing={1.25} sx={{ mt: 1.75 }}>
                  <Tooltip
                    title={
                      d.current_invoice_number == null
                        ? 'No invoice for the current term yet — nothing to record a payment against.'
                        : 'Record a cash/offline payment made by the parent toward the current invoice.'
                    }
                  >
                    <span>
                      <Button
                        variant="outlined"
                        startIcon={<IconCash size={16} />}
                        onClick={goToCashPost}
                        disabled={d.current_invoice_number == null}
                        sx={{
                          borderRadius: '10px',
                          textTransform: 'none',
                          fontWeight: 700,
                          fontSize: 12.5,
                          borderColor: '#D1D5DB',
                          color: '#374151',
                        }}
                      >
                        Post Cash
                      </Button>
                    </span>
                  </Tooltip>
                  <Tooltip
                    title={
                      d.current_invoice_number == null
                        ? 'No invoice for the current term yet — nothing to pay online.'
                        : "See the fee breakdown and pay the current invoice online on the parent's behalf."
                    }
                  >
                    <span>
                      <Button
                        variant="contained"
                        startIcon={<IconCreditCard size={16} />}
                        onClick={goToPayInvoice}
                        disabled={d.current_invoice_number == null}
                        sx={{
                          borderRadius: '10px',
                          textTransform: 'none',
                          fontWeight: 700,
                          fontSize: 12.5,
                          bgcolor: HUE.green,
                          '&:hover': { bgcolor: '#15803D' },
                        }}
                      >
                        Make Online Payment
                      </Button>
                    </span>
                  </Tooltip>
                </Stack>
              </SurfaceCard>
            </Grid>

            {/* Subject Registration + Class History */}
            <Grid size={{ xs: 12, md: 5 }}>
              <SurfaceCard>
                <CardHeader
                  icon={IconBook2}
                  color={HUE.blue}
                  title="Subject Registration"
                  right={
                    <Chip
                      size="small"
                      label={`${d.subjects.length} Subjects Registered`}
                      sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: '#DBEAFE', color: HUE.blue }}
                    />
                  }
                />
                {d.subjects.length === 0 ? (
                  <Typography sx={{ fontSize: 12.5, color: '#9CA3AF', py: 2, textAlign: 'center' }}>
                    No subjects registered yet.
                  </Typography>
                ) : (
                  <Grid container spacing={0.5}>
                    {d.subjects.map((s) => (
                      <Grid size={{ xs: 6 }} key={s}>
                        <Stack direction="row" spacing={0.75} alignItems="center" sx={{ py: 0.5 }}>
                          <IconCircleCheck size={15} color={HUE.green} />
                          <Typography sx={{ fontSize: 12.5, color: '#374151', fontWeight: 500 }}>{s}</Typography>
                        </Stack>
                      </Grid>
                    ))}
                  </Grid>
                )}
              </SurfaceCard>
            </Grid>

            <Grid size={{ xs: 12, md: 7 }}>
              <SurfaceCard>
                <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ mb: 0.5 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <IconSchool size={19} color={HUE.amber} />
                    <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#111827' }}>Class History</Typography>
                  </Stack>
                </Stack>
                <Typography sx={{ fontSize: 11.5, color: '#9CA3AF', mb: 1.5 }}>
                  Classes the learner has been placed from inception to date.
                </Typography>
                {d.class_history.length === 0 ? (
                  <Typography sx={{ fontSize: 12.5, color: '#9CA3AF', py: 2, textAlign: 'center' }}>
                    No class history found.
                  </Typography>
                ) : (
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          {['S/N', 'Session', 'Term', 'Class', 'Status', 'Action'].map((h) => (
                            <TableCell key={h} sx={{ fontSize: 11, fontWeight: 700, color: '#6B7280', px: 0.75 }}>
                              {h}
                            </TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {d.class_history.map((row, i) => (
                          <TableRow key={`${row.session}-${row.term}`}>
                            <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{i + 1}</TableCell>
                            <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{row.session}</TableCell>
                            <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{row.term}</TableCell>
                            <TableCell sx={{ fontSize: 12.5, fontWeight: 600, px: 0.75 }}>{row.class_name}</TableCell>
                            <TableCell sx={{ px: 0.75 }}>
                              <Chip
                                size="small"
                                label={row.status}
                                sx={{
                                  height: 20,
                                  fontSize: 10.5,
                                  fontWeight: 700,
                                  bgcolor: STATUS_CHIP[row.status].bg,
                                  color: STATUS_CHIP[row.status].color,
                                }}
                              />
                            </TableCell>
                            <TableCell sx={{ px: 0.75 }}>
                              <ViewLink onClick={() => goToResult(row.registration_id)}>
                                View Result
                              </ViewLink>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </SurfaceCard>
            </Grid>
          </Grid>
        </Grid>
      </Grid>
    </Box>
  );
};

export default LearnerProfileOverview;
