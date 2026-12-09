import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogActions,
  Box,
  Grid,
  TextField,
  Button,
  FormControl,
  Select,
  MenuItem,
  Typography,
  IconButton,
  InputAdornment,
  CircularProgress,
  Alert,
  useTheme,
} from '@mui/material';
import { IconX, IconBuildingBank, IconShieldCheck, IconCircleCheck } from '@tabler/icons';
import { fetchBanks, resolveVendorAccount } from '@/api/tenant/finance/vendorApi';
import staffApi from '@/api/tenant/staffs/staffApi';
import { useNotification } from '@/hooks/useNotification';

// Reuses the exact same SkoolPay bank-list/account-validation endpoints
// already built and validated for the Vendor Manager module
// (fetchBanks/resolveVendorAccount), mirroring AddVendorModal.jsx's
// bank-select -> account-number -> validate -> resolved-name-shown flow —
// no backend duplication, same UX the bursar already knows.
const StaffBankDetailsModal = ({ open, onClose, staffUserId, staffName, bankDetails, hasSalaryAssignment, onSaved }) => {
  const theme = useTheme();
  const notify = useNotification();

  const [banks, setBanks] = useState([]);
  const [banksLoading, setBanksLoading] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [resolveError, setResolveError] = useState('');
  const [saving, setSaving] = useState(false);

  const [bankCode, setBankCode] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    if (open && banks.length === 0) {
      setBanksLoading(true);
      fetchBanks()
        .then((res) => {
          const list = res?.data?.result || [];
          setBanks([...list].sort((a, b) => (a.bank_name || '').localeCompare(b.bank_name || '')));
        })
        .catch(() => setBanks([]))
        .finally(() => setBanksLoading(false));
    }
  }, [open, banks.length]);

  useEffect(() => {
    if (!open) return;
    setResolveError('');
    const existingBank = banks.find((b) => b.bank_name === bankDetails?.bank_name);
    setBankCode(existingBank?.bank_code || '');
    setBankName(bankDetails?.bank_name || '');
    setAccountNumber(bankDetails?.account_number || '');
    setAccountName(bankDetails?.account_name || '');
    setVerified(Boolean(bankDetails?.bank_name && bankDetails?.account_number));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, staffUserId, banks]);

  const handleValidateAccount = () => {
    setResolveError('');
    setResolving(true);
    resolveVendorAccount({ account_number: accountNumber, bank_code: bankCode, bank_name: bankName })
      .then((res) => {
        setAccountName(res?.data?.account_name || '');
        setVerified(true);
      })
      .catch((err) => {
        setVerified(false);
        setResolveError(
          err.response?.data?.message ||
            'Could not verify this account number. Please confirm it is correct and try again.',
        );
      })
      .finally(() => setResolving(false));
  };

  const handleSave = () => {
    setSaving(true);
    staffApi
      .updateBankDetails(staffUserId, {
        bank_name: bankName,
        account_number: accountNumber,
        account_name: accountName,
      })
      .then((res) => {
        notify.success('Bank details updated successfully.');
        onSaved?.(res.data);
        onClose();
      })
      .catch((err) => {
        notify.error(err.response?.data?.message || 'Failed to update bank details.');
      })
      .finally(() => setSaving(false));
  };

  const canValidate = Boolean(bankCode) && Boolean(accountNumber) && !resolving;
  const canSave = Boolean(bankName) && Boolean(accountNumber) && verified && !saving && hasSalaryAssignment !== false;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: '16px' } }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', px: 3, pt: 3, pb: 2 }}>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: '12px',
              bgcolor: theme.palette.primary.main,
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <IconBuildingBank size={22} />
          </Box>
          <Box>
            <Typography sx={{ fontSize: 20, fontWeight: 700 }}>Bank Details</Typography>
            <Typography sx={{ fontSize: 13.5, color: 'text.secondary', mt: 0.25 }}>
              {staffName ? `Salary payment account for ${staffName}` : 'Salary payment account'}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={onClose} size="small">
          <IconX size={20} />
        </IconButton>
      </Box>

      <DialogContent sx={{ pt: 1 }}>
        {hasSalaryAssignment === false && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            This staff member has no salary grade assigned yet. Assign a salary grade first, then set bank details.
          </Alert>
        )}
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography sx={{ fontWeight: 600, fontSize: 13.5, mb: 0.75 }}>Bank</Typography>
            <FormControl fullWidth size="small">
              <Select
                displayEmpty
                value={bankCode}
                disabled={hasSalaryAssignment === false}
                onChange={(e) => {
                  const bank = banks.find((b) => b.bank_code === e.target.value);
                  setBankCode(e.target.value);
                  setBankName(bank?.bank_name || '');
                  setVerified(false);
                }}
              >
                <MenuItem value="" disabled>
                  {banksLoading ? 'Loading banks...' : 'Select bank'}
                </MenuItem>
                {banks.map((bank) => (
                  <MenuItem key={bank.bank_code} value={bank.bank_code}>
                    {bank.bank_name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography sx={{ fontWeight: 600, fontSize: 13.5, mb: 0.75 }}>Account Number</Typography>
            <TextField
              fullWidth
              size="small"
              placeholder="e.g., 0123456789"
              value={accountNumber}
              disabled={hasSalaryAssignment === false}
              onChange={(e) => {
                setAccountNumber(e.target.value);
                setVerified(false);
              }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <Button
                      size="small"
                      onClick={handleValidateAccount}
                      disabled={!canValidate}
                      sx={{ textTransform: 'none', fontWeight: 700, fontSize: 11.5, minWidth: 0 }}
                    >
                      {resolving ? <CircularProgress size={14} /> : 'Validate'}
                    </Button>
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          <Grid size={12}>
            <Typography sx={{ fontWeight: 600, fontSize: 13.5, mb: 0.75 }}>Account Name</Typography>
            <TextField
              fullWidth
              size="small"
              placeholder="Filled in automatically after validating the account number"
              value={accountName}
              InputProps={{
                readOnly: true,
                endAdornment: verified && (
                  <InputAdornment position="end">
                    <IconShieldCheck size={16} color={theme.palette.success.main} />
                  </InputAdornment>
                ),
              }}
            />
            {verified && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                <IconCircleCheck size={13} color={theme.palette.success.main} />
                <Typography sx={{ fontSize: 11.5, color: theme.palette.success.main }}>Account verified</Typography>
              </Box>
            )}
            {resolveError && (
              <Alert severity="error" sx={{ mt: 1, py: 0, fontSize: 12 }}>
                {resolveError}
              </Alert>
            )}
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 3 }}>
        <Button variant="outlined" color="inherit" onClick={onClose} sx={{ textTransform: 'none', fontWeight: 600 }}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={!canSave}
          sx={{ textTransform: 'none', fontWeight: 700 }}
        >
          {saving ? 'Saving...' : 'Save Bank Details'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default StaffBankDetailsModal;
