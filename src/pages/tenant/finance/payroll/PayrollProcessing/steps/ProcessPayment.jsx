import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Typography,
  Grid,
  Button,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Tooltip,
  useTheme,
} from '@mui/material';
import {
  IconBuildingBank,
  IconPrinter,
  IconFileDownload,
  IconCircleCheck,
  IconArrowLeft,
  IconShieldCheck,
  IconCalendar,
  IconStack2,
  IconUsers,
  IconClipboardCheck,
  IconCreditCard,
  IconReceipt2,
} from '@tabler/icons';
import ParentCard from '@/components/shared/ParentCard';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';
import { useNotification } from 'src/hooks/useNotification';
import payrollProcessingApi from '@/api/tenant/payroll/payrollProcessingApi';
import payrollReportsApi from '@/api/tenant/payroll/payrollReportsApi';
import PayrollInfoBar from '../PayrollInfoBar';
import { RUN_STATUS_META, formatPeriodLabel, formatDateLabel } from '../runStatusMeta';
import StaffBankDetailsModal from '@/pages/tenant/staff-manager/StaffBankDetailsModal';

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

const nf = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tdCell = { py: 0.75, px: 1.25, fontSize: 13 };

const SectionHeader = ({ icon: Icon, title, isDark }) => (
  <Box
    sx={{
      display: 'flex',
      alignItems: 'center',
      gap: 0.75,
      bgcolor: isDark ? 'rgba(99,102,241,0.18)' : '#E0E7FF',
      color: '#3730A3',
      px: 2,
      py: 1,
      borderTopLeftRadius: '10px',
      borderTopRightRadius: '10px',
    }}
  >
    <Icon size={16} />
    <Typography sx={{ fontWeight: 700, fontSize: 13.5 }}>{title}</Typography>
  </Box>
);

const ProcessPayment = ({ run, setRun, onBack, onAdvance }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const notify = useNotification();
  const [previewRows, setPreviewRows] = useState([]);
  const [sending, setSending] = useState(false);
  const [sendConfirmOpen, setSendConfirmOpen] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [bankModalRow, setBankModalRow] = useState(null);

  const loadPreview = async () => {
    if (!run) return;
    try {
      let all = [];
      let page = 1;
      let lastPage = 1;
      do {
        const { data, meta } = await payrollProcessingApi.getPayslips(run.id, {
          page,
          perPage: 100,
        });
        all = all.concat(data);
        lastPage = meta.last_page || 1;
        page += 1;
      } while (page <= lastPage);
      setPreviewRows(all);
    } catch {
      notify.error('Failed to load payment schedule preview.');
    }
  };

  useEffect(() => {
    loadPreview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run?.id]);

  if (!run) {
    return (
      <Box sx={{ py: 6, textAlign: 'center' }}>
        <Typography sx={{ color: 'text.secondary' }}>
          Generate and approve payroll for this period first.
        </Typography>
      </Box>
    );
  }

  const statusMeta = RUN_STATUS_META[run.status] || RUN_STATUS_META.draft;
  const periodLabel = formatPeriodLabel(run.periodMonth);

  const staffMissingBankDetails = previewRows.filter(
    (row) => !row.excludedFromRun && !row.accountNumber,
  );
  const missingBankDetailsReason =
    staffMissingBankDetails.length > 0
      ? `${staffMissingBankDetails.length} staff member${staffMissingBankDetails.length === 1 ? '' : 's'} still ${staffMissingBankDetails.length === 1 ? 'has' : 'have'} no bank details set — use "Set Bank Details" on their row first.`
      : '';

  const confirmPaymentDisabledReason =
    run.status === 'payment_processed' || run.status === 'published'
      ? 'Payment has already been processed for this payroll run.'
      : run.status !== 'reviewed'
        ? 'This payroll run must be reviewed and approved before payment can be processed.'
        : missingBankDetailsReason;

  const printDownloadDisabledReason = missingBankDetailsReason;

  // Patches just the one row that changed instead of refetching the whole
  // (potentially multi-page) preview — the save response already carries
  // the exact fields the table shows, so there's nothing a refetch would
  // tell us that we don't already have.
  const handleBankDetailsSaved = (saved) => {
    const staffUserId = bankModalRow?.staffUserId;
    setPreviewRows((prev) =>
      prev.map((row) =>
        row.staffUserId === staffUserId
          ? {
              ...row,
              bank: saved.bank_name,
              accountNumber: saved.account_number,
              accountName: saved.account_name,
            }
          : row,
      ),
    );
  };

  const handleConfirmPaymentProcessing = async () => {
    setSending(true);
    try {
      const updatedRun = await payrollProcessingApi.processPayment(run.id);
      setRun(updatedRun);
      notify.success('Payment processing confirmed.');
      onAdvance();
    } catch (error) {
      notify.error(error.response?.data?.message || 'Failed to confirm payment processing.');
    } finally {
      setSending(false);
    }
  };

  const handlePrint = async () => {
    setPrinting(true);
    try {
      const blob = await payrollReportsApi.getPaymentAdvicePdf({
        periodMonth: run.periodMonth,
        payrollType: run.payrollType,
        mode: 'inline',
      });
      window.open(URL.createObjectURL(blob), '_blank');
    } catch (error) {
      notify.error('Failed to load payment advice.');
    } finally {
      setPrinting(false);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const blob = await payrollReportsApi.getPaymentAdvicePdf({
        periodMonth: run.periodMonth,
        payrollType: run.payrollType,
        mode: 'download',
      });
      downloadBlob(
        blob,
        `payment-advice-${run.periodMonth}-${run.payrollType}.pdf`
          .replace(/\s+/g, '-')
          .toLowerCase(),
      );
    } catch (error) {
      notify.error('Failed to download payment advice.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <PayrollInfoBar
        items={[
          { label: 'Payroll Period', value: periodLabel, icon: IconCalendar },
          { label: 'Payroll Type', value: run.payrollType, icon: IconStack2 },
          { label: 'Payroll Staff', value: run.staffCount, icon: IconUsers },
          {
            label: 'Approval Status',
            value: statusMeta.label,
            icon: IconClipboardCheck,
            isStatus: true,
            statusBg: statusMeta.bg,
            statusColor: statusMeta.color,
          },
          { label: 'Approval Date', value: formatDateLabel(run.approvedAt), icon: IconCalendar },
        ]}
      />

      <ParentCard sx={{ '& .MuiCardContent-root': { p: { xs: 2, md: 4 } } }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            mb: 3,
            flexWrap: 'wrap',
            gap: 2,
          }}
        >
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                border: `2px solid ${theme.palette.primary.main}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                color: theme.palette.primary.main,
              }}
            >
              <IconBuildingBank size={26} />
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 800, fontSize: 17 }}>Payment Advice</Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                Staff Salary Payment for {periodLabel}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Box
              sx={{
                border: `1px solid ${theme.palette.divider}`,
                borderRadius: '8px',
                px: 1.5,
                py: 0.75,
                mb: 0.75,
              }}
            >
              <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
                Payroll Advice No.
              </Typography>
              <Typography sx={{ fontWeight: 700, fontSize: 13 }}>
                {run.paymentAdviceNo || 'Not yet generated'}
              </Typography>
            </Box>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
              Date:{' '}
              {formatDateLabel(run.paymentProcessedAt) !== '—'
                ? formatDateLabel(run.paymentProcessedAt)
                : 'Pending'}
            </Typography>
          </Box>
        </Box>

        <Box
          sx={{
            bgcolor: theme.palette.primary.main,
            color: '#fff',
            borderRadius: '10px',
            textAlign: 'center',
            py: 1.5,
            mb: 3,
          }}
        >
          <Typography sx={{ fontWeight: 800, fontSize: 15 }}>
            PAYMENT ADVICE / MANDATE TO BANK
          </Typography>
          <Typography sx={{ fontSize: 12.5, opacity: 0.9 }}>
            Staff Salary Payment for {periodLabel}
          </Typography>
        </Box>

        <Typography
          sx={{ fontWeight: 800, fontSize: 13.5, mb: 1, color: theme.palette.primary.main }}
        >
          RE: AUTHORITY TO PAY STAFF SALARIES – {periodLabel.toUpperCase()}
        </Typography>
        <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 2.5 }}>
          We hereby authorise you to debit our account stated below and make payment of staff
          salaries to the underlisted employees in accordance with the details provided in this
          payment advice.
        </Typography>

        <Grid container spacing={2} sx={{ mb: 3 }} alignItems="stretch">
          <Grid size={{ xs: 12, sm: 6 }} sx={{ display: 'flex' }}>
            <Box
              sx={{
                border: '1px solid',
                borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#94a3b8',
                borderRadius: '10px',
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              <SectionHeader icon={IconReceipt2} title="Payroll Summary" isDark={isDark} />
              <Box sx={{ p: 2, flex: 1, display: 'flex', flexDirection: 'column' }}>
                {[
                  ['Total Staff:', run.staffCount],
                  ['Total Earnings (Gross):', `₦${nf.format(run.totalGross)}`],
                  ['Total Deductions:', `₦${nf.format(run.totalDeductions)}`],
                ].map(([k, v]) => (
                  <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>{k}</Typography>
                    <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>{v}</Typography>
                  </Box>
                ))}
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    bgcolor: '#ECFDF5',
                    borderRadius: '6px',
                    px: 1,
                    py: 0.75,
                    mt: 'auto',
                  }}
                >
                  <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#15803D' }}>
                    Total Payment (Net Pay):
                  </Typography>
                  <Typography sx={{ fontSize: 13, fontWeight: 800, color: '#15803D' }}>
                    ₦{nf.format(run.totalNet)}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }} sx={{ display: 'flex' }}>
            <Box
              sx={{
                border: '1px solid',
                borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#94a3b8',
                borderRadius: '10px',
                width: '100%',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              <SectionHeader icon={IconShieldCheck} title="Status" isDark={isDark} />
              <Box sx={{ p: 2, flex: 1 }}>
                <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 1 }}>
                  This run has been approved and is ready for payment processing. Confirming payment
                  processing marks every non-excluded payslip as paid.
                </Typography>
              </Box>
            </Box>
          </Grid>
        </Grid>

        {missingBankDetailsReason && (
          <Typography
            variant="caption"
            sx={{
              color: (theme) => theme.palette.warning.main,
              fontWeight: 700,
              fontSize: 16,
            }}
          >
            {missingBankDetailsReason} Printing, downloading, and confirming payment processing are
            locked until every staff member has a bank account on file.
          </Typography>
        )}

        <Box
          sx={{
            border: `1px solid ${theme.palette.divider}`,
            borderRadius: '10px',
            overflow: 'hidden',
            mb: 3,
          }}
        >
          <SectionHeader
            icon={IconCreditCard}
            title="Payment Schedule (Staff Salary Detail)"
            isDark={isDark}
          />
          <Box sx={{ p: 2 }}>
            <Table size="small" sx={{ mb: 1 }}>
              <TableBody>
                <TableRow sx={{ bgcolor: isDark ? 'rgba(99,102,241,0.16)' : '#E0E7FF' }}>
                  {['S/N', 'Staff ID', 'Staff Name', 'Bank', 'Account Number', 'Net Pay (₦)'].map(
                    (h) => (
                      <TableCell key={h} sx={{ ...tdCell, fontWeight: 700 }}>
                        {h}
                      </TableCell>
                    ),
                  )}
                </TableRow>
                {previewRows.map((row, idx) => (
                  <TableRow key={row.id}>
                    <TableCell sx={tdCell}>{idx + 1}</TableCell>
                    <TableCell sx={tdCell}>{row.staffId}</TableCell>
                    <TableCell sx={tdCell}>{row.name}</TableCell>
                    <TableCell sx={tdCell}>{row.bank}</TableCell>
                    <TableCell sx={tdCell}>
                      {row.accountNumber || (
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => setBankModalRow(row)}
                          sx={{ textTransform: 'none', fontSize: 11.5, py: 0.25, px: 1 }}
                        >
                          Set Bank Details
                        </Button>
                      )}
                    </TableCell>
                    <TableCell sx={{ ...tdCell, fontWeight: 700 }}>
                      {nf.format(row.netPay)}
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow sx={{ bgcolor: '#ECFDF5' }}>
                  <TableCell colSpan={2} sx={{ ...tdCell, fontWeight: 800 }}>
                    Total ({run.staffCount} Staff)
                  </TableCell>
                  <TableCell colSpan={3} />
                  <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#15803D' }}>
                    ₦{nf.format(run.totalNet)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Box>
        </Box>

        <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 3 }}>
          Please process the above mandate and credit the respective staff accounts with immediate
          effect and furnish us with a confirmation of the payment (transaction report) upon
          completion.
        </Typography>
      </ParentCard>

      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', mt: 2, flexWrap: 'wrap' }}>
        <Button
          variant="outlined"
          color="inherit"
          startIcon={<IconArrowLeft size={16} />}
          onClick={onBack}
          sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
        >
          Back to Review
        </Button>
        <Tooltip
          title={printDownloadDisabledReason}
          disableHoverListener={!printDownloadDisabledReason}
        >
          <span>
            <Button
              variant="outlined"
              color="inherit"
              startIcon={<IconPrinter size={16} />}
              disabled={printing || Boolean(printDownloadDisabledReason)}
              onClick={handlePrint}
              sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
            >
              {printing ? 'Loading...' : 'Print'}
            </Button>
          </span>
        </Tooltip>
        <Tooltip
          title={printDownloadDisabledReason}
          disableHoverListener={!printDownloadDisabledReason}
        >
          <span>
            <Button
              variant="outlined"
              color="inherit"
              startIcon={<IconFileDownload size={16} />}
              disabled={downloading || Boolean(printDownloadDisabledReason)}
              onClick={handleDownloadPdf}
              sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
            >
              {downloading ? 'Downloading...' : 'Download PDF'}
            </Button>
          </span>
        </Tooltip>
        <Tooltip
          title={confirmPaymentDisabledReason}
          disableHoverListener={!confirmPaymentDisabledReason}
        >
          <span>
            <Button
              variant="contained"
              startIcon={<IconCircleCheck size={16} />}
              disabled={sending || run.status !== 'reviewed' || Boolean(missingBankDetailsReason)}
              onClick={() => setSendConfirmOpen(true)}
              sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700 }}
            >
              {sending ? 'Confirming...' : 'Confirm Payment Processing'}
            </Button>
          </span>
        </Tooltip>
      </Box>

      <ConfirmationDialog
        open={sendConfirmOpen}
        onClose={() => setSendConfirmOpen(false)}
        onConfirm={handleConfirmPaymentProcessing}
        title="Confirm Payment Processing"
        message={`Confirm that salaries for ${periodLabel} have been processed for payment to the bank? This marks all ${run.staffCount} non-excluded staff as paid.`}
        severity="warning"
        confirmText="Confirm"
      />

      <StaffBankDetailsModal
        open={Boolean(bankModalRow)}
        onClose={() => setBankModalRow(null)}
        staffUserId={bankModalRow?.staffUserId}
        staffName={bankModalRow?.name}
        bankDetails={
          bankModalRow
            ? {
                bank_name: bankModalRow.bank,
                account_number: bankModalRow.accountNumber,
                account_name: bankModalRow.accountName,
              }
            : null
        }
        hasSalaryAssignment={bankModalRow ? Boolean(bankModalRow.gradeId) : undefined}
        onSaved={handleBankDetailsSaved}
      />
    </>
  );
};

export default ProcessPayment;
