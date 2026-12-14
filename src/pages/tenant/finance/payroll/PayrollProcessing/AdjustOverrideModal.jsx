import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  useTheme,
} from '@mui/material';
import { IconPlus } from '@tabler/icons';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';
import { useNotification } from 'src/hooks/useNotification';
import payrollProcessingApi from '@/api/tenant/payroll/payrollProcessingApi';
import salaryStructureApi from '@/api/tenant/payroll/salaryStructureApi';
import { CellInput } from '../SalaryStructure/GradeStructureTab';

const nf = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Mirrors the backend's own guard in PayrollService::guardPayslipEditable —
// kept in sync so the UI disables editing before the user hits the 422,
// not after.
const EDITABLE_STATUSES = ['draft', 'generated', 'reviewed'];

// Shared by Generate Payroll's "Adjust / Override" and Review & Approve's
// "Edit" menu items — both edit the same per-payslip data through the same
// endpoint, so a change made from either tab behaves identically and never
// touches the grade or any other staff member's payslip.
const AdjustOverrideModal = ({ payslip, run, onClose, onSaved }) => {
  const theme = useTheme();
  const notify = useNotification();
  const open = Boolean(payslip);
  const editable = EDITABLE_STATUSES.includes(run?.status);

  const [localPayslip, setLocalPayslip] = useState(payslip);
  const [catalog, setCatalog] = useState([]);
  const [pendingChange, setPendingChange] = useState(null);
  const [addingComponentId, setAddingComponentId] = useState('');
  const [addingAmount, setAddingAmount] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLocalPayslip(payslip);
    setAddingComponentId('');
    setAddingAmount('');
  }, [payslip]);

  useEffect(() => {
    if (!open) return;
    salaryStructureApi
      .getComponents()
      .then(setCatalog)
      .catch(() => notify.error('Failed to load the component catalog.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!localPayslip) return null;

  const presentIds = new Set((localPayslip.components || []).map((c) => c.salaryComponentId ?? c.id));
  const availableToAdd = catalog.filter(
    (c) => c.isActive && !(localPayslip.components || []).some((pc) => pc.name === c.name),
  );

  const applySaved = (updatedPayslip) => {
    setLocalPayslip(updatedPayslip);
    onSaved?.(updatedPayslip);
  };

  const requestEditAmount = (component, newAmount) => {
    if (newAmount === component.amount) return;
    setPendingChange({
      type: 'edit',
      componentId: component.id,
      name: component.name,
      oldAmount: component.amount,
      newAmount,
    });
  };

  const requestAddComponent = () => {
    const component = catalog.find((c) => c.id === addingComponentId);
    const amount = Number(addingAmount) || 0;
    if (!component) {
      notify.error('Choose a component to add first.');
      return;
    }
    setPendingChange({
      type: 'add',
      salaryComponentId: component.id,
      name: component.name,
      newAmount: amount,
    });
  };

  const confirmPendingChange = async () => {
    if (!pendingChange) return;
    setSaving(true);
    try {
      if (pendingChange.type === 'edit') {
        const updated = await payrollProcessingApi.updatePayslipComponent(
          run.id,
          localPayslip.id,
          pendingChange.componentId,
          pendingChange.newAmount,
        );
        applySaved(updated);
        notify.success(`${pendingChange.name} updated to ₦${nf.format(pendingChange.newAmount)}.`);
      } else {
        const updated = await payrollProcessingApi.addPayslipComponent(
          run.id,
          localPayslip.id,
          pendingChange.salaryComponentId,
          pendingChange.newAmount,
        );
        applySaved(updated);
        notify.success(`${pendingChange.name} added to this payslip.`);
        setAddingComponentId('');
        setAddingAmount('');
      }
    } catch (error) {
      notify.error(error.response?.data?.message || 'Failed to update this payslip.');
    } finally {
      setSaving(false);
      setPendingChange(null);
    }
  };

  const earnings = (localPayslip.components || []).filter((c) => c.category === 'earning');
  const deductions = (localPayslip.components || []).filter((c) => c.category === 'deduction');

  const renderRow = (component) => (
    <Box key={component.id} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 0.5 }}>
      <Typography sx={{ fontSize: 13 }}>{component.name}</Typography>
      {editable ? (
        <CellInput value={component.amount} onCommit={(amount) => requestEditAmount(component, amount)} />
      ) : (
        <Typography sx={{ fontSize: 13, fontWeight: 700 }}>₦{nf.format(component.amount)}</Typography>
      )}
    </Box>
  );

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
        <DialogTitle>
          Adjust / Override — {localPayslip.name}
          {localPayslip.staffId ? ` (${localPayslip.staffId})` : ''}
        </DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {!editable && (
            <Typography sx={{ fontSize: 12.5, color: 'warning.main', mb: 1 }}>
              This payroll run has moved past the stage where payslips can be adjusted.
            </Typography>
          )}

          <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', mt: 0.5 }}>
            Earnings
          </Typography>
          {earnings.length > 0 ? (
            earnings.map(renderRow)
          ) : (
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>No earning components yet.</Typography>
          )}

          <Divider sx={{ my: 1 }} />

          <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase' }}>
            Deductions
          </Typography>
          {deductions.length > 0 ? (
            deductions.map(renderRow)
          ) : (
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>No deduction components yet.</Typography>
          )}

          <Divider sx={{ my: 1 }} />

          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography sx={{ fontSize: 13, fontWeight: 700 }}>Net Pay</Typography>
            <Typography sx={{ fontSize: 13, fontWeight: 800, color: theme.palette.primary.main }}>
              ₦{nf.format(localPayslip.netPay)}
            </Typography>
          </Box>

          {editable && (
            <>
              <Divider sx={{ my: 1 }} />
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', mb: 0.5 }}>
                Add Component
              </Typography>
              {availableToAdd.length > 0 ? (
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                  <FormControl size="small" sx={{ flex: 1 }}>
                    <InputLabel id="add-component-label">Component</InputLabel>
                    <Select
                      labelId="add-component-label"
                      label="Component"
                      value={addingComponentId}
                      onChange={(e) => setAddingComponentId(e.target.value)}
                    >
                      {availableToAdd.map((c) => (
                        <MenuItem key={c.id} value={c.id}>
                          {c.name} ({c.category})
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <TextField
                    size="small"
                    type="number"
                    label="Amount"
                    value={addingAmount}
                    onChange={(e) => setAddingAmount(e.target.value)}
                    sx={{ width: 110 }}
                  />
                  <Button
                    variant="outlined"
                    onClick={requestAddComponent}
                    disabled={!addingComponentId || saving}
                    sx={{ minWidth: 0, px: 1.25, borderRadius: '8px' }}
                  >
                    <IconPlus size={16} />
                  </Button>
                </Box>
              ) : (
                <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
                  Every active catalog component is already on this payslip.
                </Typography>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Close</Button>
        </DialogActions>
      </Dialog>

      <ConfirmationDialog
        open={Boolean(pendingChange)}
        onClose={() => setPendingChange(null)}
        onConfirm={confirmPendingChange}
        title={pendingChange?.type === 'add' ? 'Add Component' : 'Adjust Component Amount'}
        message={
          pendingChange?.type === 'add'
            ? `Add ${pendingChange?.name} at ₦${nf.format(pendingChange?.newAmount)} to ${localPayslip.name}'s payslip? This affects only this one staff member, never the grade.`
            : `Change ${pendingChange?.name} from ₦${nf.format(pendingChange?.oldAmount)} to ₦${nf.format(pendingChange?.newAmount)} for ${localPayslip.name}? This affects only this one staff member, never the grade.`
        }
        severity="warning"
        confirmText={saving ? 'Saving...' : 'Confirm'}
      />
    </>
  );
};

export default AdjustOverrideModal;
