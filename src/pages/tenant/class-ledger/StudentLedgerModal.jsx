import React, { useEffect, useState, useMemo } from 'react';
import { encodeLinkParams } from '@/utils/scoreLinks';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Typography,
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Grid,
  Alert,
  Tooltip,
  Chip,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PrintIcon from '@mui/icons-material/Print';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import PaidIcon from '@mui/icons-material/Paid';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import { useTheme } from '@mui/material/styles';
import { fetchStudentLedgerModalData } from '@/api/tenant/bursary/classLedger';
import useNotification from '@/hooks/useNotification';

const StudentLedgerModal = ({ open, onClose, student, className }) => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const theme = useTheme();
  const notify = useNotification();

  useEffect(() => {
    if (open && student) {
      loadData();
    } else {
      setData([]);
    }
  }, [open, student]);

  const loadData = async () => {
    setLoading(true);
    try {
      const userId = student?.users?.id || student?.user?.id || student?.user_id;
      if (!userId) throw new Error('Student user ID not found');

      const res = await fetchStudentLedgerModalData(userId);
      if (res.status) {
        setData(res.data || []);
      } else {
        notify.error(res.message || 'Failed to load ledger data');
      }
    } catch (error) {
      console.error(error);
      notify.error('Failed to load ledger data');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    const printContent = document.getElementById('student-ledger-print-area');
    if (printContent) {
      const originalContents = document.body.innerHTML;
      const printHtml = `
        <html>
          <head>
            <title>Payment Ledger - ${studentName}</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 20px; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background-color: #f2f2f2; }
              .header { text-align: center; margin-bottom: 20px; }
              .summary { display: flex; justify-content: space-between; margin-bottom: 20px; font-weight: bold; }
            </style>
          </head>
          <body>
            <div class="header">
              <h2>${studentName}'s Payment Ledger</h2>
            </div>
            <div class="summary">
              <div>Total Bill: ₦${totals.bill.toLocaleString()}</div>
              <div>Amount Paid: ₦${totals.paid.toLocaleString()}</div>
              <div>Balance: ₦${totals.balance.toLocaleString()}</div>
            </div>
            ${printContent.querySelector('table').outerHTML}
          </body>
        </html>
      `;
      const printWindow = window.open('', '', 'height=600,width=800');
      printWindow.document.write(printHtml);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      printWindow.close();
    }
  };

  const studentName =
    student?.full_name || student?.users?.full_name || student?.user?.full_name || 'Student';
  const modalTitle = className
    ? `Payment Transactions Ledger for ${studentName} (${className})`
    : `Payment Transactions Ledger for ${studentName}`;

  const { groupedData, totals, distinctCategories } = useMemo(() => {
    // A stale (non-current-category) row only earns a place in this ledger
    // when real money was actually paid against it — that's a genuine
    // financial event (reconciliation needs it) regardless of which
    // category it was billed under. A stale row nobody ever paid anything
    // on is just an abandoned obligation under a category the student isn't
    // in anymore; the invoice view already doesn't show it, so neither
    // should this — keeping it visible served no one and only produced the
    // "2 different pay categories" confusion in the first place.
    const visibleData = data.filter(
      (item) => Number(item.is_current_category) === 1 || parseFloat(item.amount_paid || 0) > 0
    );

    const groups = {};
    let totalBill = 0;
    let totalPaid = 0;
    let totalBalance = 0;
    let totalDiscount = 0;
    let totalPenalty = 0;
    let cumulative = 0;

    visibleData.forEach((item) => {
      const sessionTerm = `${item.session_name || 'Unknown'}/${item.term_name || 'Unknown'}`;
      if (!groups[sessionTerm]) {
        groups[sessionTerm] = [];
      }
      groups[sessionTerm].push(item);

      // A pay-category change never retires the old category's invoice row
      // (kept for history — see category_name below) — only roll a row into
      // the stat-card totals when it's still the student's CURRENT category
      // for that term, same rule the invoice view already applies. Backend
      // sends 0/1 (occasionally as a string depending on the DB driver), so
      // compare numerically rather than truthiness-checking the raw value.
      if (Number(item.is_current_category) === 1) {
        totalBill += parseFloat(item.sched_amount || 0);
        totalPaid += parseFloat(item.amount_paid || 0);
        totalBalance += parseFloat(item.balance_amount || 0);
        totalDiscount += parseFloat(item.discount_amount || 0);
        totalPenalty += parseFloat(item.penalty_amount || 0);
      }
    });

    const sortedTerms = Object.keys(groups).sort((a, b) => {
      return groups[b][0].session_term_id - groups[a][0].session_term_id;
    });

    const finalGroups = sortedTerms.map(term => {
      const items = groups[term];
      return {
        term,
        items: items.map(item => {
          cumulative += parseFloat(item.sched_amount || 0);
          return { ...item, cumulative };
        })
      };
    });

    const distinctCategories = [...new Set(visibleData.map((item) => item.category_name).filter(Boolean))];

    return {
      groupedData: finalGroups,
      totals: {
        bill: totalBill,
        paid: totalPaid,
        balance: totalBalance,
        discount: totalDiscount,
        penalty: totalPenalty,
      },
      distinctCategories,
    };
  }, [data]);

  const StatCard = ({ title, amount, icon, color, bgColor }) => (
    <Box sx={{
      p: 2,
      borderRadius: 2,
      display: 'flex',
      alignItems: 'center',
      gap: 2,
      border: '1px solid',
      borderColor: 'divider',
      flex: 1
    }}>
      <Box sx={{
        bgcolor: bgColor,
        color: color,
        p: 1.5,
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        {icon}
      </Box>
      <Box>
        <Typography variant="body2" color="text.secondary" fontWeight={500}>{title}</Typography>
        <Typography variant="h6" color={color} fontWeight={700}>NGN {amount.toLocaleString()}</Typography>
      </Box>
    </Box>
  );

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth PaperProps={{ sx: { borderRadius: 3, p: 1 } }}>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
        <Typography variant="h6" fontWeight={600} fontSize="1rem">{modalTitle}</Typography>
        <IconButton onClick={onClose} size="small">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ borderTop: 'none', px: 3 }}>
        {loading ? (
          <Box display="flex" justifyContent="center" p={5}>
            <CircularProgress />
          </Box>
        ) : (
          <Box id="student-ledger-print-area">
            {/* Stat Cards */}
            <Box sx={{ display: 'flex', gap: 3, mb: 4, flexWrap: { xs: 'wrap', md: 'nowrap' } }}>
              <StatCard
                title="Total Bill"
                amount={totals.bill}
                icon={<ReceiptLongIcon />}
                color="#10b981"
                bgColor="#ecfdf5"
              />
              <StatCard
                title="Amount Paid"
                amount={totals.paid}
                icon={<PaidIcon />}
                color="#f59e0b"
                bgColor="#fffbeb"
              />
              <StatCard
                title="Balance"
                amount={totals.balance}
                icon={<AccountBalanceWalletIcon />}
                color="#ef4444"
                bgColor="#fef2f2"
              />
            </Box>

            {distinctCategories.length > 1 && (
              <Alert
                severity="warning"
                sx={{
                  mb: 2,
                  bgcolor: '#FFEDD5',
                  border: '1px solid #FDBA74',
                  color: '#9A3412',
                  '& .MuiAlert-icon': { color: '#EA580C' },
                }}
              >
                This student has payment items from {distinctCategories.length} different pay categories
                ({distinctCategories.join(', ')}) — usually from a pay category change. The items below
                from a category the student is no longer in all have a real payment against them, so
                they&apos;re kept for the record — shown dimmed, tagged &quot;Not in current bill&quot;,
                and excluded from the Total Bill / Amount Paid / Balance figures above. Fully-unpaid
                items from an old category aren&apos;t shown at all, same as the invoice.
              </Alert>
            )}

            {/* Header section */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="subtitle1" fontWeight={600}>
                {studentName?.toUpperCase()}'s Payment Ledger
              </Typography>
              <Button
                variant="contained"
                startIcon={<PrintIcon />}
                onClick={handlePrint}
                sx={{
                  bgcolor: '#1e293b',
                  color: 'white',
                  textTransform: 'none',
                  '&:hover': { bgcolor: '#0f172a' }
                }}
                size="small"
              >
                Print Payment Ledger
              </Button>
            </Box>

            {/* Table */}
            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, py: 1.5, fontSize: '0.75rem' }}>Sessn/Term</TableCell>
                    <TableCell sx={{ fontWeight: 600, py: 1.5, fontSize: '0.75rem' }}>Payment Items</TableCell>
                    <TableCell sx={{ fontWeight: 600, py: 1.5, fontSize: '0.75rem' }}>Category</TableCell>
                    <TableCell sx={{ fontWeight: 600, py: 1.5, fontSize: '0.75rem' }}>Amount</TableCell>
                    <TableCell sx={{ fontWeight: 600, py: 1.5, fontSize: '0.75rem' }}>Discount</TableCell>
                    <TableCell sx={{ fontWeight: 600, py: 1.5, fontSize: '0.75rem' }}>Penalty</TableCell>
                    <TableCell sx={{ fontWeight: 600, py: 1.5, fontSize: '0.75rem' }}>Amount Paid (NGN)</TableCell>
                    <TableCell sx={{ fontWeight: 600, py: 1.5, fontSize: '0.75rem' }}>Balance</TableCell>
                    <TableCell sx={{ fontWeight: 600, py: 1.5, fontSize: '0.75rem' }}>Cumulative</TableCell>
                    <TableCell sx={{ fontWeight: 600, py: 1.5, fontSize: '0.75rem', textAlign: 'center' }}>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {groupedData.length > 0 ? (
                    groupedData.map((group, gIndex) => (
                      <React.Fragment key={gIndex}>
                        {group.items.map((item, iIndex) => {
                          const isStale = Number(item.is_current_category) !== 1;
                          return (
                          <TableRow key={`${gIndex}-${iIndex}`} hover sx={isStale ? { opacity: 0.55 } : undefined}>
                            {iIndex === 0 ? (
                              <TableCell rowSpan={group.items.length} sx={{ verticalAlign: 'top', fontWeight: 600, borderRight: '1px solid', borderColor: 'divider' }}>
                                {group.term}
                              </TableCell>
                            ) : null}
                            <TableCell>{item.payment_item}</TableCell>
                            <TableCell>
                              {item.category_name || '-'}
                              {isStale && (
                                <Tooltip title="This item was billed under a pay category this student is no longer in. It's shown because a payment was made against it; it isn't counted in the totals above.">
                                  <Chip
                                    label="Not in current bill"
                                    size="small"
                                    sx={{
                                      ml: 0.75,
                                      height: 18,
                                      fontSize: '0.65rem',
                                      bgcolor: '#FFEDD5',
                                      color: '#9A3412',
                                      border: '1px solid #FDBA74',
                                      fontWeight: 700,
                                    }}
                                  />
                                </Tooltip>
                              )}
                            </TableCell>
                            <TableCell>{parseFloat(item.sched_amount || 0).toLocaleString()}</TableCell>
                            <TableCell>
                              {parseFloat(item.discount_amount || 0) > 0
                                ? parseFloat(item.discount_amount).toLocaleString()
                                : '-'}
                            </TableCell>
                            <TableCell>
                              {parseFloat(item.penalty_amount || 0) > 0
                                ? parseFloat(item.penalty_amount).toLocaleString()
                                : '-'}
                            </TableCell>
                            <TableCell>{parseFloat(item.amount_paid || 0).toLocaleString()}</TableCell>
                            <TableCell>{parseFloat(item.balance_amount || 0).toLocaleString()}</TableCell>
                            <TableCell>{item.cumulative.toLocaleString()}</TableCell>
                            <TableCell align="center">
                              {/* Add action icons if needed based on screenshot (usually print or view) */}
                              {parseFloat(item.balance_amount) > 0 && (
                                <Button
                                  size="small"
                                  variant="contained"
                                  sx={{
                                    bgcolor: '#ef4444',
                                    color: 'white',
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    textTransform: 'none',
                                    px: 1.25,
                                    py: 0.25,
                                    minWidth: 0,
                                    '&:hover': { bgcolor: '#dc2626' },
                                  }}
                                  onClick={() => {
                                    const token = encodeLinkParams({
                                      invoiceId: student?.invoice_number,
                                      user_id: student?.user_id,
                                    });
                                    window.open(`/class-ledger/pay-invoice?t=${token}`, '_blank');
                                  }}
                                >
                                  Pay Now
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                          );
                        })}
                      </React.Fragment>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={10} align="center" sx={{ py: 3 }}>
                        No payment records found.
                      </TableCell>
                    </TableRow>
                  )}
                  {/* Totals Row */}
                  {groupedData.length > 0 && (
                    <TableRow sx={{ bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50' }}>
                      <TableCell colSpan={3} sx={{ fontWeight: 700, fontSize: '0.85rem' }}>Total</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.85rem' }}>{totals.bill.toLocaleString()}</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                        {totals.discount > 0 ? totals.discount.toLocaleString() : '-'}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                        {totals.penalty > 0 ? totals.penalty.toLocaleString() : '-'}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.85rem' }}>{totals.paid.toLocaleString()}</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.85rem' }}>{totals.balance.toLocaleString()}</TableCell>
                      <TableCell sx={{ fontWeight: 700, fontSize: '0.85rem' }}>{/* cumulative total? */}</TableCell>
                      <TableCell></TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default StudentLedgerModal;
