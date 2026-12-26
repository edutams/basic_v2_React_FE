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
  Skeleton,
  Alert,
  TablePagination,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
  Tooltip,
  Grid,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  TextField,
} from '@mui/material';
import {
  IconWallet,
  IconAlertTriangle,
  IconInfoCircle,
  IconClockHour4,
  IconX,
  IconSearch,
  IconExclamationCircle,
  IconTrash,
} from '@tabler/icons-react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import StatCard from '@/components/shared/StatCard';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';
import useNotification from '@/hooks/useNotification';
import {
  fetchWalletLogs,
  fetchWalletLogSchools,
  fetchWalletLogStatistics,
  deleteWalletLog,
  clearWalletLogs,
} from '@/api/landlord/errorMonitoring/walletLogApi';

dayjs.extend(relativeTime);

const LEVEL_CHIP_STYLES = {
  error: { bgcolor: '#FEF2F2', color: '#DC2626' },
  warning: { bgcolor: '#FEF3C7', color: '#D97706' },
  info: { bgcolor: '#EFF6FF', color: '#2563EB' },
};

const LevelChip = ({ level }) => (
  <Chip
    label={level}
    size="small"
    sx={{
      ...(LEVEL_CHIP_STYLES[level] || LEVEL_CHIP_STYLES.info),
      fontWeight: 700,
      fontSize: '11px',
      height: 20,
      textTransform: 'capitalize',
    }}
  />
);

const WalletLogsTab = () => {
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
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const [stats, setStats] = useState({
    total: 0,
    error_count: 0,
    warning_count: 0,
    info_count: 0,
    last_seen_at: null,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  const [selectedLog, setSelectedLog] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [clearingAll, setClearingAll] = useState(false);
  const [logPendingDelete, setLogPendingDelete] = useState(null);
  const [clearAllConfirmOpen, setClearAllConfirmOpen] = useState(false);

  useEffect(() => {
    fetchWalletLogSchools()
      .then((res) => setSchools(res?.data || []))
      .catch(() => {
        // Non-fatal — the school filter just stays empty.
      });
  }, []);

  const loadStats = async () => {
    setStatsLoading(true);
    try {
      const res = await fetchWalletLogStatistics();
      const data = res?.data || {};
      setStats({
        total: data.total ?? 0,
        error_count: data.error_count ?? 0,
        warning_count: data.warning_count ?? 0,
        info_count: data.info_count ?? 0,
        last_seen_at: data.last_seen_at ?? null,
      });
    } catch (err) {
      console.error('Failed to fetch wallet log statistics:', err);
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
      if (schoolFilter !== 'all') params.school = schoolFilter;
      if (levelFilter !== 'all') params.level = levelFilter;
      if (search) params.search = search;

      const res = await fetchWalletLogs(params);
      const payload = res?.data || {};
      setLogs(payload.data || []);
      setTotal(payload.total || 0);
      setError(null);
    } catch (err) {
      setError('Failed to fetch wallet logs');
      console.error(err);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, rowsPerPage, schoolFilter, levelFilter, search]);

  const handleChangePage = (_event, newPage) => setPage(newPage);

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    setSearch(searchInput.trim());
  };

  const handleDelete = async () => {
    if (!logPendingDelete) return;

    setDeletingId(logPendingDelete.id);
    try {
      await deleteWalletLog(logPendingDelete.id);
      notify.success('Wallet log entry cleared.');
      setSelectedLog(null);
      await Promise.all([loadLogs(), loadStats()]);
    } catch (err) {
      notify.error('Failed to clear this wallet log entry.');
      console.error(err);
    } finally {
      setDeletingId(null);
      setLogPendingDelete(null);
    }
  };

  const handleClearAll = async () => {
    setClearingAll(true);
    try {
      await clearWalletLogs();
      notify.success('All wallet logs cleared.');
      setSelectedLog(null);
      setPage(0);
      await Promise.all([loadLogs(), loadStats()]);
    } catch (err) {
      notify.error('Failed to clear all wallet logs.');
      console.error(err);
    } finally {
      setClearingAll(false);
      setClearAllConfirmOpen(false);
    }
  };

  const lastSeenLabel = useMemo(
    () => (stats.last_seen_at ? dayjs(stats.last_seen_at).fromNow() : 'No activity yet'),
    [stats.last_seen_at],
  );

  return (
    <Box>
      <Grid container spacing={2} mb={3}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            count={stats.total.toLocaleString()}
            label="Total Lines"
            subtitle="Wallet automation activity"
            icon={IconWallet}
            colorIndex={0}
            loading={statsLoading}
            reserveProgressRow={false}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            count={stats.error_count.toLocaleString()}
            label="Errors"
            subtitle="Failed wallet/webhook handling"
            icon={IconAlertTriangle}
            colorIndex={4}
            loading={statsLoading}
            reserveProgressRow={false}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            count={stats.warning_count.toLocaleString()}
            label="Warnings"
            subtitle="Missing data, skipped actions"
            icon={IconInfoCircle}
            colorIndex={3}
            loading={statsLoading}
            reserveProgressRow={false}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            count={lastSeenLabel}
            label="Last Activity"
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
              {schools.map((school) => (
                <MenuItem key={school} value={school}>
                  {school}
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
              <MenuItem value="info">Info</MenuItem>
              <MenuItem value="warning">Warning</MenuItem>
              <MenuItem value="error">Error</MenuItem>
            </Select>
          </FormControl>

          <Box component="form" onSubmit={handleSearchSubmit} sx={{ display: 'flex', gap: 1 }}>
            <TextField
              size="small"
              placeholder="Search message or context…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              sx={{ minWidth: 220 }}
            />
            <Tooltip title="Search">
              <span>
                <IconButton type="submit" size="small">
                  <IconSearch size={18} />
                </IconButton>
              </span>
            </Tooltip>
          </Box>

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
              <Table size="small" stickyHeader sx={{ minWidth: 900 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ minWidth: 140, fontWeight: 700, py: 0.5 }}>School</TableCell>
                    <TableCell sx={{ minWidth: 90, fontWeight: 700, py: 0.5 }}>Level</TableCell>
                    <TableCell sx={{ minWidth: 320, fontWeight: 700, py: 0.5 }}>Message</TableCell>
                    <TableCell sx={{ minWidth: 140, fontWeight: 700, py: 0.5 }}>When</TableCell>
                    <TableCell align="center" sx={{ width: 90, minWidth: 90, fontWeight: 700, py: 0.5 }}>
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {logs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                        <Alert severity="info" sx={{ justifyContent: 'center' }}>
                          No wallet activity found matching the current filters.
                        </Alert>
                      </TableCell>
                    </TableRow>
                  ) : (
                    logs.map((log, index) => (
                      <TableRow key={log.id || `${log.timestamp}-${index}`} hover>
                        <TableCell sx={{ py: 0.5 }}>
                          <Typography variant="body2" fontWeight={600}>
                            {log.school || '—'}
                          </Typography>
                        </TableCell>

                        <TableCell sx={{ py: 0.5 }}>
                          <LevelChip level={log.level} />
                        </TableCell>

                        <TableCell sx={{ py: 0.5, maxWidth: 420 }}>
                          <Typography
                            variant="body2"
                            sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 400 }}
                          >
                            {log.message}
                          </Typography>
                        </TableCell>

                        <TableCell sx={{ py: 0.5 }}>
                          <Tooltip title={log.timestamp ? dayjs(log.timestamp).format('MMM D, YYYY • h:mm:ss A') : '—'}>
                            <Typography variant="caption">
                              {log.timestamp ? dayjs(log.timestamp).fromNow() : '—'}
                            </Typography>
                          </Tooltip>
                        </TableCell>

                        <TableCell align="center" sx={{ py: 0.5 }}>
                          <Tooltip title="View details">
                            <IconButton size="small" onClick={() => setSelectedLog(log)}>
                              <IconExclamationCircle size={18} color="#6B7280" />
                            </IconButton>
                          </Tooltip>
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
          Wallet Log Entry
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
                    <TableCell>{selectedLog.school || '—'}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Level</TableCell>
                    <TableCell><LevelChip level={selectedLog.level} /></TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>Message</TableCell>
                    <TableCell sx={{ wordBreak: 'break-word' }}>{selectedLog.message}</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600 }}>When</TableCell>
                    <TableCell>
                      {selectedLog.timestamp ? dayjs(selectedLog.timestamp).format('MMM D, YYYY • h:mm:ss A') : '—'}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>

              {selectedLog.context && (
                <Box mt={2}>
                  <Typography variant="subtitle2" gutterBottom fontWeight={700}>
                    Context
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
                    {JSON.stringify(selectedLog.context, null, 2)}
                  </Box>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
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
        title="Clear Wallet Log Entry"
        message="This permanently removes this wallet log entry. This cannot be undone."
        severity="error"
        confirmText={deletingId === logPendingDelete?.id ? 'Clearing…' : 'Clear'}
      />

      <ConfirmationDialog
        open={clearAllConfirmOpen}
        onClose={() => setClearAllConfirmOpen(false)}
        onConfirm={handleClearAll}
        title="Clear All Wallet Logs"
        message="This permanently empties the wallet log file. This cannot be undone."
        severity="error"
        confirmText={clearingAll ? 'Clearing…' : 'Clear All'}
      />
    </Box>
  );
};

export default WalletLogsTab;
