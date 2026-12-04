import React, { useMemo } from 'react';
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
import { useNotification } from 'src/hooks/useNotification';
import PayrollInfoBar from '../PayrollInfoBar';
import { PAYROLL_STAFF, computePayrollTotals } from '../mockData';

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

const ProcessPayment = ({ onBack, onAdvance }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const notify = useNotification();
  const totals = useMemo(() => computePayrollTotals(PAYROLL_STAFF), []);
  const previewRows = PAYROLL_STAFF.slice(0, 5);

  return (
    <>
      <PayrollInfoBar
        items={[
          { label: 'Payroll Period', value: 'November 2026', icon: IconCalendar },
          { label: 'Payroll Type', value: 'Regular Payroll', icon: IconStack2 },
          { label: 'Payroll Staff', value: PAYROLL_STAFF.length, icon: IconUsers },
          { label: 'Approval Status', value: 'Approved', icon: IconClipboardCheck, isStatus: true, statusBg: '#DCFCE7', statusColor: '#15803D' },
          { label: 'Approval Date', value: 'Nov 14, 2026', icon: IconCalendar },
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
              <Typography sx={{ fontWeight: 800, fontSize: 17 }}>Metropolitan College Secondary School</Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>PMB 1234, Abeokuta, Ogun State, Nigeria</Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                Email: bursary@metropolitan.edu.ng &nbsp;|&nbsp; Tel: 0803 123 4567
              </Typography>
            </Box>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Box sx={{ border: `1px solid ${theme.palette.divider}`, borderRadius: '8px', px: 1.5, py: 0.75, mb: 0.75 }}>
              <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>Payroll Advice No.</Typography>
              <Typography sx={{ fontWeight: 700, fontSize: 13 }}>PAY/2026/11/0001</Typography>
            </Box>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Date: November 14, 2026</Typography>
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
          <Typography sx={{ fontSize: 12.5, opacity: 0.9 }}>Staff Salary Payment for November 2026</Typography>
        </Box>

        <Typography sx={{ fontSize: 13.5, mb: 0.5 }}>The Branch Manager,</Typography>
        <Typography sx={{ fontSize: 13.5, fontWeight: 700, mb: 0.25 }}>Wema Bank Plc (SkoolPay),</Typography>
        <Typography sx={{ fontSize: 13.5, mb: 2 }}>Abeokuta Branch, Ogun State.</Typography>

        <Typography sx={{ fontWeight: 800, fontSize: 13.5, mb: 1, color: theme.palette.primary.main }}>
          RE: AUTHORITY TO PAY STAFF SALARIES – NOVEMBER 2026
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
              <SectionHeader icon={IconBuildingBank} title="Debit Account Details" isDark={isDark} />
              <Box sx={{ p: 2, flex: 1 }}>
                {[
                  ['Account Name:', 'Metropolitan College Secondary School'],
                  ['Account Number:', '0123456789'],
                  ['Bank:', 'Wema Bank Plc (SkoolPay)'],
                ].map(([k, v]) => (
                  <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>{k}</Typography>
                    <Typography sx={{ fontSize: 12.5, fontWeight: 700, textAlign: 'right' }}>{v}</Typography>
                  </Box>
                ))}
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
              <SectionHeader icon={IconReceipt2} title="Payroll Summary" isDark={isDark} />
              <Box sx={{ p: 2, flex: 1, display: 'flex', flexDirection: 'column' }}>
                {[
                  ['Total Staff:', PAYROLL_STAFF.length],
                  ['Total Earnings (Gross):', `₦${nf.format(totals.totalEarnings)}`],
                  ['Total Deductions:', `₦${nf.format(totals.totalDeductions)}`],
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
                  <Typography sx={{ fontSize: 13, fontWeight: 800, color: '#15803D' }}>₦{nf.format(totals.netPay)}</Typography>
                </Box>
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
            <TableRow>
              <TableCell colSpan={6} align="center" sx={{ ...tdCell, color: 'text.disabled' }}>
                …
              </TableCell>
            </TableRow>
            <TableRow sx={{ bgcolor: '#ECFDF5' }}>
              <TableCell colSpan={2} sx={{ ...tdCell, fontWeight: 800 }}>
                Total ({PAYROLL_STAFF.length} Staff)
              </TableCell>
              <TableCell colSpan={3} />
              <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#15803D' }}>₦{nf.format(totals.netPay)}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
          </Box>
        </Box>

        <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 3 }}>
          Please process the above mandate and credit the respective staff accounts with immediate effect and furnish
          us with a confirmation of the payment (transaction report) upon completion.
        </Typography>

        <Typography sx={{ fontSize: 13.5, mb: 3 }}>Yours faithfully,</Typography>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 5 }}>
            <Box sx={{ borderBottom: `1px solid ${theme.palette.divider}`, height: 36 }} />
            <Typography sx={{ fontWeight: 700, fontSize: 13 }}>Dr. Ademola Adenubi</Typography>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Bursar</Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 5 }}>
            <Box sx={{ borderBottom: `1px solid ${theme.palette.divider}`, height: 36 }} />
            <Typography sx={{ fontWeight: 700, fontSize: 13 }}>Prof. (Name) O. Adeyemi</Typography>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Principal</Typography>
          </Grid>
          <Grid size={{ xs: 12, sm: 2 }} sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <Box
              sx={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                border: `2px dashed ${theme.palette.divider}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'text.disabled',
              }}
            >
              <IconShieldCheck size={26} />
            </Box>
          </Grid>
        </Grid>
      </ParentCard>

      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', mt: 2, flexWrap: 'wrap' }}>
        <Button variant="outlined" color="inherit" startIcon={<IconArrowLeft size={16} />} onClick={onBack} sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}>
          Back to Review
        </Button>
        <Button variant="outlined" color="inherit" startIcon={<IconPrinter size={16} />} onClick={() => window.print()} sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}>
          Print
        </Button>
        <Button variant="outlined" color="inherit" startIcon={<IconFileDownload size={16} />} onClick={() => notify.info('Download PDF coming soon')} sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}>
          Download PDF
        </Button>
        <Button
          variant="contained"
          startIcon={<IconSend size={16} />}
          onClick={() => {
            notify.success('Payment mandate sent to bank.');
            onAdvance();
          }}
          sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700 }}
        >
          Send to Bank (e-Mandate)
        </Button>
      </Box>
    </>
  );
};

export default ProcessPayment;
