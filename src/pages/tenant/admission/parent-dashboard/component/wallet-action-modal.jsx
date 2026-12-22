import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
  Box,
  Typography,
  Alert,
  Stack,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import { createWardWallet, createParentWallet } from '@/api/tenant/admission/admissionApi';
import useNotification from '@/hooks/useNotification';

const naira = (n) => `₦${(Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

/**
 * One modal for both halves of the wallet flow — which half it shows is
 * decided purely by whether `existingWallet` was passed in, not a separate
 * mode flag:
 *  - no existingWallet: a "Create Wallet" CTA that calls SkoolPay and swaps
 *    straight to the account-details view the moment it succeeds.
 *  - existingWallet given: goes straight to that details view, telling the
 *    owner to transfer money in — the balance then updates on its own once
 *    SkoolPay's existing WALLET_TRANSACTION webhook confirms the transfer.
 */
const WalletActionModal = ({ open, onClose, ownerName, wardId, existingWallet, onWalletCreated }) => {
  const notify = useNotification();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null);
  const [copied, setCopied] = useState(false);

  const wallet = created || existingWallet;

  const handleCreate = async () => {
    setLoading(true);
    setError('');
    try {
      const res = wardId ? await createWardWallet(wardId) : await createParentWallet();
      if (res?.status) {
        setCreated(res.data);
        onWalletCreated && onWalletCreated(res.data);
      } else {
        setError(res?.message || 'Unable to create a wallet right now. Please try again shortly.');
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to create a wallet right now. Please try again shortly.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!wallet?.account_number) return;
    try {
      // navigator.clipboard only exists in a secure context (HTTPS or
      // literally "localhost") — plain-HTTP dev domains like
      // *.crownbirth.test don't qualify, so it's undefined there and
      // `?.writeText(...)` used to silently no-op while the rest of this
      // still claimed success. Same execCommand fallback already used in
      // WalletCard.jsx.
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(wallet.account_number);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = wallet.account_number;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      notify.success('Account number copied');
      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      notify.error('Could not copy account number');
    }
  };

  const handleClose = () => {
    setError('');
    setCreated(null);
    setCopied(false);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '14px' } }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1 }}>
        <Typography variant="h6" fontWeight={700} fontSize={16}>
          {wallet ? 'Fund Wallet' : 'Create Wallet'}
        </Typography>
        <IconButton onClick={handleClose} size="small">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        {error && (
          <Alert severity="error" sx={{ borderRadius: 2, mb: 2 }}>
            {error}
          </Alert>
        )}

        {!wallet ? (
          <Stack spacing={2} alignItems="center" sx={{ py: 2, textAlign: 'center' }}>
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                bgcolor: '#eff6ff',
                color: '#2563eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AccountBalanceWalletOutlinedIcon sx={{ fontSize: 28 }} />
            </Box>
            <Typography sx={{ fontSize: 13.5, color: '#475569' }}>
              {ownerName ? `${ownerName} doesn't` : "You don't"} have a wallet yet. Create one to get a
              dedicated account number {ownerName ? `for ${ownerName}` : ''} that can be funded by bank
              transfer at any time.
            </Typography>
          </Stack>
        ) : (
          <Stack spacing={1.5} sx={{ py: 1 }}>
            <Typography sx={{ fontSize: 13, color: '#475569' }}>
              Transfer any amount to the account below to fund {ownerName ? `${ownerName}'s` : 'your'} wallet.
              The balance updates automatically once the transfer is confirmed.
            </Typography>
            <Box sx={{ bgcolor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', p: 1.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>
                    ACCOUNT NUMBER
                  </Typography>
                  <Typography sx={{ fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
                    {wallet.account_number}
                  </Typography>
                </Box>
                <IconButton size="small" onClick={handleCopy}>
                  {copied ? (
                    <CheckIcon sx={{ fontSize: 16, color: '#16a34a' }} />
                  ) : (
                    <ContentCopyIcon sx={{ fontSize: 16 }} />
                  )}
                </IconButton>
              </Stack>
              <Stack direction="row" justifyContent="space-between" sx={{ mt: 1.25 }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>BANK</Typography>
                  <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                    {wallet.bank_name || '—'}
                  </Typography>
                </Box>
                <Box textAlign="right" sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>
                    ACCOUNT NAME
                  </Typography>
                  <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                    {wallet.account_name || '—'}
                  </Typography>
                </Box>
              </Stack>
              <Box sx={{ borderTop: '1px solid #e2e8f0', mt: 1.25, pt: 1.25 }}>
                <Typography sx={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>
                  CURRENT BALANCE
                </Typography>
                <Typography sx={{ fontSize: 16, fontWeight: 800, color: '#16a34a' }}>
                  {naira(wallet.balance)}
                </Typography>
              </Box>
            </Box>
          </Stack>
        )}
      </DialogContent>

      <DialogActions>
        {!wallet ? (
          <Button
            variant="contained"
            disableElevation
            fullWidth
            onClick={handleCreate}
            disabled={loading}
            sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700 }}
          >
            {loading ? 'Creating…' : 'Create Wallet'}
          </Button>
        ) : (
          <Button
            onClick={handleClose}
            fullWidth
            variant="outlined"
            sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700 }}
          >
            Done
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default WalletActionModal;
