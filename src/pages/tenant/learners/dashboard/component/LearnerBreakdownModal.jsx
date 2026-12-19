import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Chip,
  TextField,
  InputAdornment,
  MenuItem,
  TableContainer,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableFooter,
  TablePagination,
  CircularProgress,
  Alert,
} from '@mui/material';
import { Search as SearchIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import tenantApi from '@/api/tenant/tenant_api';
import {
  fetchTenantSessions,
  fetchSessionTerms,
  fetchActiveTenantSessionTerm,
} from '@/api/tenant/session-term/sessionTermApi';

// Fallback titles until the backend returns a `title`.
const TITLES = {
  subjects: 'Subject Performance',
  results: 'Recent Results',
  attendance: 'Attendance Records',
  fees: 'My Fees',
  wallet: 'Wallet Transactions',
  assignments_submitted: 'Assignments Submitted',
  quizzes_taken: 'Quizzes Taken',
  tests_exams_taken: 'Tests / Exams Taken',
  resources_accessed: 'Resources Accessed',
  submission_rate: 'Submission Rate',
  quiz_average_score: 'Quiz Average Score',
  overall_average_score: 'Overall Average Score',
  subject_strength: 'Subject Strength',
  class_standing: 'Class Standing',
};

/**
 * Learner stat-card breakdown modal.
 *
 * Clicking a stat card opens a paginated table for that card, fetched from
 * /dashboard/learner/overview-breakdown. Supports:
 *   - `search`      → text filter sent to the backend
 *   - `sessionTerm` → optional preselected term (the stat cards reflect the
 *                     active term, so this is usually left empty and the
 *                     learner picks a session + term inside the modal)
 *   - `type`        → drives the column layout (see columnsFor)
 *
 * Session and term are two separate dropdowns (session first, term cascades
 * from it) — same split pattern used across the rest of the dashboard —
 * rather than one combined "2025/2026 · 1st Term" select.
 */
const LearnerBreakdownModal = ({ open, type, onClose, sessionTerm, academicOverview = {} }) => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [sessions, setSessions] = useState([]);
  const [sessionId, setSessionId] = useState('');
  const [terms, setTerms] = useState([]);
  const [sessionTermId, setSessionTermId] = useState(sessionTerm || '');
  const searchTimer = useRef(null);

  // Load this tenant's sessions once, and default to the active session (the
  // same term the stat cards reflect) the first time this loads.
  useEffect(() => {
    let mounted = true;
    Promise.all([fetchTenantSessions({ pagination: false }), fetchActiveTenantSessionTerm()])
      .then(([sessionsRes, activeRes]) => {
        if (!mounted) return;
        setSessions(sessionsRes?.data || []);
        const active = activeRes?.data;
        if (active?.session_id) setSessionId((prev) => prev || active.session_id);
      })
      .catch((err) => console.error('Failed to fetch sessions:', err));
    return () => {
      mounted = false;
    };
  }, []);

  // Terms cascade from the selected session. Keeps the current term if it's
  // still in the new list, otherwise falls back to the session's first term.
  useEffect(() => {
    if (!sessionId) {
      setTerms([]);
      return;
    }
    let mounted = true;
    fetchSessionTerms(sessionId)
      .then((res) => {
        if (!mounted) return;
        const list = res?.data || [];
        setTerms(list);
        setSessionTermId((prev) =>
          list.some((t) => String(t.id) === String(prev)) ? prev : String(list[0]?.id || ''),
        );
      })
      .catch((err) => console.error('Failed to fetch terms for session:', err));
    return () => {
      mounted = false;
    };
  }, [sessionId]);

  const LOCAL_TYPES = [
    'assignments_submitted',
    'quizzes_taken',
    'tests_exams_taken',
    'resources_accessed',
    'submission_rate',
    'quiz_average_score',
    'overall_average_score',
    'subject_strength',
    'class_standing',
  ];
  const isLocal = LOCAL_TYPES.includes(type);

  // Reset pagination + search whenever the modal opens for a (possibly new) type.
  useEffect(() => {
    if (!open || !type) return;
    setPage(0);
    setSearch('');
    setSearchInput('');
  }, [open, type]);

  // Refetch whenever the modal is open and any of these actually change —
  // single source of truth for the data request, so every filter/pagination
  // handler below just updates state instead of also calling fetch itself.
  useEffect(() => {
    if (!open || !type || isLocal || !sessionTermId) return () => {};

    let cancelled = false;
    setLoading(true);

    tenantApi
      .get('/dashboard/learner/overview-breakdown', {
        params: {
          type,
          page: page + 1,
          per_page: rowsPerPage,
          search: search || undefined,
          session_term_id: sessionTermId,
        },
      })
      .then((res) => {
        if (!cancelled) setData(res.data?.status ? res.data.data : null);
      })
      .catch((err) => {
        console.error('Failed to fetch learner overview breakdown:', err);
        if (!cancelled) setData(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, type, isLocal, page, rowsPerPage, search, sessionTermId]);

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchInput(value);

    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setSearch(value);
      setPage(0);
    }, 400);
  };

  const handleSessionChange = (e) => {
    setSessionId(e.target.value);
    setPage(0);
  };

  const handleTermChange = (e) => {
    setSessionTermId(e.target.value);
    setPage(0);
  };

  const handleChangePage = (_, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (e) => {
    setRowsPerPage(parseInt(e.target.value, 10));
    setPage(0);
  };

  const rows = data?.rows || [];
  const title = data?.title || TITLES[type] || 'Breakdown';
  const total = data?.total || 0;

  // ── Local breakdown rows for the Academic Overview cards (mocked data) ──
  const overviewRows = (() => {
    if (
      type !== 'assignments_submitted' &&
      type !== 'quizzes_taken' &&
      type !== 'tests_exams_taken' &&
      type !== 'resources_accessed' &&
      type !== 'submission_rate' &&
      type !== 'quiz_average_score' &&
      type !== 'overall_average_score' &&
      type !== 'subject_strength' &&
      type !== 'class_standing'
    ) {
      return [];
    }
    const subjects = Array.isArray(academicOverview.subjects) ? academicOverview.subjects : [];
    switch (type) {
      case 'assignments_submitted':
      case 'quizzes_taken':
      case 'tests_exams_taken':
      case 'resources_accessed':
        return subjects.length
          ? subjects.map((s, i) => ({
              id: `${type}_${i}`,
              subject: s.subject || `Subject ${i + 1}`,
              count: Math.max(1, Math.round((Number(s.score || 0) / 100) * 6)),
            }))
          : [1, 2, 3, 4].map((n) => ({
              id: `${type}_${n}`,
              subject: `Subject ${String.fromCharCode(64 + n)}`,
              count: n,
            }));
      case 'submission_rate':
      case 'quiz_average_score':
      case 'overall_average_score':
      case 'subject_strength':
        return subjects.length
          ? subjects.map((s, i) => ({
              id: `${type}_${i}`,
              subject: s.subject || `Subject ${i + 1}`,
              score: Number(s.score || 0),
            }))
          : [
              { id: `${type}_1`, subject: 'Civic Education', score: 90 },
              { id: `${type}_2`, subject: 'Mathematics', score: 84 },
              { id: `${type}_3`, subject: 'English Language', score: 76 },
            ];
      case 'class_standing':
        return [
          { id: 'cs_1', subject: 'Your Rank', score: 'Top 15%' },
          { id: 'cs_2', subject: 'Class Size', score: '120 students' },
        ];
      default:
        return [];
    }
  })();
  const displayRows = overviewRows.length ? overviewRows : rows;
  const displayTotal = overviewRows.length ? overviewRows.length : total;

  // ── Per-type column definition ────────────────────────────────────
  const columnsFor = () => {
    switch (type) {
      case 'subjects':
        return [
          { key: 'score', label: 'Score', numeric: true, percent: true },
          { key: 'grade', label: 'Grade', chip: true },
        ];
      case 'results':
        return [
          { key: 'type', label: 'Type' },
          { key: 'date', label: 'Date' },
          { key: 'score', label: 'Score', numeric: true, percent: true },
          { key: 'grade', label: 'Grade', chip: true },
        ];
      case 'attendance':
        return [
          { key: 'morning', label: 'Morning', chip: true },
          { key: 'afternoon', label: 'Afternoon', chip: true },
        ];
      case 'fees':
        return [
          { key: 'amount', label: 'Amount', numeric: true, currency: true },
          { key: 'paid', label: 'Paid', numeric: true, currency: true },
          { key: 'balance', label: 'Balance', numeric: true, currency: true },
          { key: 'status', label: 'Status', chip: true },
        ];
      case 'wallet':
        return [
          { key: 'amount', label: 'Amount', numeric: true, currency: true },
          { key: 'status', label: 'Status', chip: true },
          { key: 'date', label: 'Date' },
        ];
      case 'assignments_submitted':
      case 'quizzes_taken':
      case 'tests_exams_taken':
      case 'resources_accessed':
        return [
          { key: 'subject', label: 'Subject' },
          { key: 'count', label: 'Count', numeric: true },
        ];
      case 'submission_rate':
      case 'quiz_average_score':
      case 'overall_average_score':
      case 'subject_strength':
        return [
          { key: 'subject', label: 'Subject' },
          { key: 'score', label: 'Score', numeric: true, percent: true },
        ];
      case 'class_standing':
        return [
          { key: 'subject', label: 'Subject' },
          { key: 'score', label: 'Value' },
        ];
      default:
        return [];
    }
  };
  const columns = columnsFor();

  const formatValue = (row, col) => {
    const v = row[col.key];
    if (col.currency) return `₦${Number(v || 0).toLocaleString('en-NG')}`;
    if (col.percent) return `${Number(v || 0).toFixed(1)}%`;
    if (col.numeric) return Number(v || 0).toLocaleString();
    return v || '—';
  };

  // Row label — attendance keys by its date; everything else by its name-ish
  // field so the first column never renders as a bare dash.
  const rowName = (row) =>
    row.subject || row.title || row.payment_name || row.description || row.date || '—';

  // First-column header, matching what rowName renders per type.
  const firstColLabel =
    type === 'attendance'
      ? 'Date'
      : type === 'fees'
        ? 'Payment'
        : type === 'wallet'
          ? 'Transaction'
          : type === 'subjects'
            ? 'Subject'
            : type === 'results'
              ? 'Result'
              : type === 'assignments_submitted' ||
                  type === 'quizzes_taken' ||
                  type === 'tests_exams_taken' ||
                  type === 'resources_accessed' ||
                  type === 'submission_rate' ||
                  type === 'quiz_average_score' ||
                  type === 'overall_average_score' ||
                  type === 'subject_strength' ||
                  type === 'class_standing'
                ? 'Subject'
                : 'Name';

  const chipColor = (value) => {
    const v = String(value || '').toLowerCase();
    if (['present', 'complete', 'approved', 'active', 'paid', 'a', 'b'].includes(v))
      return 'success';
    if (['absent', 'late', 'declined', 'incomplete', 'pending', 'c', 'd'].includes(v))
      return 'warning';
    if (v === 'f') return 'error';
    return 'default';
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle
        sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}
      >
        {title}
        <Chip
          label={`${displayTotal.toLocaleString()} records`}
          color="primary"
          size="small"
          sx={{ ml: 'auto', fontWeight: 700 }}
        />
      </DialogTitle>

      {/* Search + session term filter */}
      <Box
        sx={{
          px: 3,
          pt: 1,
          pb: 1,
          display: 'flex',
          gap: 1.5,
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        <TextField
          size="small"
          placeholder="Search…"
          value={searchInput}
          onChange={handleSearchChange}
          sx={{ flex: '1 1 220px', maxWidth: 320 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
        <TextField
          select
          size="small"
          label="Session"
          value={sessionId}
          onChange={handleSessionChange}
          sx={{ flex: '1 1 140px', maxWidth: 160 }}
        >
          {sessions.map((s) => (
            <MenuItem key={s.id} value={s.id}>
              {s.session_name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Term"
          value={sessionTermId}
          onChange={handleTermChange}
          disabled={terms.length === 0}
          sx={{ flex: '1 1 140px', maxWidth: 160 }}
        >
          {terms.map((t) => (
            <MenuItem key={t.id} value={String(t.id)}>
              {t.term_name}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      <DialogContent dividers>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
            <CircularProgress size={28} />
          </Box>
        ) : !data && !isLocal ? (
          <Alert severity="info">No breakdown data available yet.</Alert>
        ) : displayRows.length === 0 ? (
          <Alert severity="info">No records match your search.</Alert>
        ) : (
          <TableContainer
            elevation={0}
            variant="outlined"
            sx={{ borderRadius: 2, overflowX: 'auto' }}
          >
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>{firstColLabel}</TableCell>
                  {columns.map((col) => (
                    <TableCell key={col.key} align={col.numeric ? 'right' : 'left'}>
                      {col.label}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {displayRows.map((row, i) => (
                  <TableRow key={row.id || i}>
                    <TableCell sx={{ color: 'text.secondary' }}>
                      {page * rowsPerPage + i + 1}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600} lineHeight={1.2}>
                        {rowName(row)}
                      </Typography>
                    </TableCell>
                    {columns.map((col) => (
                      <TableCell key={col.key} align={col.numeric ? 'right' : 'left'}>
                        {col.chip ? (
                          <Chip
                            label={formatValue(row, col)}
                            size="small"
                            color={chipColor(row[col.key])}
                            sx={{ fontSize: 10, height: 20, fontWeight: 700 }}
                          />
                        ) : (
                          formatValue(row, col)
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TablePagination
                    rowsPerPageOptions={[5, 10, 25, 50]}
                    count={displayTotal}
                    rowsPerPage={rowsPerPage}
                    page={page}
                    onPageChange={handleChangePage}
                    onRowsPerPageChange={handleChangeRowsPerPage}
                  />
                </TableRow>
              </TableFooter>
            </Table>
          </TableContainer>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 2.5, py: 1.5 }}>
        <Button onClick={onClose}>Close</Button>
        {type === 'fees' && (
          <Button
            variant="contained"
            onClick={() => {
              onClose();
              navigate('/pay-school-fees');
            }}
          >
            Pay Now
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default LearnerBreakdownModal;
