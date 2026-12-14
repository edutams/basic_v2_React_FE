import React, { useEffect, useState, useCallback } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Skeleton,
  Alert,
  TablePagination,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import dayjs from 'dayjs';
import { getParentWalletTransactions } from '@/api/tenant/admission/admissionApi';

const naira = (n) => `₦${(Number(n) || 0).toLocaleString()}`;

/**
 * "Wallet Transactions" on the Parent Wallet Account card — this
 * guardian's own wallet balance plus the bursary payments settled from it.
 * Mirrors the bursar-facing WalletTransactions.jsx page's content, just as
 * a modal fed by the parent-scoped endpoint instead of the bursar one.
 */
const WalletTransactionsModal = ({ open, onClose }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [page, setPage] = useState(0);
  const [totalRows, setTotalRows] = useState(0);

  const load = useCallback(async (pageNumber) => {
    setLoading(true);
    setError('');
    try {
      const res = await getParentWalletTransactions(pageNumber + 1);
      if (res?.status) {
        setWallet(res.wallet || null);
        setTransactions(res.transactions || []);
        setTotalRows(res.total || 0);
      } else {
        setError(res?.message || 'Failed to load wallet transactions');
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load wallet transactions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setPage(0);
      load(0);
    }
  }, [open, load]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: '14px' } }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1 }}>
        <Typography variant="h6" fontWeight={700}>
          Wallet Transactions
        </Typography>
        <IconButton onClick={onClose} size="small">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        {error ? (
          <Alert severity="info" sx={{ borderRadius: 2 }}>
            {error}
          </Alert>
        ) : (
          <>
            {(loading || wallet) && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Wallet Account
                  </Typography>
                  <Typography fontWeight={700}>
                    {loading ? (
                      <Skeleton variant="text" width={140} />
                    ) : (
                      <>
                        {wallet.wallet_account_no}
                        {wallet.bank_name && ` (${wallet.bank_name})`}
                      </>
                    )}
                  </Typography>
                </Box>
                <Box textAlign="right">
                  <Typography variant="caption" color="text.secondary">
                    Balance
                  </Typography>
                  <Typography fontWeight={700} color="success.main">
                    {loading ? <Skeleton variant="text" width={80} sx={{ ml: 'auto' }} /> : naira(wallet.balance)}
                  </Typography>
                </Box>
              </Box>
            )}

            <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#F8FAFC' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, fontSize: '0.72rem' }}>Date</TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: '0.72rem' }}>Description</TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: '0.72rem' }} align="right">
                      Amount
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: '0.72rem' }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell sx={{ fontSize: '0.78rem' }}>
                          <Skeleton variant="text" width={70} />
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.78rem' }}>
                          <Skeleton variant="text" width={140} />
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.78rem' }} align="right">
                          <Skeleton variant="text" width={60} sx={{ ml: 'auto' }} />
                        </TableCell>
                        <TableCell>
                          <Skeleton variant="rounded" width={60} height={20} />
                        </TableCell>
                      </TableRow>
                    ))
                  ) : transactions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 3 }}>
                        <Typography variant="body2" color="text.secondary">
                          No wallet transactions yet.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    transactions.map((row) => (
                      <TableRow key={row.id} hover>
                        <TableCell sx={{ fontSize: '0.78rem' }}>
                          {row.created_at ? dayjs(row.created_at).format('MMM D, YYYY') : '—'}
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.78rem' }}>{row.description || '—'}</TableCell>
                        <TableCell sx={{ fontSize: '0.78rem' }} align="right">
                          {naira(row.amount)}
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={row.status}
                            color={
                              row.status === 'APPROVED' || row.status === 'SUCCESS'
                                ? 'success'
                                : row.status === 'PENDING'
                                  ? 'warning'
                                  : 'error'
                            }
                            sx={{ fontSize: '0.62rem', height: 20 }}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            {!loading && totalRows > 0 && (
              <TablePagination
                component="div"
                count={totalRows}
                page={page}
                onPageChange={(_, newPage) => {
                  setPage(newPage);
                  load(newPage);
                }}
                rowsPerPage={20}
                rowsPerPageOptions={[20]}
                sx={{ '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': { fontSize: '0.72rem' } }}
              />
            )}
          </>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};

export default WalletTransactionsModal;
