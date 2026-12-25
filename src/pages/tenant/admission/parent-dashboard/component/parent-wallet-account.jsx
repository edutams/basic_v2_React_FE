import React, { useState } from 'react';
import { Box, Card, Typography, Stack, Button, IconButton, Tooltip, useTheme } from '@mui/material';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import WalletTransactionsModal from './wallet-transactions-modal';
import WalletActionModal from './wallet-action-modal';

const ParentWalletAccount = ({
  totalPayable = 0,
  currentTermDue = null,
  overdueBalance = 0,
  optionalFeesCount = 0,
  optionalFeesAmount = 0,
  accountNumber,
  accountName,
  bankName,
  walletBalance,
  parentName,
  onWalletCreated,
}) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';
  const [transactionsOpen, setTransactionsOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);

  return (
    <>
      <Card
        elevation={0}
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          borderRadius: '14px',
          bgcolor: '#ffffff',
          border: '1px solid #e2e8f0',
          p: 1,
          boxShadow: '0 4px 18px rgba(15, 23, 42, 0.08)',
          transition: 'all 0.2s ease',
          '&:hover': {
            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
          },
        }}
      >
        {/* Header */}
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" alignItems="center" spacing={1}>
            <Box
              sx={{
                width: 30,
                height: 30,
                borderRadius: '7px',
                bgcolor: '#eff6ff',
                color: '#2563eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AccountBalanceWalletOutlinedIcon sx={{ fontSize: 17 }} />
            </Box>
            <Typography
              sx={{ fontWeight: 800, fontSize: 14, color: '#1e293b', whiteSpace: 'nowrap' }}
            >
              Parent Wallet Account
            </Typography>
          </Stack>
          <IconButton size="small" sx={{ color: '#64748b', p: 0.5 }}>
            <MoreVertIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Stack>

        {/* Payable Amount Block */}
        <Box
          sx={{
            bgcolor: '#fff5f5',
            border: '1px solid #ffe4e6',
            borderRadius: '9px',
            p: 1.5,
            mb: 2,
          }}
        >
          <Tooltip
            title="Mandatory fees only, across every ward — an optional fee is never included here, even if one is available below."
            placement="top"
            arrow
          >
            <Typography
              sx={{
                fontSize: 9.5,
                fontWeight: 800,
                color: '#e11d48',
                letterSpacing: 0.4,
                cursor: 'help',
                width: 'fit-content',
              }}
            >
              COMPULSORY FEES DUE (ALL WARDS)
            </Typography>
          </Tooltip>
          <Typography
            sx={{
              fontSize: 35,
              fontWeight: 800,
              color: '#e11d48',
              lineHeight: 1.1,
              mt: 0.35,
              letterSpacing: -0.3,
              whiteSpace: 'nowrap',
            }}
          >
            ₦{totalPayable.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </Typography>
          <Typography sx={{ fontSize: 10.5, color: '#64748b', mt: 0.2, fontWeight: 500 }}>
            Amount due to be paid
          </Typography>

          {/* Never counted above — just a heads-up so Pay Now isn't a
              surprise when Pay School Fees also offers these. */}
          {optionalFeesCount > 0 && (
            <Tooltip
              title={`${optionalFeesCount} optional fee${optionalFeesCount === 1 ? '' : 's'} available across your wards this term — not required, shown on Pay School Fees.`}
              placement="top"
              arrow
            >
              <Typography
                sx={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: '#7c3aed',
                  mt: 0.75,
                  cursor: 'help',
                  width: 'fit-content',
                }}
              >
                ✦ {optionalFeesCount} optional fee{optionalFeesCount === 1 ? '' : 's'} available: ₦
                {optionalFeesAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </Typography>
            </Tooltip>
          )}

          {/* Breakdown — only shown once there's an overdue half to explain,
              so a ward's unpaid previous term never again looks like
              nothing is owed only for Pay School Fees to then block them
              over that exact balance. */}
          {overdueBalance > 0 && (
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ mt: 1, pt: 1, borderTop: '1px dashed #fecdd3' }}
            >
              <Box sx={{ flex: 1 }}>
                <Typography sx={{ fontSize: 9, fontWeight: 700, color: '#9f1239' }}>
                  Current Term
                </Typography>
                <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#1e293b' }}>
                  ₦{(currentTermDue ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </Typography>
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography sx={{ fontSize: 9, fontWeight: 700, color: '#9f1239' }}>
                  Overdue (Previous Terms)
                </Typography>
                <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#be123c' }}>
                  ₦{overdueBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </Typography>
              </Box>
            </Stack>
          )}

          {/* This combined figure can span more than one unpaid term —
              Pay School Fees only ever unlocks them oldest-first, so make
              that sequencing explicit rather than let "Pay Now" look like
              it should clear everything shown here in one go. */}
          {overdueBalance > 0 && (
            <Typography sx={{ fontSize: 9.5, color: '#9f1239', mt: 0.75, fontStyle: 'italic' }}>
              Cleared oldest term first — any further unpaid term unlocks once the current one is
              settled.
            </Typography>
          )}
        </Box>

        <Box sx={{ mb: 1.75 }}>
          <Typography sx={{ fontSize: 10.5, fontWeight: 700, color: '#475569', mb: 0.75 }}>
            Wallet Account Details (Parent)
          </Typography>
          {accountNumber ? (
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography sx={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>
                  Account Number
                </Typography>
                <Typography sx={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>
                  {accountNumber}
                  {bankName && ` (${bankName} Bank)`}
                </Typography>
              </Box>
              {walletBalance != null && (
                <Box textAlign="right">
                  <Typography sx={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>
                    Balance
                  </Typography>
                  <Typography sx={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>
                    ₦{Number(walletBalance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </Typography>
                </Box>
              )}
            </Stack>
          ) : (
            <Box
              sx={{
                bgcolor: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: '9px',
                px: 1.25,
                py: 0.75,
              }}
            >
              <Typography
                sx={{ fontSize: 10.5, fontWeight: 600, color: '#1d4ed8', lineHeight: 1.4 }}
              >
                ℹ️ A wallet account has not been generated for {parentName || 'you'} yet. Tap Create
                Wallet below to set one up.
              </Typography>
            </Box>
          )}
        </Box>

        {/* Buttons */}
        <Stack direction="row" spacing={0.75}>
          <Button
            variant="contained"
            size="small"
            disableElevation
            startIcon={<AddCircleOutlineIcon sx={{ fontSize: 14 }} />}
            onClick={() => setWalletModalOpen(true)}
            sx={{
              flex: 1,
              borderRadius: '7px',
              textTransform: 'none',
              fontSize: 11,
              fontWeight: 700,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              px: 0.75,
              py: 0.5,
              whiteSpace: 'nowrap',
              boxShadow: (t) => `0 2px 6px ${t.palette.primary.main}33`,
              '&:hover': { bgcolor: 'primary.dark' },
            }}
          >
            {accountNumber ? 'Fund Wallet' : 'Create Wallet'}
          </Button>
          <Button
            variant="outlined"
            color="inherit"
            size="small"
            startIcon={<ReceiptLongOutlinedIcon sx={{ fontSize: 14 }} />}
            onClick={() => setTransactionsOpen(true)}
            sx={{
              flex: 1,
              borderRadius: '7px',
              textTransform: 'none',
              fontSize: 11,
              fontWeight: 700,
              color: '#2563eb',
              borderColor: '#2563eb',
              px: 0.75,
              py: 0.5,
              whiteSpace: 'nowrap',
              // The real cause of "hover is white": this app's theme
              // (theme/Components.jsx MuiButton.outlinedPrimary) hardcodes
              // outlined+primary buttons to `color: white` on hover — that
              // theme rule was winning over this file's own hover sx, since
              // an unset `color` prop here defaults to "primary" and matches
              // it. `color="inherit"` above opts this button out of that
              // variant entirely so this sx is the only styling in play.
              '&:hover': {
                borderColor: '#1d4ed8',
                bgcolor: isDarkMode ? 'rgba(37,99,235,0.25)' : '#dbeafe',
                color: '#1d4ed8',
              },
            }}
          >
            Wallet Transactions
          </Button>
        </Stack>
      </Card>
      <WalletTransactionsModal open={transactionsOpen} onClose={() => setTransactionsOpen(false)} />
      <WalletActionModal
        open={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        ownerName={parentName}
        wardId={null}
        existingWallet={
          accountNumber
            ? {
                account_number: accountNumber,
                account_name: accountName,
                bank_name: bankName,
                balance: walletBalance,
              }
            : null
        }
        onWalletCreated={onWalletCreated}
      />
    </>
  );
};

export default ParentWalletAccount;
