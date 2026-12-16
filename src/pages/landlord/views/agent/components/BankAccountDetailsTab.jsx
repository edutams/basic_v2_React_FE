import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  TextField,
  MenuItem,
  Button,
  Alert,
  Skeleton,
  Divider,
} from '@mui/material';
import { IconBuildingBank } from '@tabler/icons-react';
import ReusableModal from '@/components/shared/ReusableModal';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';
import ManageBankService from '@/components/landlord/add-agent/components/ManageBankService';
import { useNotification } from '@/hooks/useNotification';
import { fetchSkoolPayBanks, resolveAccount, saveAccount } from '@/api/landlord/bank-service/bankService';

const EMPTY_FORM = { bankCode: '', bankName: '', account_number: '' };

// Organization-level "Bank Account Details" tab — lets an agent set/update
// the bank account their payouts (subscriptions/commission) are settled to.
// Two-step flow, matching the tenant Bursary Payment Name setup: resolve the
// account name against the selected bank first, let the user confirm it's
// really their account, only then persist it.
const BankAccountDetailsTab = ({ organizationId, organization, onSaved }) => {
  const notify = useNotification();

  const [banks, setBanks] = useState([]);
  const [banksLoading, setBanksLoading] = useState(true);
  const [banksError, setBanksError] = useState(null);

  const [bankServiceModalOpen, setBankServiceModalOpen] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [resolving, setResolving] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resolvedAccountName, setResolvedAccountName] = useState('');
  const [saving, setSaving] = useState(false);

  const loadBanks = async () => {
    if (!organizationId) return;
    setBanksLoading(true);
    setBanksError(null);
    try {
      const res = await fetchSkoolPayBanks(organizationId);
      // The SkoolPay bank list response has duplicate entries sharing the
      // same bank_code — deduped here (not just at the render key) since
      // duplicate <MenuItem> values also make the select behave oddly,
      // not just trigger React's duplicate-key warning.
      const uniqueBanks = Array.from(
        new Map((res?.data?.result || []).map((b) => [b.bank_code, b])).values(),
      ).sort((a, b) => (a.bank_name || '').localeCompare(b.bank_name || ''));
      setBanks(uniqueBanks);
    } catch (err) {
      setBanksError(
        err?.response?.data?.message || 'Failed to load banks. Please set a bank service first.',
      );
    } finally {
      setBanksLoading(false);
    }
  };

  useEffect(() => {
    loadBanks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [organizationId]);

  const bankAccount = organization?.bank_account;
  const hasAccount = Boolean(bankAccount?.withdrawal_account_number);

  const openEdit = () => {
    // Prefill from the agent's current real-world bank details (not the
    // virtual wallet) so they only have to change what's actually wrong,
    // instead of re-entering everything from scratch.
    const matchedBank = banks.find((b) => b.bank_name === bankAccount?.withdrawal_bank_name);
    setForm({
      bankCode: matchedBank?.bank_code || '',
      bankName: matchedBank?.bank_name || bankAccount?.withdrawal_bank_name || '',
      account_number: bankAccount?.withdrawal_account_number || '',
    });
    setEditOpen(true);
  };

  const handleResolve = async () => {
    if (!form.bankCode || !form.account_number) {
      notify.error('Select a bank and enter the account number');
      return;
    }
    setResolving(true);
    try {
      // ", " (comma + space) — the external validate-account endpoint splits
      // on this exact delimiter (explode(", ", $bank)) to pull the bank code
      // back out, and BankController::saveAccount() forwards this same
      // string straight through to a second external call.
      const bankValue = `${form.bankCode}, ${form.bankName}`;
      const res = await resolveAccount({
        organizationId,
        bank: bankValue,
        accountNumber: form.account_number,
      });
      // resolveAccount()'s envelope is { status, message, data: <external> },
      // and the external validate-account response is itself
      // { status: 'success', data: '<resolved name>' } — so the name is two
      // levels down.
      const name = res?.data?.data || '';
      if (!name) {
        notify.error('Could not verify this account number with the selected bank.');
        return;
      }
      setResolvedAccountName(name);
      setConfirmOpen(true);
    } catch (err) {
      notify.error(err?.response?.data?.message || 'Failed to validate account');
    } finally {
      setResolving(false);
    }
  };

  const handleConfirmSave = async () => {
    setSaving(true);
    try {
      // The external interest_party record's fname/lname now come from
      // re-validating this bank/account pair server-side (BankController::
      // saveAccount()), not from this form — only the bank + account number
      // actually need to travel from here.
      const bankValue = `${form.bankCode}, ${form.bankName}`;
      await saveAccount({
        organizationId,
        bank: bankValue,
        accountNumber: form.account_number,
      });
      notify.success('Bank account details saved successfully');
      setEditOpen(false);
      setForm(EMPTY_FORM);
      onSaved?.();
    } catch (err) {
      notify.error(err?.response?.data?.message || 'Failed to save bank account details');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 520 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h6" fontWeight={700}>
          Bank Account Details
        </Typography>
        <Button variant="contained" size="small" startIcon={<IconBuildingBank size={16} />} onClick={openEdit}>
          {hasAccount ? 'Update Bank Account' : 'Set Up Bank Account'}
        </Button>
      </Box>

      {banksError && (
        <Alert
          severity="warning"
          sx={{ mb: 2 }}
          action={
            <Button color="inherit" size="small" onClick={() => setBankServiceModalOpen(true)}>
              Set Bank Service
            </Button>
          }
        >
          {banksError}
        </Alert>
      )}

      {hasAccount ? (
        <Box
          sx={{
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: '10px',
            p: 2,
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.75 }}>
            <Typography variant="body2" color="text.secondary">
              Bank Name
            </Typography>
            <Typography variant="body2" fontWeight={600}>
              {bankAccount.withdrawal_bank_name}
            </Typography>
          </Box>
          <Divider />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.75 }}>
            <Typography variant="body2" color="text.secondary">
              Account Number
            </Typography>
            <Typography variant="body2" fontWeight={600}>
              {bankAccount.withdrawal_account_number}
            </Typography>
          </Box>
          <Divider />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.75 }}>
            <Typography variant="body2" color="text.secondary">
              Account Name
            </Typography>
            <Typography variant="body2" fontWeight={600}>
              {bankAccount.withdrawal_account_name}
            </Typography>
          </Box>
        </Box>
      ) : (
        <Alert severity="info">No bank account has been set up for this agent yet.</Alert>
      )}

      <ReusableModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Bank Account Details"
        size="small"
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
          {banksLoading ? (
            <Skeleton variant="rounded" height={40} />
          ) : (
            <TextField
              select
              fullWidth
              size="small"
              label="Select Bank Name"
              value={form.bankCode}
              onChange={(e) => {
                const selected = banks.find((b) => b.bank_code === e.target.value);
                setForm((p) => ({
                  ...p,
                  bankCode: e.target.value,
                  bankName: selected?.bank_name || '',
                }));
              }}
            >
              {banks.map((b) => (
                <MenuItem key={b.bank_code} value={b.bank_code}>
                  {b.bank_name}
                </MenuItem>
              ))}
            </TextField>
          )}

          <TextField
            fullWidth
            size="small"
            label="Account Number"
            value={form.account_number}
            onChange={(e) => setForm((p) => ({ ...p, account_number: e.target.value }))}
          />

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
            <Button size="small" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button variant="contained" size="small" onClick={handleResolve} disabled={resolving}>
              {resolving ? 'Validating…' : 'Continue'}
            </Button>
          </Box>
        </Box>
      </ReusableModal>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSave}
        title="Your Account Details"
        severity="info"
        confirmText={saving ? 'Saving…' : 'Yes Continue!'}
        cancelText="No, Exit!"
        message={
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="body2">Account Name: {resolvedAccountName}</Typography>
            <Typography variant="body2">Account Number: {form.account_number}</Typography>
            <Typography variant="body2">Bank Name: {form.bankName}</Typography>
          </Box>
        }
      />

      <ManageBankService
        open={bankServiceModalOpen}
        onClose={() => setBankServiceModalOpen(false)}
        agent={organization ? { id: organizationId, bank_service_id: organization.bank_service_id } : { id: organizationId }}
        onSave={loadBanks}
      />
    </Box>
  );
};

export default BankAccountDetailsTab;
