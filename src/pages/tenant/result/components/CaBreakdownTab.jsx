import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  InputAdornment,
  useTheme,
  Alert,
  Snackbar,
  Skeleton,
  LinearProgress,
  Menu,
} from '@mui/material';
import {
  IconPrinter,
  IconLock,
  IconBooks,
  IconChartBar,
  IconTrophy,
  IconTrendingDown,
  IconAlertTriangle,
  IconSparkles,
  IconRobotFace,
  IconCircleCheck,
  IconTarget,
  IconClipboardList,
  IconSearch,
  IconDownload,
  IconChevronDown,
  IconFileSpreadsheet,
  IconFileTypePdf,
} from '@tabler/icons-react';
import Chart from 'react-apexcharts';
import scoreManagerApi from '@/api/tenant/score-manager/scoreManagerApi';
import resultDossierApi from '@/api/tenant/result-dossier/resultDossierApi';
import { decodeLinkParams } from '@/utils/scoreLinks';

const cellBorderSx = { borderRight: '1px solid', borderColor: 'divider' };
const GRADE_COLORS = {
  A: '#16A34A',
  B: '#2563EB',
  C: '#D97706',
  D: '#EA580C',
  E: '#DC2626',
  F: '#991B1B',
};
const gradeColor = (grade) => GRADE_COLORS[grade?.[0]] || '#64748B';
const ATTENTION_BENCHMARK = 70;

const StatTile = ({ icon, color, bg, value, label }) => (
  <Paper
    elevation={0}
    sx={{
      p: 1.5,
      borderRadius: '10px',
      border: '1px solid',
      borderColor: 'divider',
      display: 'flex',
      alignItems: 'center',
      gap: 1.25,
      height: '100%',
    }}
  >
    <Box
      sx={{
        width: 38,
        height: 38,
        borderRadius: '10px',
        bgcolor: bg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {icon}
    </Box>
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="subtitle1" fontWeight={800} sx={{ color, lineHeight: 1.1 }}>
        {value}
      </Typography>
      <Typography variant="caption" fontWeight={700} color="text.secondary" noWrap>
        {label}
      </Typography>
    </Box>
  </Paper>
);

// A skeleton shaped like the real stat-cards + chart + table content, not a
// single generic rounded block — so the loading state never looks like a
// different, unrelated page is about to appear.
const ContentSkeleton = () => (
  <Box sx={{ p: 3 }}>
    <Grid container spacing={1.5} sx={{ mb: 2 }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Grid key={i} size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Paper elevation={0} sx={{ p: 1.5, borderRadius: '10px', border: '1px solid', borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <Skeleton variant="rounded" width={38} height={38} sx={{ borderRadius: '10px', flexShrink: 0 }} />
            <Box sx={{ flexGrow: 1 }}>
              <Skeleton width="70%" height={22} />
              <Skeleton width="90%" height={16} />
            </Box>
          </Paper>
        </Grid>
      ))}
    </Grid>

    <Grid container spacing={1.5} sx={{ mb: 2 }}>
      <Grid size={{ xs: 12, md: 7 }}>
        <Paper elevation={0} sx={{ p: 1.5, borderRadius: '10px', border: '1px solid', borderColor: 'divider' }}>
          <Skeleton width="45%" height={22} sx={{ mb: 1 }} />
          <Skeleton variant="rounded" height={230} />
        </Paper>
      </Grid>
      <Grid size={{ xs: 12, md: 5 }}>
        <Paper elevation={0} sx={{ p: 1.5, borderRadius: '10px', border: '1px solid', borderColor: 'divider' }}>
          <Skeleton width="55%" height={22} sx={{ mb: 1 }} />
          <Skeleton width="100%" height={16} sx={{ mb: 0.5 }} />
          <Skeleton width="100%" height={16} sx={{ mb: 0.5 }} />
          <Skeleton width="80%" height={16} sx={{ mb: 1.5 }} />
          <Skeleton width="60%" height={16} sx={{ mb: 0.5 }} />
          <Skeleton width="90%" height={16} />
        </Paper>
      </Grid>
    </Grid>

    <Skeleton width={180} height={22} sx={{ mb: 1 }} />
    <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, overflow: 'hidden' }}>
      <Box sx={{ display: 'flex', gap: 2, p: 1.25, bgcolor: 'action.hover' }}>
        {[4, 24, 14, 14, 16, 10].map((w, i) => (
          <Skeleton key={i} width={`${w}%`} height={18} />
        ))}
      </Box>
      {Array.from({ length: 6 }).map((_, row) => (
        <Box key={row} sx={{ display: 'flex', gap: 2, p: 1.25, borderTop: '1px solid', borderColor: 'divider' }}>
          {[4, 24, 14, 14, 16, 10].map((w, i) => (
            <Skeleton key={i} width={`${w}%`} height={16} />
          ))}
        </Box>
      ))}
    </Box>
  </Box>
);

const CaBreakdownTab = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // Context arrives as one opaque token — same pattern as the Score Sheet /
  // Performance Analytics pages — so a deep link never shows raw student or
  // class ids in the address bar.
  const linkParams = useMemo(() => decodeLinkParams(searchParams.get('t')), [searchParams]);
  const studentRegistrationId = linkParams.student_registration_id;
  const userId = linkParams.user_id;
  const sessionTermId = linkParams.session_term_id;
  const classArmId = linkParams.class_arm_id;

  const [loading, setLoading] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [error, setError] = useState('');
  const [paymentRequired, setPaymentRequired] = useState(false);
  const [payload, setPayload] = useState(null);
  const [selectedCaIndex, setSelectedCaIndex] = useState('');
  const [search, setSearch] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Self mode (a learner opening the page from the sidebar) — populated by
  // the registration effect below; deep-linked pages never touch these.
  const [myTerms, setMyTerms] = useState([]);
  const [selfSessionTerm, setSelfSessionTerm] = useState('');
  const [termsLoaded, setTermsLoaded] = useState(false);

  // Deep links (admin dossier / score sheet) carry a student id in the
  // token. A learner arriving with none is resolved server-side from the
  // auth token, and this term list drives their term selector.
  const hasIdentity = Boolean(studentRegistrationId || userId);
  const isSelfMode = !hasIdentity;

  // Identity mode (admin/teacher viewing another student) — the token's own
  // session_term_id seeds the selector, then a real backend term list lets
  // staff switch to any of that student's other terms, same as self mode.
  const [identityTerms, setIdentityTerms] = useState([]);
  const [identityTermsLoaded, setIdentityTermsLoaded] = useState(false);
  const [identitySessionTermId, setIdentitySessionTermId] = useState(
    sessionTermId ? String(sessionTermId) : '',
  );

  const effectiveSessionTermId = isSelfMode ? selfSessionTerm : identitySessionTermId;
  const termsReady = isSelfMode
    ? termsLoaded && Boolean(selfSessionTerm)
    : Boolean(identitySessionTermId);

  // Session + Term as two separate, cascading dropdowns (session first, term
  // follows) — same split pattern used across every other session/term
  // filter in the app, for both the learner's own term selector and the
  // staff/admin identity-mode selector.
  const sessionOptions = useMemo(() => {
    const seen = new Set();
    return myTerms.filter((r) => {
      if (!r.session_name || seen.has(r.session_name)) return false;
      seen.add(r.session_name);
      return true;
    });
  }, [myTerms]);
  const selfSelectedRegistration = myTerms.find(
    (r) => String(r.session_term_id) === String(selfSessionTerm),
  );
  const selfSelectedSessionName = selfSelectedRegistration?.session_name || '';
  const selfTermOptions = myTerms.filter((r) => r.session_name === selfSelectedSessionName);
  const handleSelfSessionChange = (sessionName) => {
    const regsForSession = myTerms.filter((r) => r.session_name === sessionName);
    if (regsForSession[0]) setSelfSessionTerm(String(regsForSession[0].session_term_id));
  };
  const handleSelfTermChange = (termName) => {
    const match = myTerms.find(
      (r) => r.session_name === selfSelectedSessionName && r.term_name === termName,
    );
    if (match) setSelfSessionTerm(String(match.session_term_id));
  };

  const identitySessionOptions = useMemo(() => {
    const seen = new Set();
    return identityTerms.filter((r) => {
      if (!r.session_name || seen.has(r.session_name)) return false;
      seen.add(r.session_name);
      return true;
    });
  }, [identityTerms]);
  const identitySelectedRegistration = identityTerms.find(
    (r) => String(r.session_term_id) === String(identitySessionTermId),
  );
  const identitySelectedSessionName = identitySelectedRegistration?.session_name || '';
  const identityTermOptions = identityTerms.filter(
    (r) => r.session_name === identitySelectedSessionName,
  );
  const handleIdentitySessionChange = (sessionName) => {
    const regsForSession = identityTerms.filter((r) => r.session_name === sessionName);
    if (regsForSession[0]) setIdentitySessionTermId(String(regsForSession[0].session_term_id));
  };
  const handleIdentityTermChange = (termName) => {
    const match = identityTerms.find(
      (r) => r.session_name === identitySelectedSessionName && r.term_name === termName,
    );
    if (match) setIdentitySessionTermId(String(match.session_term_id));
  };

  const showSnackbar = (message, severity = 'success') =>
    setSnackbar({ open: true, message, severity });

  // Self mode: the learner's own registrations (for the term selector).
  useEffect(() => {
    if (!isSelfMode) {
      setTermsLoaded(true);
      return;
    }
    let cancelled = false;
    resultDossierApi
      .getMyRegistration()
      .then((res) => {
        if (cancelled) return;
        const body = res?.data;
        if (body?.status) {
          const regs = body.data?.registrations || [];
          setMyTerms(regs);
          setSelfSessionTerm((prev) => {
            const fallback = String(body.data?.default_session_term_id ?? '');
            if (prev && regs.some((r) => String(r.session_term_id) === prev)) return prev;
            return fallback;
          });
        } else {
          setError(body?.message || 'Failed to load your registration.');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Failed to load learner registration:', err);
        setError(err?.response?.data?.message || 'Failed to load your registration.');
      })
      .finally(() => {
        if (!cancelled) setTermsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [isSelfMode]);

  // Identity mode: the full session/term history of the student being
  // viewed, fetched once per deep link — a real, permission-checked backend
  // list (CaBreakdownController::studentTerms()), not a client-side guess.
  useEffect(() => {
    if (isSelfMode) {
      setIdentityTermsLoaded(true);
      return;
    }
    let cancelled = false;
    const body = {};
    if (studentRegistrationId) body.student_registration_id = Number(studentRegistrationId);
    else if (userId) body.user_id = userId;

    scoreManagerApi
      .getCaBreakdownStudentTerms(body)
      .then((res) => {
        if (cancelled) return;
        const data = res?.data;
        if (data?.status) {
          setIdentityTerms(data.data?.registrations || []);
        }
      })
      .catch((err) => {
        if (!cancelled) console.error('Failed to load student term history:', err);
      })
      .finally(() => {
        if (!cancelled) setIdentityTermsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSelfMode, studentRegistrationId, userId]);

  useEffect(() => {
    if (!termsReady) {
      setPayload(null);
      return;
    }
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError('');
      setPaymentRequired(false);
      try {
        const body = {
          session_term_id: effectiveSessionTermId ? Number(effectiveSessionTermId) : undefined,
          class_arm_id: classArmId ? Number(classArmId) : undefined,
          ca_index: selectedCaIndex === '' ? undefined : selectedCaIndex,
        };
        if (studentRegistrationId) body.student_registration_id = Number(studentRegistrationId);
        else if (userId) body.user_id = userId;
        // Self mode sends neither — the backend resolves the logged-in learner.

        const res = await scoreManagerApi.getCaBreakdown(body);
        const data = res?.data;
        if (cancelled) return;
        if (data?.status) {
          setPayload(data.data || null);
          setSelectedCaIndex(data.data?.ca_index ?? '');
        } else {
          setError(data?.message || 'Failed to load CA breakdown.');
          setPayload(null);
        }
      } catch (err) {
        if (cancelled) return;
        console.error('Failed to fetch CA breakdown:', err);
        if (err?.response?.data?.reason === 'payment_required') {
          setPaymentRequired(true);
        } else {
          setError(err?.response?.data?.message || 'Failed to load CA breakdown.');
        }
        setPayload(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
    // selectedCaIndex is intentionally a dependency — switching CA type is a
    // real backend refetch (no client-side slicing of pre-fetched data).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [termsReady, effectiveSessionTermId, studentRegistrationId, userId, classArmId, selectedCaIndex]);

  const caOptions = payload?.ca_options || [];
  const student = payload?.user_details || null;
  const caConfig = selectedCaIndex === '' ? null : caOptions[selectedCaIndex] || null;

  // Each subject's `ca` is already resolved server-side for the selected CA
  // type (CaBreakdownController only scores the requested ca_index) — no
  // client-side slicing of an "all types" payload.
  const subjectRows = payload?.subjects || [];

  const displayRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return subjectRows;
    return subjectRows.filter((s) => (s.subject_name || '').toLowerCase().includes(q));
  }, [subjectRows, search]);

  // True when at least one subject has an uploaded CA total for the selected
  // CA type — drives the "no scores yet" notice and hides the print/totals.
  const hasAnyScore = subjectRows.some((s) => s.ca?.total !== null && s.ca?.total !== undefined);

  const totalScore = caConfig
    ? subjectRows.reduce((sum, s) => sum + Number(s.ca?.total || 0), 0)
    : 0;
  const gradedCount = caConfig
    ? subjectRows.filter((s) => s.ca?.total !== null && s.ca?.total !== undefined).length
    : 0;
  const average = gradedCount > 0 ? +(Math.round((totalScore / gradedCount) * 100) / 100) : 0;
  const averagePercent =
    caConfig && caConfig.max_score > 0 ? Math.round((average / caConfig.max_score) * 1000) / 10 : 0;

  // ── Insights (real, derived from this student's own CA scores) — the
  // same "deterministic, rule-based, labelled AI" convention used by the
  // Report Card's Detailed Performance Insights (see
  // ResultDossierController::buildInsights() / CommentBankService).
  const scoredSubjects = subjectRows.filter(
    (s) => s.ca?.total !== null && s.ca?.total !== undefined,
  );
  const highestScore = scoredSubjects.length
    ? Math.max(...scoredSubjects.map((s) => s.ca.total))
    : null;
  const lowestScore = scoredSubjects.length
    ? Math.min(...scoredSubjects.map((s) => s.ca.total))
    : null;
  const sortedByPercent = [...scoredSubjects].sort(
    (a, b) => (b.ca?.percent ?? 0) - (a.ca?.percent ?? 0),
  );
  const needsAttentionSubjects = scoredSubjects.filter(
    (s) => (s.ca?.percent ?? 0) < ATTENTION_BENCHMARK,
  );
  const strongSubjects = sortedByPercent.slice(0, 3);
  const weakSubjects = [...needsAttentionSubjects]
    .sort((a, b) => (a.ca?.percent ?? 0) - (b.ca?.percent ?? 0))
    .slice(0, 2);

  const barOptions = {
    chart: { type: 'bar', toolbar: { show: false }, fontFamily: theme.typography.fontFamily },
    plotOptions: {
      bar: {
        borderRadius: 4,
        columnWidth: '55%',
        distributed: true,
        dataLabels: { position: 'top' },
      },
    },
    colors: scoredSubjects.map((s) =>
      (s.ca?.percent ?? 0) >= ATTENTION_BENCHMARK
        ? '#22C55E'
        : (s.ca?.percent ?? 0) >= 50
          ? '#F59E0B'
          : '#DC2626',
    ),
    dataLabels: {
      enabled: true,
      offsetY: -18,
      style: { fontSize: '10px', fontWeight: 700, colors: [isDark ? '#E5E7EB' : '#111827'] },
    },
    xaxis: {
      categories: scoredSubjects.map((s) => s.subject_code || s.subject_name),
      labels: { style: { fontWeight: 700 } },
    },
    yaxis: { max: caConfig?.max_score || undefined, labels: { formatter: (v) => Math.round(v) } },
    legend: { show: false },
    tooltip: {
      y: { formatter: (v, opts) => `${scoredSubjects[opts.dataPointIndex]?.subject_name}: ${v}` },
    },
    theme: { mode: isDark ? 'dark' : 'light' },
  };
  const barSeries = [{ name: 'CA Score', data: scoredSubjects.map((s) => s.ca.total) }];

  const handlePrint = async () => {
    if (selectedCaIndex === '') return;
    setPrinting(true);
    try {
      const body = {
        session_term_id: effectiveSessionTermId ? Number(effectiveSessionTermId) : undefined,
        class_arm_id: classArmId ? Number(classArmId) : undefined,
        ca_index: selectedCaIndex,
      };
      if (studentRegistrationId) body.student_registration_id = Number(studentRegistrationId);
      else if (userId) body.user_id = userId;

      const res = await scoreManagerApi.printCaBreakdown(body);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => window.URL.revokeObjectURL(url), 60000);
    } catch (err) {
      console.error('Failed to generate CA report PDF:', err);
      showSnackbar('Failed to generate the C.A report PDF', 'error');
    } finally {
      setPrinting(false);
    }
  };

  // Both export formats are real backend documents — a full school
  // letterhead, the same stat/AI-insight figures as the on-screen page, and
  // (for Excel) the school logo embedded as an actual image — never a
  // client-side CSV dump of whatever happens to be in memory.
  const [exportAnchor, setExportAnchor] = useState(null);
  const [exporting, setExporting] = useState(false);

  const handleExportExcel = async () => {
    if (selectedCaIndex === '') return;
    setExportAnchor(null);
    setExporting(true);
    try {
      const body = {
        session_term_id: effectiveSessionTermId ? Number(effectiveSessionTermId) : undefined,
        class_arm_id: classArmId ? Number(classArmId) : undefined,
        ca_index: selectedCaIndex,
      };
      if (studentRegistrationId) body.student_registration_id = Number(studentRegistrationId);
      else if (userId) body.user_id = userId;

      const res = await scoreManagerApi.exportCaBreakdownExcel(body);
      const url = window.URL.createObjectURL(
        new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = `ca-breakdown-${(student?.lname || 'student').replace(/\s+/g, '-')}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      showSnackbar('CA breakdown exported');
    } catch (err) {
      console.error('Failed to export CA breakdown to Excel:', err);
      showSnackbar('Failed to export the CA breakdown', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleExportPdf = () => {
    setExportAnchor(null);
    handlePrint();
  };

  // ── Self mode: still resolving the learner's registration, or the first
  // breakdown fetch is in flight — skeleton matches the real layout so the
  // page never flashes a bare spinner.
  if ((isSelfMode && !termsLoaded) || (loading && !payload)) {
    return (
      <Paper
        elevation={0}
        sx={{
          borderRadius: '14px',
          border: '1px solid',
          borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
        }}
      >
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Skeleton width={260} height={28} />
        </Box>
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 5 }}>
              <Skeleton width="80%" />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <Skeleton width="60%" />
            </Grid>
            <Grid size={{ xs: 12, sm: 3 }}>
              <Skeleton width="50%" />
            </Grid>
          </Grid>
        </Box>
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider', display: 'flex', gap: 2 }}>
          <Skeleton variant="rounded" width={150} height={40} />
          <Skeleton variant="rounded" width={150} height={40} />
          <Skeleton variant="rounded" width={150} height={40} />
        </Box>
        <ContentSkeleton />
      </Paper>
    );
  }

  // ── Self mode: this account has never been registered ──────
  if (isSelfMode && myTerms.length === 0 && !payload) {
    return (
      <Paper
        elevation={0}
        sx={{
          borderRadius: '14px',
          border: '1px solid',
          borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
        }}
      >
        <Box sx={{ p: 5, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary" fontWeight={600}>
            {error || 'No student registration found for your account.'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Your Continuous Assessment sheet appears here once the school registers you for a term.
          </Typography>
        </Box>
      </Paper>
    );
  }

  if (paymentRequired) {
    return (
      <Paper
        elevation={0}
        sx={{
          borderRadius: '14px',
          border: '1px solid',
          borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
        }}
      >
        <Box sx={{ p: { xs: 3, sm: 5 }, textAlign: 'center' }}>
          <IconLock size={48} color={isDark ? '#fff' : '#94a3b8'} style={{ marginBottom: 12 }} />
          <Alert severity="warning" sx={{ textAlign: 'left', mb: 2 }}>
            <Typography variant="subtitle2" fontWeight={900}>
              Payment Required
            </Typography>
            You must clear your outstanding fees before you can view your results for this term.
          </Alert>
          <Button variant="contained" size="small" onClick={() => navigate('/pay-school-fees')}>
            Go to Payments
          </Button>
        </Box>
      </Paper>
    );
  }

  if (error) {
    return (
      <Paper
        elevation={0}
        sx={{
          borderRadius: '14px',
          border: '1px solid',
          borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
        }}
      >
        <Box sx={{ p: 4 }}>
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={() => window.location.reload()}>
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        </Box>
      </Paper>
    );
  }

  if (!payload) {
    return (
      <Paper
        elevation={0}
        sx={{
          borderRadius: '14px',
          border: '1px solid',
          borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
        }}
      >
        <Box sx={{ p: 5, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary" fontWeight={600}>
            No student data found.
          </Typography>
        </Box>
      </Paper>
    );
  }

  return (
    <Paper
      elevation={0}
      sx={{
        borderRadius: '14px',
        border: '1px solid',
        borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
      }}
    >
      {/* ── Card Header ──────────────────────────────────────── */}
      <Box
        sx={{
          p: 2,
          borderBottom: 1,
          borderColor: 'divider',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Typography variant="h6" fontWeight={800}>
          {caConfig && student
            ? `CA Report — ${student.class_name} ${student.arm_name} • ${student.lname} ${student.fname}`
            : 'Student C.A Scores'}
        </Typography>
        {caConfig && hasAnyScore && (
          <Button
            variant="contained"
            size="small"
            startIcon={<IconPrinter size={16} />}
            onClick={handlePrint}
            disabled={printing}
          >
            {printing ? 'Preparing PDF...' : 'Print C.A Result'}
          </Button>
        )}
      </Box>

      {/* ── Student Info ────────────────────────────────────── */}
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Grid container spacing={2} alignItems="center">
          <Grid size={{ xs: 12, sm: 5 }}>
            <Typography variant="h6" color="text.dark" fontWeight={800}>
              Name Of Student:{' '}
              <strong>
                {student.lname} {student.fname} {student.mname}
              </strong>
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Typography variant="h6" color="text.dark" fontWeight={800}>
              Student Class:{' '}
              <strong>
                {student.class_name} {student.arm_name}
              </strong>
            </Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <Typography variant="h6" color="text.dark" fontWeight={800}>
              Student ID: <strong>{student.user_id}</strong>
            </Typography>
          </Grid>
        </Grid>
      </Box>

      {/* ── Academic Session / Term / CA Type Filters ──────────── */}
      <Box sx={{ p: 2, borderBottom: caConfig ? 1 : 0, borderColor: 'divider' }}>
        <Grid container spacing={2} alignItems="center">
          {isSelfMode && sessionOptions.length > 0 && (
            <>
              <Grid size={{ xs: 12, sm: 3 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Academic Session</InputLabel>
                  <Select
                    value={selfSelectedSessionName}
                    label="Academic Session"
                    onChange={(e) => handleSelfSessionChange(e.target.value)}
                  >
                    {sessionOptions.map((r) => (
                      <MenuItem key={r.session_name} value={r.session_name}>
                        {r.session_name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 3 }}>
                <FormControl fullWidth size="small" disabled={selfTermOptions.length === 0}>
                  <InputLabel>Term</InputLabel>
                  <Select
                    value={selfSelectedRegistration?.term_name || ''}
                    label="Term"
                    onChange={(e) => handleSelfTermChange(e.target.value)}
                  >
                    {selfTermOptions.map((r) => (
                      <MenuItem key={r.session_term_id} value={r.term_name}>
                        {r.term_name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </>
          )}
          {!isSelfMode && (
            <>
              <Grid size={{ xs: 12, sm: 3 }}>
                <FormControl fullWidth size="small" disabled={identitySessionOptions.length === 0}>
                  <InputLabel>Academic Session</InputLabel>
                  <Select
                    value={identitySelectedSessionName}
                    label="Academic Session"
                    onChange={(e) => handleIdentitySessionChange(e.target.value)}
                  >
                    {identitySessionOptions.map((r) => (
                      <MenuItem key={r.session_name} value={r.session_name}>
                        {r.session_name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 3 }}>
                <FormControl fullWidth size="small" disabled={identityTermOptions.length === 0}>
                  <InputLabel>Term</InputLabel>
                  <Select
                    value={identitySelectedRegistration?.term_name || ''}
                    label="Term"
                    onChange={(e) => handleIdentityTermChange(e.target.value)}
                  >
                    {identityTermOptions.map((r) => (
                      <MenuItem key={r.session_term_id} value={r.term_name}>
                        {r.term_name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </>
          )}
          <Grid size={{ xs: 12, sm: 3 }}>
            <FormControl fullWidth size="small">
              <InputLabel>CA Type</InputLabel>
              <Select
                value={selectedCaIndex}
                label="CA Type"
                onChange={(e) =>
                  setSelectedCaIndex(e.target.value === '' ? '' : Number(e.target.value))
                }
              >
                <MenuItem value="">--Select Type--</MenuItem>
                {caOptions.map((ca, i) => (
                  <MenuItem key={ca.display_name || i} value={i}>
                    {ca.display_name || `CA${i + 1}`}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
        {caOptions.length === 0 && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            {isSelfMode
              ? 'Continuous assessment has not been set up for this term yet. Please check back later or contact your school.'
              : 'No CA types are configured for this session/term. Configure marks in Result Setup first.'}
          </Alert>
        )}
      </Box>

      {/* ── Stat cards + Subject Performance + AI Insight + Table ── */}
      {loading && caOptions.length > 0 ? (
        <ContentSkeleton />
      ) : (
        caConfig && (
          <Box sx={{ p: 3 }}>
            {!hasAnyScore && (
              <Alert severity="info" sx={{ mb: 2 }}>
                {isSelfMode
                  ? 'No CA scores have been uploaded yet for this term. Your scores will appear here once your teachers upload them.'
                  : 'No CA scores have been uploaded for this student yet.'}
              </Alert>
            )}

            {hasAnyScore && (
              <>
                <Grid container spacing={1.5} sx={{ mb: 2 }}>
                  <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
                    <StatTile
                      icon={<IconBooks size={20} color="#fff" />}
                      bg="#7C3AED"
                      color="#7C3AED"
                      value={scoredSubjects.length}
                      label="Subjects Assessed"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
                    <StatTile
                      icon={<IconChartBar size={20} color="#fff" />}
                      bg="#2563EB"
                      color="#2563EB"
                      value={`${average} / ${caConfig.max_score}`}
                      label={`Average CA Score (${averagePercent}%)`}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
                    <StatTile
                      icon={<IconTrophy size={20} color="#fff" />}
                      bg="#16A34A"
                      color="#16A34A"
                      value={`${highestScore ?? '-'} / ${caConfig.max_score}`}
                      label="Highest Score"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
                    <StatTile
                      icon={<IconTrendingDown size={20} color="#fff" />}
                      bg="#DC2626"
                      color="#DC2626"
                      value={`${lowestScore ?? '-'} / ${caConfig.max_score}`}
                      label="Lowest Score"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
                    <StatTile
                      icon={<IconAlertTriangle size={20} color="#fff" />}
                      bg="#D97706"
                      color="#D97706"
                      value={needsAttentionSubjects.length}
                      label="Subjects Need Attention"
                    />
                  </Grid>
                </Grid>

                <Grid container spacing={1.5} sx={{ mb: 2 }} alignItems="stretch">
                  <Grid size={{ xs: 12, md: 7 }}>
                    <Paper
                      elevation={0}
                      sx={{
                        p: 1.5,
                        borderRadius: '10px',
                        border: '1px solid',
                        borderColor: 'divider',
                        height: '100%',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, mb: 1 }}>
                        <IconChartBar size={18} color="#7C3AED" />
                        <Typography variant="subtitle2" fontWeight={800}>
                          Subject Performance (CA Score out of {caConfig.max_score})
                        </Typography>
                      </Box>
                      <Chart options={barOptions} series={barSeries} type="bar" height={260} />
                    </Paper>
                  </Grid>
                  <Grid size={{ xs: 12, md: 5 }}>
                    <Paper
                      elevation={0}
                      sx={{
                        position: 'relative',
                        overflow: 'visible',
                        p: 1.5,
                        borderRadius: '10px',
                        border: '1px solid',
                        borderColor: isDark ? 'rgba(124,58,237,0.35)' : '#DDD6FE',
                        bgcolor: isDark ? 'rgba(124,58,237,0.08)' : '#F5F3FF',
                        height: '100%',
                      }}
                    >
                      <Box
                        sx={{
                          position: 'absolute',
                          top: -12,
                          right: 16,
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          bgcolor: '#7C3AED',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 2px 6px rgba(124,58,237,0.5)',
                        }}
                      >
                        <IconRobotFace size={17} color="#fff" />
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1.25 }}>
                        <IconSparkles size={18} color="#7C3AED" />
                        <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#6D28D9' }}>
                          AI Insight (CA Performance)
                        </Typography>
                      </Box>

                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.75, mb: 1 }}>
                        <IconCircleCheck
                          size={16}
                          color="#16A34A"
                          style={{ marginTop: 2, flexShrink: 0 }}
                        />
                        <Typography variant="body2" fontWeight={700}>
                          <Typography component="span" fontWeight={800} sx={{ color: '#16A34A' }}>
                            Strengths:{' '}
                          </Typography>
                          {strongSubjects.length > 0
                            ? `Strong performance in ${strongSubjects.map((s) => `${s.subject_name} (${s.ca.total}/${caConfig.max_score})`).join(', ')}.`
                            : 'No scores yet to highlight.'}
                        </Typography>
                      </Box>

                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.75, mb: 1 }}>
                        <IconTarget
                          size={16}
                          color="#D97706"
                          style={{ marginTop: 2, flexShrink: 0 }}
                        />
                        <Typography variant="body2" fontWeight={700}>
                          <Typography component="span" fontWeight={800} sx={{ color: '#D97706' }}>
                            Areas to Improve:{' '}
                          </Typography>
                          {weakSubjects.length > 0
                            ? `${weakSubjects.map((s) => `${s.subject_name} (${s.ca.total}/${caConfig.max_score})`).join(' and ')} ${weakSubjects.length > 1 ? 'are' : 'is'} below the class benchmark.`
                            : 'No subjects currently below the benchmark.'}
                        </Typography>
                      </Box>

                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.75 }}>
                        <IconClipboardList
                          size={16}
                          color="#2563EB"
                          style={{ marginTop: 2, flexShrink: 0 }}
                        />
                        <Typography variant="body2" fontWeight={700}>
                          <Typography component="span" fontWeight={800} sx={{ color: '#2563EB' }}>
                            Next Step:{' '}
                          </Typography>
                          {weakSubjects.length > 0
                            ? `Revise key topics in ${weakSubjects.map((s) => s.subject_name).join(' and ')}, and complete the next CA practice tasks.`
                            : 'Keep up the consistent revision across all subjects.'}
                        </Typography>
                      </Box>
                    </Paper>
                  </Grid>
                </Grid>
              </>
            )}

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, mb: 1 }}>
              <IconClipboardList size={18} color="#16A34A" />
              <Typography variant="subtitle2" fontWeight={800}>
                CA Breakdown by Subject
              </Typography>
              <Box sx={{ flexGrow: 1 }} />
              <TextField
                size="small"
                placeholder="Search subject…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{ width: 200 }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <IconSearch size={15} />
                    </InputAdornment>
                  ),
                }}
              />
              <Button
                size="small"
                variant="outlined"
                startIcon={<IconDownload size={15} />}
                endIcon={<IconChevronDown size={14} />}
                onClick={(e) => setExportAnchor(e.currentTarget)}
                disabled={!hasAnyScore || exporting}
              >
                {exporting ? 'Exporting...' : 'Export'}
              </Button>
              <Menu
                anchorEl={exportAnchor}
                open={Boolean(exportAnchor)}
                onClose={() => setExportAnchor(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
              >
                <MenuItem onClick={handleExportExcel}>
                  <IconFileSpreadsheet size={16} style={{ marginRight: 8 }} color="#16A34A" />
                  Export as Excel
                </MenuItem>
                <MenuItem onClick={handleExportPdf}>
                  <IconFileTypePdf size={16} style={{ marginRight: 8 }} color="#DC2626" />
                  Export as PDF
                </MenuItem>
              </Menu>
              {hasAnyScore && (
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<IconPrinter size={15} />}
                  onClick={handlePrint}
                  disabled={printing}
                >
                  Print
                </Button>
              )}
            </Box>

            <TableContainer
              sx={{
                overflowX: 'auto',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 1,
              }}
            >
              <Table stickyHeader size="small" sx={{ whiteSpace: 'nowrap' }}>
                <TableHead>
                  <TableRow>
                    <TableCell
                      sx={{
                        fontWeight: 800,
                        bgcolor: isDark ? 'grey.900' : 'grey.50',
                        ...cellBorderSx,
                        width: '3%',
                      }}
                    >
                      #
                    </TableCell>
                    <TableCell
                      sx={{
                        fontWeight: 800,
                        bgcolor: isDark ? 'grey.900' : 'grey.50',
                        ...cellBorderSx,
                      }}
                    >
                      Subject
                    </TableCell>
                    {(caConfig.entities || []).map((ent) => (
                      <TableCell
                        key={ent.display_name}
                        sx={{
                          fontWeight: 800,
                          bgcolor: isDark ? 'grey.900' : 'grey.50',
                          ...cellBorderSx,
                        }}
                        align="center"
                      >
                        {ent.display_name}({ent.max_score})
                      </TableCell>
                    ))}
                    <TableCell
                      sx={{
                        fontWeight: 800,
                        bgcolor: isDark ? 'grey.900' : 'grey.50',
                        ...cellBorderSx,
                      }}
                      align="center"
                    >
                      Total Score({caConfig.max_score})
                    </TableCell>
                    <TableCell
                      sx={{
                        fontWeight: 800,
                        bgcolor: isDark ? 'grey.900' : 'grey.50',
                        ...cellBorderSx,
                        minWidth: 160,
                      }}
                      align="center"
                    >
                      Percentage(100%)
                    </TableCell>
                    <TableCell
                      sx={{ fontWeight: 800, bgcolor: isDark ? 'grey.900' : 'grey.50' }}
                      align="center"
                    >
                      Grade
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {displayRows.length === 0 && (
                    <TableRow>
                      <TableCell
                        colSpan={(caConfig.entities || []).length + 5}
                        align="center"
                        sx={{ py: 5 }}
                      >
                        <Typography variant="body1" color="text.secondary" fontWeight={700}>
                          {search
                            ? 'No subjects match your search.'
                            : 'No registered subjects found for this student.'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {displayRows.map((sub, i) => {
                    const percent = sub.ca?.percent;
                    const submitted = sub.ca?.total !== null && sub.ca?.total !== undefined;
                    return (
                      <TableRow key={sub.subject_id ?? i} hover>
                        <TableCell sx={cellBorderSx}>{i + 1}</TableCell>
                        <TableCell sx={{ ...cellBorderSx, fontWeight: 700 }}>
                          {sub.subject_name}
                        </TableCell>
                        {(sub.ca?.entities || caConfig.entities || []).map((ent, ei) => (
                          <TableCell
                            key={ei}
                            align="center"
                            sx={{ ...cellBorderSx, fontWeight: 700 }}
                          >
                            {ent.score ?? '-'}
                          </TableCell>
                        ))}
                        <TableCell align="center" sx={{ ...cellBorderSx, fontWeight: 800 }}>
                          {sub.ca?.total ?? '-'}
                        </TableCell>
                        <TableCell align="center" sx={{ ...cellBorderSx, minWidth: 160 }}>
                          {submitted ? (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Typography variant="caption" fontWeight={800} sx={{ minWidth: 38 }}>
                                {percent}%
                              </Typography>
                              <LinearProgress
                                variant="determinate"
                                value={Math.min(100, percent ?? 0)}
                                sx={{
                                  flexGrow: 1,
                                  height: 7,
                                  borderRadius: 999,
                                  bgcolor: isDark ? 'rgba(255,255,255,0.08)' : '#E5E7EB',
                                  '& .MuiLinearProgress-bar': {
                                    borderRadius: 999,
                                    bgcolor:
                                      (percent ?? 0) >= ATTENTION_BENCHMARK
                                        ? '#22C55E'
                                        : (percent ?? 0) >= 50
                                          ? '#F59E0B'
                                          : '#DC2626',
                                  },
                                }}
                              />
                            </Box>
                          ) : (
                            <Typography variant="caption" fontWeight={700} color="text.secondary">
                              Not Submitted
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell align="center">
                          {sub.ca?.grade ? (
                            <Box
                              sx={{
                                display: 'inline-block',
                                px: 1.25,
                                py: 0.25,
                                borderRadius: '999px',
                                bgcolor: gradeColor(sub.ca.grade),
                                color: '#fff',
                                fontWeight: 800,
                                fontSize: '0.75rem',
                              }}
                            >
                              {sub.ca.grade}
                            </Box>
                          ) : (
                            <Typography variant="caption" fontWeight={700} color="text.secondary">
                              —
                            </Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
                {hasAnyScore && (
                  <TableBody>
                    <TableRow sx={{ bgcolor: isDark ? 'rgba(34,197,94,0.08)' : '#F0FDF4' }}>
                      <TableCell sx={cellBorderSx} />
                      <TableCell sx={{ ...cellBorderSx, fontWeight: 800 }}>
                        Overall (Submitted Subjects)
                      </TableCell>
                      {(caConfig.entities || []).map((ent, ei) => (
                        <TableCell key={ei} sx={cellBorderSx} />
                      ))}
                      <TableCell align="center" sx={{ ...cellBorderSx, fontWeight: 800 }}>
                        {totalScore}
                      </TableCell>
                      <TableCell align="center" sx={{ ...cellBorderSx, fontWeight: 800 }}>
                        {averagePercent}%
                      </TableCell>
                      <TableCell align="center">
                        {gradedCount > 0 && (
                          <Box
                            sx={{
                              display: 'inline-block',
                              px: 1.25,
                              py: 0.25,
                              borderRadius: '999px',
                              bgcolor: gradeColor(subjectRows.find((s) => s.ca?.grade)?.ca?.grade),
                              color: '#fff',
                              fontWeight: 800,
                              fontSize: '0.75rem',
                            }}
                          >
                            {sortedByPercent[0]?.ca?.grade ?? '-'}
                          </Box>
                        )}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                )}
              </Table>
            </TableContainer>
          </Box>
        )
      )}

      {/* ── Empty State ─────────────────────────────────────── */}
      {!caConfig && caOptions.length > 0 && (
        <Box sx={{ p: 5, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary" fontWeight={600}>
            Please select a CA type to view result
          </Typography>
        </Box>
      )}

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        sx={{ zIndex: (theme) => theme.zIndex.modal + 9999 }}
      >
        <Alert
          onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
          severity={snackbar.severity}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Paper>
  );
};

export default CaBreakdownTab;
