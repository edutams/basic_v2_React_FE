import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  Skeleton,
  Alert,
  TablePagination,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
  Grid,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material';
import {
  IconBug,
  IconAlertTriangle,
  IconSchool,
  IconClockHour4,
  IconCircleCheck,
  IconX,
  IconExclamationCircle,
  IconTrash,
} from '@tabler/icons-react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import StatCard from '@/components/shared/StatCard';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';
import useNotification from '@/hooks/useNotification';
import {
  fetchErrorLogs,
  fetchErrorLogSchools,
  fetchErrorLogStatistics,
  resolveErrorLog,
  deleteErrorLog,
  clearErrorLogs,
} from '@/api/landlord/errorMonitoring/errorMonitoringApi';

dayjs.extend(relativeTime);

const LEVEL_CHIP_STYLES = {
  emergency: { bgcolor: '#FEF2F2', color: '#991B1B' },
  critical: { bgcolor: '#FEF2F2', color: '#DC2626' },
  alert: { bgcolor: '#FEF3C7', color: '#D97706' },
  error: { bgcolor: '#EFF6FF', color: '#2563EB' },
};

const LevelChip = ({ level }) => (
  <Chip
    label={level}
    size="small"
    sx={{
      ...(LEVEL_CHIP_STYLES[level] || LEVEL_CHIP_STYLES.error),
      fontWeight: 700,
      fontSize: '11px',
      height: 20,
      textTransform: 'capitalize',
    }}
  />
);

const ErrorLogsTab = () => {
  const notify = useNotification();

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [total, setTotal] = useState(0);

  const [schools, setSchools] = useState([]);
  const [schoolFilter, setSchoolFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('open');

  const [stats, setStats] = useState({
    total_unresolved: 0,
    schools_affected: 0,
    critical_count: 0,
    today_count: 0,
    last_seen_at: null,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  const [selectedLog, setSelectedLog] = useState(null);
  const [resolvingId, setResolvingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [clearingAll, setClearingAll] = useState(false);
  const [logPendingDelete, setLogPendingDelete] = useState(null);
  const [clearAllConfirmOpen, setClearAllConfirmOpen] = useState(false);

  useEffect(() => {
    fetchErrorLogSchools()
      .then((res) => setSchools(res?.data || []))
      .catch(() => {
        // Non-fatal — the school filter just stays empty, same posture as
        // DataMigration's own dependency-graph fetch failure handling.
      });
  }, []);

  const loadStats = async () => {
    setStatsLoading(true);
    try {
      const res = await fetchErrorLogStatistics();
      const data = res?.data || {};
      setStats({
        total_unresolved: data.total_unresolved ?? 0,
        schools_affected: data.schools_affected ?? 0,
        critical_count: data.critical_count ?? 0,
        today_count: data.today_count ?? 0,
        last_seen_at: data.last_seen_at ?? null,
      });
    } catch (err) {
      console.error('Failed to fetch error log statistics:', err);
    } finally {
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const params = { page: page + 1, per_page: rowsPerPage };
      if (schoolFilter !== 'all') params.tenant_id = schoolFilter;
      if (levelFilter !== 'all') params.level = levelFilter;
      if (statusFilter !== 'all') params.status = statusFilter;

      const res = await fetchErrorLogs(params);
      const payload = res?.data || {};
      setLogs(payload.data || []);
      setTotal(payload.total || 0);
      setError(null);
    } catch (err) {
      setError('Failed to fetch error logs');
      console.error(err);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, rowsPerPage, schoolFilter, levelFilter, statusFilter]);

  const handleChangePage = (_event, newPage) => setPage(newPage);

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleResolve = async (log) => {
    setResolvingId(log.id);
    try {
      await resolveErrorLog(log.id);
      notify.success('Marked as resolved.');
      setSelectedLog(null);
      await Promise.all([loadLogs(), loadStats()]);
    } catch (err) {
      notify.error('Failed to resolve this error.');
      console.error(err);
    } finally {
      setResolvingId(null);
    }
  };

  const handleDelete = async () => {
    if (!logPendingDelete) return;

    setDeletingId(logPendingDelete.id);
    try {
      await deleteErrorLog(logPendingDelete.id);
      notify.success('Error log cleared.');
      setSelectedLog(null);
      await Promise.all([loadLogs(), loadStats()]);
    } catch (err) {
      notify.error('Failed to clear this error log.');
      console.error(err);
    } finally {
      setDeletingId(null);
      setLogPendingDelete(null);
    }
  };

  const handleClearAll = async () => {
    setClearingAll(true);
    try {
      await clearErrorLogs();
      notify.success('All error logs cleared.');
      setSelectedLog(null);
      setPage(0);
      await Promise.all([loadLogs(), loadStats()]);
    } catch (err) {
      notify.error('Failed to clear all error logs.');
      console.error(err);
    } finally {
      setClearingAll(false);
      setClearAllConfirmOpen(false);
    }
  };

  const schoolName = (tenantId) => {
    if (tenantId === '_central') return 'Central (landlord)';
    const match = schools.find((s) => s.id === tenantId);
    return match?.name || tenantId;
  };

  const lastSeenLabel = useMemo(
    () => (stats.last_seen_at ? dayjs(stats.last_seen_at).fromNow() : 'No errors yet'),
    [stats.last_seen_at],
  );

  return (
    <Box>
      <Grid container spacing={2} mb={3}>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <StatCard
            count={stats.total_unresolved.toLocaleString()}
            label="Unresolved"
            subtitle="Open error types"
            icon={IconBug}
            colorIndex={4}
            loading={statsLoading}
            reserveProgressRow={false}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <StatCard
            count={stats.schools_affected.toLocaleString()}
            label="Schools Affected"
            subtitle="With an open error"
            icon={IconSchool}
            colorIndex={0}
            loading={statsLoading}
            reserveProgressRow={false}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <StatCard
            count={stats.critical_count.toLocaleString()}
            label="Critical/Emergency"
            subtitle="Highest severity, open"
            icon={IconAlertTriangle}
            colorIndex={4}
            loading={statsLoading}
            reserveProgressRow={false}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <StatCard
            count={stats.today_count.toLocaleString()}
            label="Seen Today"
            subtitle="Open error types"
            icon={IconExclamationCircle}
            colorIndex={3}
            loading={statsLoading}
            reserveProgressRow={false}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <StatCard
            count={lastSeenLabel}
            label="Last Error"
            subtitle={stats.last_seen_at ? dayjs(stats.last_seen_at).format('MMM D, YYYY • h:mm A') : '—'}
            icon={IconClockHour4}
            colorIndex={1}
            loading={statsLoading}
            reserveProgressRow={false}
          />
        </Grid>
      </Grid>

      <Paper elevation={0} sx={{ p: 2.5, borderRadius: '16px', border: '1px solid', borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mb: 2.5 }}>
          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel>School</InputLabel>
            <Select
              label="School"
              value={schoolFilter}
              onChange={(e) => {
                setSchoolFilter(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="all">All Schools</MenuItem>
              <MenuItem value="_central">Central (landlord)</MenuItem>
              {schools.map((school) => (
                <MenuItem key={school.id} value={school.id}>
                  {school.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Level</InputLabel>
            <Select
              label="Level"
              value={levelFilter}
              onChange={(e) => {
                setLevelFilter(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="all">All Levels</MenuItem>
              <MenuItem value="error">Error</MenuItem>
              <MenuItem value="critical">Critical</MenuItem>
              <MenuItem value="alert">Alert</MenuItem>
              <MenuItem value="emergency">Emergency</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Status</InputLabel>
            <Select
              label="Status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
            >
              <MenuItem value="open">Open</MenuItem>
              <MenuItem value="resolved">Resolved</MenuItem>
              <MenuItem value="all">All</MenuItem>
            </Select>
          </FormControl>

          <Button
            variant="outlined"
            color="error"
            size="small"
            startIcon={<IconTrash size={16} />}
            disabled={clearingAll || total === 0}
            onClick={() => setClearAllConfirmOpen(true)}
            sx={{ ml: 'auto' }}
          >
            {clearingAll ? 'Clearing…' : 'Clear All'}
          </Button>
        </Box>

        {loading ? (
          <Box sx={{ py: 2 }}>
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} variant="text" height={40} sx={{ mb: 1, borderRadius: 1 }} />
            ))}
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : (
          <>
            <TableContainer sx={{ overflowX: 'auto' }}>
              <Table size="small" stickyHeader sx={{ minWidth: 1000 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ minWidth: 140, fontWeight: 700, py: 0.5 }}>School</TableCell>
                    <TableCell sx={{ minWidth: 90, fontWeight: 700, py: 0.5 }}>Level</TableCell>
                    <TableCell sx={{ minWidth: 280, fontWeight: 700, py: 0.5 }}>Error</TableCell>
                    <TableCell sx={{ minWidth: 90, fontWeight: 700, py: 0.5 }}>Seen</TableCell>
                    <TableCell sx={{ minWidth: 140, fontWeight: 700, py: 0.5 }}>Last Seen</TableCell>
                    <TableCell sx={{ minWidth: 90, fontWeight: 700, py: 0.5 }}>Status</TableCell>
                    <TableCell align="center" sx={{ width: 90, minWidth: 90, fontWeight: 700, py: 0.5 }}>
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {logs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                        <Alert severity="info" sx={{ justifyContent: 'center' }}>
                          No errors found matching the current filters.
                        </Alert>
                      </TableCell>
                    </TableRow>
                  ) : (
                    logs.map((log) => (
                      <TableRow key={log.id} hover>
                        <TableCell sx={{ py: 0.5 }}>
                          <Typography variant="body2" fontWeight={600}>
                            {schoolName(log.tenant_id)}
                          </Typography>
                        </TableCell>

                        <TableCell sx={{ py: 0.5 }}>
                          <LevelChip level={log.level} />
                        </TableCell>

                        <TableCell sx={{ py: 0.5, maxWidth: 380 }}>
                          <Typography variant="body2" fontWeight={600}>
                            {log.exception_class || 'Log message'}
                          </Typography>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 360 }}
                          >
                            {log.message}
                          </Typography>
                        </TableCell>

                        <TableCell sx={{ py: 0.5 }}>
                          <Chip label={`×${log.occurrences}`} size="small" sx={{ fontWeight: 700 }} />
                        </TableCell>

                        <TableCell sx={{ py: 0.5 }}>
                          <Tooltip title={dayjs(log.last_seen_at).format('MMM D, YYYY • h:mm:ss A')}>
                            <Typography variant="caption">{dayjs(log.last_seen_at).fromNow()}</Typography>
                          </Tooltip>
                        </TableCell>

                        <TableCell sx={{ py: 0.5 }}>
                          {log.resolved_at ? (
                            <Chip label="Resolved" size="small" sx={{ bgcolor: '#E6F4EA', color: '#15803D', fontWeight: 700 }} />
                          ) : (
                            <Chip label="Open" size="small" sx={{ bgcolor: '#FEF2F2', color: '#DC2626', fontWeight: 700 }} />
                          )}
                        </TableCell>

                        <TableCell align="center" sx={{ py: 0.5 }}>
                          <Tooltip title="View details">
                            <IconButton size="small" onClick={() => setSelectedLog(log)}>
                              <IconExclamationCircle size={18} color="#6B7280" />
                            </IconButton>
                          </Tooltip>
                          {!log.resolved_at && (
                            <Tooltip title="Mark resolved">
                              <span>
                                <IconButton
                                  size="small"
                                  disabled={resolvingId === log.id}
                                  onClick={() => handleResolve(log)}
                                >
                                  <IconCircleCheck size={18} color="#16A34A" />
                                </IconButton>
                              </span>
                            </Tooltip>
                          )}
                          <Tooltip title="Clear">
                            <span>
                              <IconButton
                                size="small"
                                disabled={deletingId === log.id}
                                onClick={() => setLogPendingDelete(log)}
                              >
                                <IconTrash size={18} color="#DC2626" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              rowsPerPageOptions={[10, 20, 50]}
              component="div"
              count={total}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handleChangePage}
              onRowsPerPageChange={handleChangeRowsPerPage}
            />
          </>
        )}
      </Paper>

      <Dialog open={Boolean(selectedLog)} onClose={() => setSelectedLog(null)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Error Details
          <IconButton onClick={() => setSelectedLog(null)}>
            <IconX size={20} />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {selectedLog && (
            <Box>
              <Table size="small">
                <TableBody>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, width: 150 }}>School</TableCell>
                    <TableCell>{schoolName(selectedLog.tenant_id)}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Level</TableCell>
                    <TableCell><LevelChip level={selectedLog.level} /></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Exception</TableCell>
                    <TableCell>{selectedLog.exception_class || '—'}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Message</TableCell>
                    <TableCell sx={{ wordBreak: 'break-word' }}>{selectedLog.message}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Location</TableCell>
                    <TableCell>{selectedLog.file ? `${selectedLog.file}:${selectedLog.line}` : '—'}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Occurrences</TableCell>
                    <TableCell>{selectedLog.occurrences}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>First Seen</TableCell>
                    <TableCell>{dayjs(selectedLog.first_seen_at).format('MMM D, YYYY • h:mm:ss A')}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Last Seen</TableCell>
                    <TableCell>{dayjs(selectedLog.last_seen_at).format('MMM D, YYYY • h:mm:ss A')}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>

              {selectedLog.trace && (
                <Box mt={2}>
                  <Typography variant="subtitle2" gutterBottom fontWeight={700}>
                    Stack Trace
                  </Typography>
                  <Box
                    component="pre"
                    sx={{
                      m: 0,
                      p: 1.5,
                      borderRadius: 1,
                      bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(255,255,255,0.06)' : '#F8FAFC'),
                      fontFamily: 'monospace',
                      fontSize: 12,
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      maxHeight: 300,
                      overflowY: 'auto',
                    }}
                  >
                    {selectedLog.trace}
                  </Box>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {selectedLog && !selectedLog.resolved_at && (
            <Button
              variant="contained"
              color="success"
              size="small"
              disabled={resolvingId === selectedLog.id}
              onClick={() => handleResolve(selectedLog)}
            >
              {resolvingId === selectedLog.id ? 'Resolving…' : 'Mark Resolved'}
            </Button>
          )}
          {selectedLog && (
            <Button
              variant="outlined"
              color="error"
              size="small"
              disabled={deletingId === selectedLog.id}
              onClick={() => setLogPendingDelete(selectedLog)}
            >
              {deletingId === selectedLog.id ? 'Clearing…' : 'Clear'}
            </Button>
          )}
          <Button variant="outlined" size="small" onClick={() => setSelectedLog(null)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmationDialog
        open={Boolean(logPendingDelete)}
        onClose={() => setLogPendingDelete(null)}
        onConfirm={handleDelete}
        title="Clear Error Log"
        message="This permanently removes this error log entry. This cannot be undone."
        severity="error"
        confirmText={deletingId === logPendingDelete?.id ? 'Clearing…' : 'Clear'}
      />

      <ConfirmationDialog
        open={clearAllConfirmOpen}
        onClose={() => setClearAllConfirmOpen(false)}
        onConfirm={handleClearAll}
        title="Clear All Error Logs"
        message="This permanently removes every error log entry and empties the underlying Laravel log file(s) on the server. This cannot be undone."
        severity="error"
        confirmText={clearingAll ? 'Clearing…' : 'Clear All'}
      />
    </Box>
  );
};

export default ErrorLogsTab;
