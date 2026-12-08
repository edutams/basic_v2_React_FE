import React, { useEffect, useState } from 'react';
import { Box, Typography, Grid, Button, Table, TableBody, TableCell, TableRow, useTheme } from '@mui/material';
import {
  IconBuildingBank,
  IconPrinter,
  IconFileDownload,
  IconSend,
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

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

const nf = new Intl.NumberFormat('en-NG');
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

  useEffect(() => {
    if (!run) return;
    payrollProcessingApi
      .getPayslips(run.id, { page: 1, perPage: 5 })
      .then(({ data }) => setPreviewRows(data))
      .catch(() => notify.error('Failed to load payment schedule preview.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run?.id]);

  if (!run) {
    return (
      <Box sx={{ py: 6, textAlign: 'center' }}>
        <Typography sx={{ color: 'text.secondary' }}>Generate and approve payroll for this period first.</Typography>
      </Box>
    );
  }

  const statusMeta = RUN_STATUS_META[run.status] || RUN_STATUS_META.draft;
  const periodLabel = formatPeriodLabel(run.periodMonth);

  const handleSendToBank = async () => {
    setSending(true);
    try {
      const updatedRun = await payrollProcessingApi.processPayment(run.id);
      setRun(updatedRun);
      notify.success('Payment mandate sent to bank.');
      onAdvance();
    } catch (error) {
      notify.error(error.response?.data?.message || 'Failed to send payment mandate.');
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
      downloadBlob(blob, `payment-advice-${run.periodMonth}-${run.payrollType}.pdf`.replace(/\s+/g, '-').toLowerCase());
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
          { label: 'Approval Status', value: statusMeta.label, icon: IconClipboardCheck, isStatus: true, statusBg: statusMeta.bg, statusColor: statusMeta.color },
          { label: 'Approval Date', value: formatDateLabel(run.approvedAt), icon: IconCalendar },
        ]}
      />

      <ParentCard sx={{ '& .MuiCardContent-root': { p: { xs: 2, md: 4 } } }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, flexWrap: 'wrap', gap: 2 }}>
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
            <Box sx={{ border: `1px solid ${theme.palette.divider}`, borderRadius: '8px', px: 1.5, py: 0.75, mb: 0.75 }}>
              <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>Payroll Advice No.</Typography>
              <Typography sx={{ fontWeight: 700, fontSize: 13 }}>{run.paymentAdviceNo || 'Not yet generated'}</Typography>
            </Box>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
              Date: {formatDateLabel(run.paymentProcessedAt) !== '—' ? formatDateLabel(run.paymentProcessedAt) : 'Pending'}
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
          <Typography sx={{ fontWeight: 800, fontSize: 15 }}>PAYMENT ADVICE / MANDATE TO BANK</Typography>
          <Typography sx={{ fontSize: 12.5, opacity: 0.9 }}>Staff Salary Payment for {periodLabel}</Typography>
        </Box>

        <Typography sx={{ fontWeight: 800, fontSize: 13.5, mb: 1, color: theme.palette.primary.main }}>
          RE: AUTHORITY TO PAY STAFF SALARIES – {periodLabel.toUpperCase()}
        </Typography>
        <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 2.5 }}>
          We hereby authorise you to debit our account stated below and make payment of staff salaries to the
          underlisted employees in accordance with the details provided in this payment advice.
        </Typography>

        <Grid container spacing={2} sx={{ mb: 3 }} alignItems="stretch">
          <Grid size={{ xs: 12, sm: 6 }} sx={{ display: 'flex' }}>
            <Box
              sx={{
                border: `1px solid ${theme.palette.divider}`,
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
                  <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#15803D' }}>Total Payment (Net Pay):</Typography>
                  <Typography sx={{ fontSize: 13, fontWeight: 800, color: '#15803D' }}>₦{nf.format(run.totalNet)}</Typography>
                </Box>
              </Box>
            </Box>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }} sx={{ display: 'flex' }}>
            <Box
              sx={{
                border: `1px solid ${theme.palette.divider}`,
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
                  This run has been approved and is ready for payment processing. Sending the mandate marks every
                  non-excluded payslip as paid.
                </Typography>
              </Box>
            </Box>
          </Grid>
        </Grid>

        <Box sx={{ border: `1px solid ${theme.palette.divider}`, borderRadius: '10px', overflow: 'hidden', mb: 3 }}>
          <SectionHeader icon={IconCreditCard} title="Payment Schedule (Staff Salary Detail)" isDark={isDark} />
          <Box sx={{ p: 2 }}>
            <Table size="small" sx={{ mb: 1 }}>
              <TableBody>
                <TableRow sx={{ bgcolor: isDark ? 'rgba(99,102,241,0.16)' : '#E0E7FF' }}>
                  {['S/N', 'Staff ID', 'Staff Name', 'Bank', 'Account Number', 'Net Pay (₦)'].map((h) => (
                    <TableCell key={h} sx={{ ...tdCell, fontWeight: 700 }}>
                      {h}
                    </TableCell>
                  ))}
                </TableRow>
                {previewRows.map((row, idx) => (
                  <TableRow key={row.id}>
                    <TableCell sx={tdCell}>{idx + 1}</TableCell>
                    <TableCell sx={tdCell}>{row.staffId}</TableCell>
                    <TableCell sx={tdCell}>{row.name}</TableCell>
                    <TableCell sx={tdCell}>{row.bank}</TableCell>
                    <TableCell sx={tdCell}>{row.accountNumber}</TableCell>
                    <TableCell sx={{ ...tdCell, fontWeight: 700 }}>{nf.format(row.netPay)}</TableCell>
                  </TableRow>
                ))}
                {run.staffCount > previewRows.length && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ ...tdCell, color: 'text.disabled' }}>
                      …
                    </TableCell>
                  </TableRow>
                )}
                <TableRow sx={{ bgcolor: '#ECFDF5' }}>
                  <TableCell colSpan={2} sx={{ ...tdCell, fontWeight: 800 }}>
                    Total ({run.staffCount} Staff)
                  </TableCell>
                  <TableCell colSpan={3} />
                  <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#15803D' }}>₦{nf.format(run.totalNet)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Box>
        </Box>

        <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 3 }}>
          Please process the above mandate and credit the respective staff accounts with immediate effect and furnish
          us with a confirmation of the payment (transaction report) upon completion.
        </Typography>
      </ParentCard>

      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', mt: 2, flexWrap: 'wrap' }}>
        <Button variant="outlined" color="inherit" startIcon={<IconArrowLeft size={16} />} onClick={onBack} sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}>
          Back to Review
        </Button>
        <Button
          variant="outlined"
          color="inherit"
          startIcon={<IconPrinter size={16} />}
          disabled={printing}
          onClick={handlePrint}
          sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
        >
          {printing ? 'Loading...' : 'Print'}
        </Button>
        <Button
          variant="outlined"
          color="inherit"
          startIcon={<IconFileDownload size={16} />}
          disabled={downloading}
          onClick={handleDownloadPdf}
          sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
        >
          {downloading ? 'Downloading...' : 'Download PDF'}
        </Button>
        <Button
          variant="contained"
          startIcon={<IconSend size={16} />}
          disabled={sending || run.status !== 'reviewed'}
          onClick={() => setSendConfirmOpen(true)}
          sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700 }}
        >
          {sending ? 'Sending...' : 'Send to Bank (e-Mandate)'}
        </Button>
      </Box>

      <ConfirmationDialog
        open={sendConfirmOpen}
        onClose={() => setSendConfirmOpen(false)}
        onConfirm={handleSendToBank}
        title="Send to Bank"
        message={`Send the payment mandate for ${periodLabel} to the bank? This marks all ${run.staffCount} non-excluded staff as paid.`}
        severity="warning"
        confirmText="Send"
      />
    </>
  );
};

export default ProcessPayment;
