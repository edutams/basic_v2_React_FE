import React from 'react';
import { Box, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';

const nf = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Read-only payslip breakdown — shared by Generate Payroll's "View Payslip"
// and Review & Approve's "View Breakdown" menu items so both tabs show
// exactly the same figures in exactly the same layout.
const PayslipBreakdownDialog = ({ payslip, onClose }) => (
  <Dialog open={Boolean(payslip)} onClose={onClose} maxWidth="xs" fullWidth>
    {payslip && (
      <>
        <DialogTitle>
          {payslip.name}
          {payslip.staffId ? ` (${payslip.staffId})` : ''}
        </DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {[
            ...(payslip.components || []).filter((c) => c.category === 'earning').map((c) => [c.name, c.amount]),
            ['Total Earnings', payslip.totalEarnings],
            ...(payslip.components || []).filter((c) => c.category === 'deduction').map((c) => [c.name, c.amount]),
            ['Total Deductions', payslip.totalDeductions],
            ['Net Pay', payslip.netPay],
          ].map(([k, v]) => (
            <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{k}</Typography>
              <Typography sx={{ fontSize: 13, fontWeight: 700 }}>₦{nf.format(v)}</Typography>
            </Box>
          ))}
          {(payslip.components || []).length === 0 && (
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary', pt: 1 }}>
              No components on this payslip yet — use Adjust / Override to add some.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Close</Button>
        </DialogActions>
      </>
    )}
  </Dialog>
);

export default PayslipBreakdownDialog;
