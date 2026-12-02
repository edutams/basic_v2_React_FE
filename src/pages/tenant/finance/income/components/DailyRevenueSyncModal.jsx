import React, { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  IconButton,
  Button,
  Chip,
  Tooltip,
  Alert,
  CircularProgress,
  useTheme,
} from '@mui/material';
import dayjs from 'dayjs';
import { IconX, IconChevronLeft, IconChevronRight, IconRefresh, IconCheck } from '@tabler/icons';
import { fetchDailyRevenueSyncStatus, syncDailyRevenue } from '@/api/tenant/finance/incomeApi';

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * Manual catch-up UI for the automated end-of-day revenue rollup
 * (DailyRevenueRollupService, scheduled daily). A month grid shows which
 * days already have a posted (system-generated) income entry — tick — vs.
 * which don't, with a per-day sync and a bulk "Sync All Missing" for the
 * whole visible month.
 */
const DailyRevenueSyncModal = ({ open, onClose, onSynced }) => {
  const theme = useTheme();
  const [month, setMonth] = useState(() => dayjs().startOf('month'));
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(false);
  const [syncingDate, setSyncingDate] = useState(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [result, setResult] = useState(null);

  const rangeFrom = month.startOf('month').format('YYYY-MM-DD');
  const rangeTo = month.endOf('month').format('YYYY-MM-DD');

  const loadStatus = () => {
    setLoading(true);
    setResult(null);
    fetchDailyRevenueSyncStatus(rangeFrom, rangeTo)
      .then((res) => setDays(res?.data || []))
      .catch(() => setDays([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (open) loadStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, rangeFrom, rangeTo]);

  const missingCount = useMemo(() => days.filter((d) => !d.posted).length, [days]);

  const leadingBlanks = (dayjs(rangeFrom).day() + 6) % 7; // Monday-first grid

  const syncOneDay = (date) => {
    setSyncingDate(date);
    syncDailyRevenue(date, date)
      .then(() => {
        loadStatus();
        onSynced?.();
      })
      .finally(() => setSyncingDate(null));
  };

  const syncAllMissing = () => {
    setSyncingAll(true);
    setResult(null);
    syncDailyRevenue(rangeFrom, rangeTo)
      .then((res) => {
        setResult({ severity: 'success', message: `Queued ${res?.data?.queued ?? 0} missing day(s) for posting. Refreshing shortly...` });
        onSynced?.();
        setTimeout(loadStatus, 3000);
      })
      .catch((err) => setResult({ severity: 'error', message: err.response?.data?.message || 'Could not queue the sync. Please try again.' }))
      .finally(() => setSyncingAll(false));
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconRefresh size={20} color={theme.palette.primary.main} />
          <Typography sx={{ fontWeight: 700, fontSize: 17 }}>Daily Revenue Sync</Typography>
        </Box>
        <IconButton size="small" onClick={onClose}>
          <IconX size={18} />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 2 }}>
          Each day's online and cash collections are posted automatically overnight. Use this if a day looks
          missing — ticked days already have revenue posted into the Chart of Accounts for that date.
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
          <IconButton size="small" onClick={() => setMonth((m) => m.subtract(1, 'month'))}>
            <IconChevronLeft size={18} />
          </IconButton>
          <Typography sx={{ fontWeight: 700, fontSize: 14.5 }}>{month.format('MMMM YYYY')}</Typography>
          <IconButton size="small" onClick={() => setMonth((m) => m.add(1, 'month'))} disabled={month.isSame(dayjs(), 'month')}>
            <IconChevronRight size={18} />
          </IconButton>
        </Box>

        {result && <Alert severity={result.severity} sx={{ mb: 1.5 }}>{result.message}</Alert>}

        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.5, mb: 0.5 }}>
          {WEEKDAY_LABELS.map((d) => (
            <Typography key={d} align="center" sx={{ fontSize: 11, fontWeight: 700, color: 'text.secondary' }}>
              {d}
            </Typography>
          ))}
        </Box>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.5 }}>
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <Box key={`blank-${i}`} />
            ))}
            {days.map((d) => {
              const isFuture = dayjs(d.date).isAfter(dayjs(), 'day');
              const isSyncing = syncingDate === d.date;
              return (
                <Tooltip key={d.date} title={isFuture ? 'In the future' : d.posted ? 'Revenue already posted for this day' : 'Not yet posted — click to sync'}>
                  <Box
                    onClick={() => !d.posted && !isFuture && !isSyncing && syncOneDay(d.date)}
                    sx={{
                      aspectRatio: '1',
                      borderRadius: '8px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 0.25,
                      border: `1px solid ${theme.palette.divider}`,
                      bgcolor: d.posted ? '#DCFCE7' : isFuture ? theme.palette.action.disabledBackground : '#FEF3C7',
                      cursor: !d.posted && !isFuture ? 'pointer' : 'default',
                      opacity: isFuture ? 0.5 : 1,
                      '&:hover': !d.posted && !isFuture ? { bgcolor: '#FDE68A' } : undefined,
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: d.posted ? '#15803D' : isFuture ? undefined : '#92400E',
                      }}
                    >
                      {dayjs(d.date).format('D')}
                    </Typography>
                    {isSyncing ? (
                      <CircularProgress size={11} />
                    ) : d.posted ? (
                      <IconCheck size={13} color="#15803D" />
                    ) : !isFuture ? (
                      <IconRefresh size={12} color="#B45309" />
                    ) : null}
                  </Box>
                </Tooltip>
              );
            })}
          </Box>
        )}

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: '#DCFCE7', border: `1px solid ${theme.palette.divider}` }} />
            <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>Posted</Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: '#FEF3C7', border: `1px solid ${theme.palette.divider}` }} />
            <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>Missing</Typography>
          </Box>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Chip label={`${missingCount} day(s) missing this month`} size="small" sx={{ fontWeight: 600, mr: 'auto' }} />
        <Button onClick={onClose} color="inherit">
          Close
        </Button>
        <Button
          variant="contained"
          disabled={missingCount === 0 || syncingAll || loading}
          onClick={syncAllMissing}
          startIcon={syncingAll ? <CircularProgress size={14} color="inherit" /> : <IconRefresh size={16} />}
          sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
        >
          Sync All Missing
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DailyRevenueSyncModal;
