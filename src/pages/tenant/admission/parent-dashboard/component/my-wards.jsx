import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { encodeLinkParams } from '@/utils/scoreLinks';
import {
  Box,
  Typography,
  Stack,
  Avatar,
  Card,
  Button,
  CircularProgress,
  IconButton,
  Skeleton,
  Tooltip,
} from '@mui/material';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import PaymentOutlinedIcon from '@mui/icons-material/PaymentOutlined';
import ReceiptOutlinedIcon from '@mui/icons-material/ReceiptOutlined';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import WardPaymentHistoryModal from './ward-payment-history-modal';
import { createWardWallet } from '@/api/tenant/admission/admissionApi';
import useNotification from '@/hooks/useNotification';

function GaugeRing({ value, label, color }) {
  return (
    <Stack direction="row" alignItems="center" spacing={0.8} sx={{ flex: 1, minWidth: 0 }}>
      <Box sx={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}>
        <CircularProgress
          variant="determinate"
          value={100}
          size={32}
          thickness={4.5}
          sx={{ color: '#e2e8f0' }}
        />
        <CircularProgress
          variant="determinate"
          value={value}
          size={32}
          thickness={4.5}
          sx={{
            color,
            position: 'absolute',
            left: 0,
            '& .MuiCircularProgress-circle': { strokeLinecap: 'round' },
          }}
        />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: 9.5,
            color: '#64748b',
            fontWeight: 600,
            lineHeight: 1.1,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {label}
        </Typography>
        <Typography
          sx={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', lineHeight: 1.1, mt: 0.1 }}
        >
          {value != null ? value : 0}%
        </Typography>
      </Box>
    </Stack>
  );
}

const initialsOf = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'W';

const WardCard = ({ ward, onSelect, isSelected, onViewPayments }) => {
  const navigate = useNavigate();
  const notify = useNotification();
  const [createdWallet, setCreatedWallet] = useState(null);
  const [creatingWallet, setCreatingWallet] = useState(false);

  // createdWallet overrides the prop the moment creation succeeds, so the
  // account details show immediately without waiting on the parent to
  // refetch the whole ward list.
  const walletAccount = createdWallet?.account_number || ward.walletAccount;
  const walletBankName = createdWallet?.bank_name || ward.walletBankName;
  const walletBalance = createdWallet ? createdWallet.balance : ward.walletBalance;

  const handleCreateWallet = async (e) => {
    e.stopPropagation();
    if (creatingWallet) return;
    setCreatingWallet(true);
    try {
      const res = await createWardWallet(ward.id);
      if (res?.status && res.data) {
        setCreatedWallet(res.data);
        notify.success(res.message || 'Wallet created successfully');
      } else {
        notify.error(res?.message || 'Unable to create a wallet right now. Please try again shortly.');
      }
    } catch (err) {
      notify.error(
        err.response?.data?.message || 'Unable to create a wallet right now. Please try again shortly.',
      );
    } finally {
      setCreatingWallet(false);
    }
  };

  return (
    <Card
      elevation={0}
      onClick={() => onSelect && onSelect(ward)}
      sx={{
        width: '100%',
        borderRadius: '12px',
        border: '1.5px solid',
        borderColor: isSelected ? '#dc2626' : '#e2e8f0',
        bgcolor: isSelected ? '#fff5f5' : '#ffffff',
        p: 1,
        boxShadow: isSelected
          ? '0 4px 16px rgba(220, 38, 38, 0.12)'
          : '0 4px 16px rgba(15, 23, 42, 0.08)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
        cursor: 'pointer',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
        },
      }}
    >
      <Box>
        {/* Header: Avatar + Name/Class (status sits below, aligned right) */}
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Avatar
            src={ward.avatar}
            alt={ward.name}
            sx={{
              width: 42,
              height: 42,
              borderRadius: '50%',
              flexShrink: 0,
              border: isSelected ? '2px solid #dc2626' : '2px solid transparent',
              bgcolor: ward.statusBg || '#dbeafe',
              color: ward.statusColor || '#2563eb',
              fontSize: 15,
              fontWeight: 700,
            }}
          >
            {!ward.avatar && initialsOf(ward.name)}
          </Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              sx={{
                fontWeight: 800,
                fontSize: 13.5,
                color: '#1e293b',
                lineHeight: 1.25,
              }}
            >
              {ward.name}
            </Typography>{' '}
            <Typography
              sx={{
                fontSize: 11,
                color: '#64748b',
                fontWeight: 500,
                mt: 0.2,
              }}
            >
              {ward.class && ward.class !== '—' ? (
                <>
                  {ward.class}
                  {ward.age != null && ` • Age: ${ward.age} yrs`}
                </>
              ) : (
                <Typography
                  component="span"
                  sx={{ fontSize: 10, color: '#94a3b8', fontStyle: 'italic' }}
                >
                  Not yet added to class
                </Typography>
              )}
            </Typography>
          </Box>
        </Stack>

        {/* Status — below the class section, aligned right */}
        <Stack direction="row" justifyContent="flex-end" sx={{ mt: 1 }}>
          <Box
            sx={{
              bgcolor: ward.statusBg,
              color: ward.statusColor,
              px: 1,
              py: 0.2,
              borderRadius: '10px',
              fontSize: 10.5,
              fontWeight: 700,
              flexShrink: 0,
              whiteSpace: 'nowrap',
            }}
          >
            {ward.status}
          </Box>
        </Stack>

        {/* Gauges Row — solid border separator above */}
        <Box sx={{ borderTop: '1px solid #e2e8f0', mt: 1.5, pt: 1.5, mb: 1.5 }}>
          <Stack direction="row" spacing={1}>
            <GaugeRing value={ward.attendance} label="Attendance" color="#16a34a" />
            <Box sx={{ borderLeft: '1px solid #e2e8f0', pl: 1, mx: 0.5 }} />
            <GaugeRing value={ward.averageScore} label="Avg Score" color="#2563eb" />
          </Stack>
        </Box>

        {/* Financial Info — this ward's own outstanding balance, not what's
            already been paid (that's still available as ward.paid, just
            not what this card is labeled to show). */}
        <Box sx={{ borderTop: '1px solid #e2e8f0', pt: 1.25, mb: 1.5 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
            <Box sx={{ minWidth: 0 }}>
              <Tooltip
                title="Mandatory fees only — an optional fee is never included in this figure, even if one is available below."
                placement="top"
                arrow
              >
                <Typography
                  sx={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    color: '#64748b',
                    letterSpacing: 0.3,
                    cursor: 'help',
                    width: 'fit-content',
                  }}
                >
                  COMPULSORY FEES DUE
                </Typography>
              </Tooltip>
              <Typography
                sx={{
                  fontSize: 16,
                  fontWeight: 800,
                  color: Number(ward.overdueBalance) > 0 ? '#dc2626' : '#16a34a',
                  lineHeight: 1.2,
                  mt: 0.2,
                  whiteSpace: 'nowrap',
                }}
              >
                ₦{Number(ward.balance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </Typography>
              {/* This total already includes the figure below — called
                  out separately so it's clear why pay-now will lock them
                  to clearing the older term first. */}
              {Number(ward.overdueBalance) > 0 && (
                <Tooltip
                  title={`Includes ₦${Number(ward.overdueBalance).toLocaleString('en-US', { minimumFractionDigits: 2 })} unpaid from an earlier term — cleared oldest-first, so any further unpaid term only unlocks once this one is settled.`}
                  placement="top"
                  arrow
                >
                  <Typography
                    sx={{
                      fontSize: 9.5,
                      fontWeight: 700,
                      color: '#dc2626',
                      mt: 0.2,
                      cursor: 'help',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    ⚠️ Overdue: ₦
                    {Number(ward.overdueBalance).toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                    })}
                  </Typography>
                </Tooltip>
              )}
              {/* Never counted above — just a heads-up so Pay Now isn't a
                  surprise when Pay School Fees also offers these. */}
              {Number(ward.optionalFeesCount) > 0 && (
                <Tooltip
                  title={`${ward.optionalFeesCount} optional fee${ward.optionalFeesCount === 1 ? '' : 's'} available for ${ward.name.split(' ').slice(0, 2).join(' ')} this term — not required, shown on Pay School Fees.`}
                  placement="top"
                  arrow
                >
                  <Typography
                    sx={{
                      fontSize: 9.5,
                      fontWeight: 700,
                      color: '#7c3aed',
                      mt: 0.2,
                      cursor: 'help',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    ✦ {ward.optionalFeesCount} optional available: ₦
                    {Number(ward.optionalFeesAmount).toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                    })}
                  </Typography>
                </Tooltip>
              )}
            </Box>

            {/* Only shown once this ward has actually paid something — fully
                or partially — since there'd be no receipt to view otherwise. */}
            {Number(ward.paid) > 0 && (
              <Tooltip title={`View past receipts for ${ward.name}`} placement="top" arrow>
                <IconButton
                  size="small"
                  onClick={(e) => {
                    e.stopPropagation();
                    onViewPayments && onViewPayments(ward);
                  }}
                  sx={{
                    width: 30,
                    height: 30,
                    flexShrink: 0,
                    borderRadius: '7px',
                    border: '1px solid #e2e8f0',
                    color: '#16a34a',
                    '&:hover': { bgcolor: '#f0fdf4', borderColor: '#86efac' },
                  }}
                >
                  <ReceiptOutlinedIcon sx={{ fontSize: 15 }} />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        </Box>

        {walletAccount ? (
          <Box sx={{ mb: 1.5 }}>
            <Stack direction="row" alignItems="stretch" spacing={1.25}>
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{ fontSize: 9.5, fontWeight: 700, color: '#64748b', letterSpacing: 0.3 }}
                >
                  WALLET ACCOUNT
                </Typography>
                <Typography
                  sx={{
                    fontSize: 12,
                    fontWeight: 800,
                    color: '#1e293b',
                    lineHeight: 1.2,
                    mt: 0.15,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {walletAccount}
                  {walletBankName && ` (${walletBankName} Bank)`}
                </Typography>
              </Box>
              {walletBalance != null && (
                <>
                  <Box
                    sx={{
                      alignSelf: 'stretch',
                      borderRight: '1px solid #e2e8f0',
                      my: 0.2,
                      flexShrink: 0,
                    }}
                  />
                  <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 0 }}>
                    <Typography
                      sx={{ fontSize: 20, color: '#64748b', fontWeight: 500, lineHeight: 1.2 }}
                    >
                      ₦
                      {Number(walletBalance).toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                      })}
                    </Typography>
                  </Box>
                </>
              )}
            </Stack>
          </Box>
        ) : (
          <Box
            sx={{
              mb: 1.5,
              bgcolor: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: '9px',
              px: 1.25,
              py: 0.75,
            }}
          >
            <Typography
              sx={{ fontSize: 10.5, fontWeight: 600, color: '#1d4ed8', lineHeight: 1.4, mb: 0.75 }}
            >
              ℹ️ A wallet account has not been generated for{' '}
              {ward.name.split(' ').slice(0, 2).join(' ')} yet.
            </Typography>
            <Button
              size="small"
              variant="contained"
              color="warning"
              onClick={handleCreateWallet}
              disabled={creatingWallet}
              startIcon={
                creatingWallet ? (
                  <CircularProgress size={13} color="inherit" />
                ) : (
                  <AccountBalanceWalletOutlinedIcon sx={{ fontSize: 15 }} />
                )
              }
              sx={{ fontSize: 11, fontWeight: 700, borderRadius: '7px', py: 0.4, px: 1.25 }}
            >
              {creatingWallet ? 'Creating…' : 'Create Wallet'}
            </Button>
          </Box>
        )}
      </Box>

      {/* Action Buttons */}
      <Stack direction="row" spacing={0.75}>
        <Tooltip
          title={
            ward.invoice_number
              ? `View invoice for ${ward.name}`
              : 'No invoice generated yet. You will be able to view the invoice once it is generated for your ward.'
          }
          placement="top"
          arrow
        >
          <Box sx={{ flex: 1 }}>
            <Button
              variant="outlined"
              size="small"
              disabled={!ward.invoice_number}
              startIcon={<DescriptionOutlinedIcon sx={{ fontSize: 14 }} />}
              onClick={() =>
                ward.invoice_number
                  ? navigate(
                      `/class-ledger/pay-invoice?t=${encodeLinkParams({
                        invoiceId: ward.invoice_number,
                        user_id: ward.id,
                      })}`,
                    )
                  : undefined
              }
              sx={{
                width: '100%',
                borderRadius: '7px',
                textTransform: 'none',
                fontSize: 10.5,
                fontWeight: 700,
                color: '#1d4ed8',
                borderColor: '#bfdbfe',
                px: 0.75,
                py: 0.4,
                whiteSpace: 'nowrap',
                transition: 'all 0.2s ease',
                '&:hover': {
                  borderColor: '#2563eb',
                  bgcolor: '#eff6ff',
                  color: '#1d4ed8',
                },
                '&.Mui-disabled': {
                  bgcolor: '#f1f5f9',
                  color: '#94a3b8',
                  borderColor: '#e2e8f0',
                },
              }}
            >
              View Invoice
            </Button>
          </Box>
        </Tooltip>
        <Tooltip
          title={
            Number(ward.balance) > 0
              ? `Pay ${ward.name.split(' ').slice(0, 2).join(' ')}'s fees now`
              : Number(ward.optionalFeesCount) > 0
                ? `No compulsory fees due — ${ward.optionalFeesCount} optional fee${ward.optionalFeesCount === 1 ? '' : 's'} still available`
                : 'Nothing currently owed for this ward'
          }
          placement="top"
          arrow
        >
          <Box sx={{ flex: 1 }}>
            <Button
              variant="contained"
              size="small"
              disableElevation
              fullWidth
              disabled={!(Number(ward.balance) > 0 || Number(ward.optionalFeesCount) > 0)}
              startIcon={<PaymentOutlinedIcon sx={{ fontSize: 14 }} />}
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/pay-school-fees?t=${encodeLinkParams({ ward_id: ward.id })}`);
              }}
              sx={{
                borderRadius: '7px',
                textTransform: 'none',
                fontSize: 10.5,
                fontWeight: 700,
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                px: 0.75,
                py: 0.4,
                whiteSpace: 'nowrap',
                '&:hover': { bgcolor: 'primary.dark' },
              }}
            >
              Pay Now
            </Button>
          </Box>
        </Tooltip>
      </Stack>
    </Card>
  );
};

const MyWards = ({ wards = [], loading = false, selectedWard, onSelectWard }) => {
  const [startIndex, setStartIndex] = useState(0);
  const [paymentHistoryWard, setPaymentHistoryWard] = useState(null);

  const VISIBLE_COUNT = 3;
  const canPrev = startIndex > 0;
  const canNext = startIndex + VISIBLE_COUNT < wards.length;

  const handlePrev = () => {
    if (canPrev) setStartIndex((prev) => prev - 1);
  };

  const handleNext = () => {
    if (canNext) setStartIndex((prev) => prev + 1);
  };

  const visibleWards = wards.slice(startIndex, startIndex + VISIBLE_COUNT);

  if (loading) {
    return (
      <Box
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          bgcolor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '14px',
          p: 1.3,
          boxShadow: '0 4px 20px rgba(15, 23, 42, 0.08)',
        }}
      >
        <Skeleton variant="text" width={90} height={24} sx={{ mb: 1 }} />
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
            gap: 1.5,
          }}
        >
          {[0, 1, 2].map((i) => (
            <Box
              key={i}
              sx={{
                borderRadius: '12px',
                border: '1.5px solid #e2e8f0',
                p: 1,
              }}
            >
              {/* Avatar + name/class */}
              <Stack direction="row" spacing={1.25} alignItems="center">
                <Skeleton variant="circular" width={42} height={42} sx={{ flexShrink: 0 }} />
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Skeleton variant="text" width="70%" height={18} />
                  <Skeleton variant="text" width="45%" height={14} />
                </Box>
              </Stack>

              {/* Status pill */}
              <Stack direction="row" justifyContent="flex-end" sx={{ mt: 1 }}>
                <Skeleton variant="rounded" width={70} height={16} sx={{ borderRadius: '10px' }} />
              </Stack>

              {/* Gauges row */}
              <Box sx={{ borderTop: '1px solid #e2e8f0', mt: 1.5, pt: 1.5, mb: 1.5 }}>
                <Stack direction="row" spacing={1}>
                  {[0, 1].map((g) => (
                    <Stack
                      key={g}
                      direction="row"
                      spacing={0.8}
                      alignItems="center"
                      sx={{ flex: 1 }}
                    >
                      <Skeleton variant="circular" width={32} height={32} sx={{ flexShrink: 0 }} />
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Skeleton variant="text" width="80%" height={12} />
                        <Skeleton variant="text" width="50%" height={16} />
                      </Box>
                    </Stack>
                  ))}
                </Stack>
              </Box>

              {/* Total payable */}
              <Box sx={{ borderTop: '1px solid #e2e8f0', pt: 1.25, mb: 1.5 }}>
                <Skeleton variant="text" width="45%" height={12} />
                <Skeleton variant="text" width="60%" height={20} />
              </Box>

              {/* Wallet row */}
              <Skeleton variant="text" width="35%" height={12} sx={{ mb: 0.5 }} />
              <Skeleton variant="text" width="70%" height={16} sx={{ mb: 1.5 }} />

              {/* Action buttons */}
              <Stack direction="row" spacing={0.75}>
                <Skeleton variant="rounded" width="50%" height={28} sx={{ borderRadius: '7px' }} />
                <Skeleton variant="rounded" width="50%" height={28} sx={{ borderRadius: '7px' }} />
              </Stack>
            </Box>
          ))}
        </Box>
      </Box>
    );
  }

  return (
    <Box height="100%">
      {/* Wrapper panel wrapping the title, session-term filter, prev/next controls and the ward cards */}
      <Box
        sx={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          bgcolor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '14px',
          p: 1.3,
          boxShadow: '0 4px 20px rgba(15, 23, 42, 0.08)',
        }}
      >
        {/* Header with Title, Session-Term Filter, and Prev/Next Navigation Controls */}
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1}>
          <Typography sx={{ fontWeight: 800, fontSize: 16, color: '#1e293b', letterSpacing: -0.3 }}>
            My Wards
          </Typography>

          <Stack
            direction="row"
            spacing={0.75}
            alignItems="center"
            sx={{ flexWrap: 'wrap', justifyContent: 'flex-end', rowGap: 0.75 }}
          >
            <IconButton
              size="small"
              onClick={handlePrev}
              disabled={!canPrev}
              sx={{
                width: 30,
                height: 30,
                borderRadius: '7px',
                bgcolor: '#ffffff',
                border: '1px solid #cbd5e1',
                color: canPrev ? '#1e293b' : '#94a3b8',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                '&:hover': { bgcolor: '#f8fafc' },
                '&.Mui-disabled': { opacity: 0.4 },
              }}
            >
              <ChevronLeftIcon sx={{ fontSize: 18 }} />
            </IconButton>
            <IconButton
              size="small"
              onClick={handleNext}
              disabled={!canNext}
              sx={{
                width: 30,
                height: 30,
                borderRadius: '7px',
                bgcolor: '#ffffff',
                border: '1px solid #cbd5e1',
                color: canNext ? '#1e293b' : '#94a3b8',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                '&:hover': { bgcolor: '#f8fafc' },
                '&.Mui-disabled': { opacity: 0.4 },
              }}
            >
              <ChevronRightIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Stack>
        </Stack>

        {wards.length > 0 ? (
          /* Grid displaying exactly 3 ward cards per view */
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, 1fr)',
                md: 'repeat(3, 1fr)',
              },
              gap: 1.5,
            }}
          >
            {visibleWards.map((ward, index) => (
              <WardCard
                key={`${ward.id}-${ward.className || ward.class || ward.session_term_id || index}`}
                ward={ward}
                isSelected={selectedWard?.id === ward.id && selectedWard?.class === ward.class}
                onSelect={onSelectWard}
                onViewPayments={setPaymentHistoryWard}
              />
            ))}
          </Box>
        ) : (
          /* Empty state — never show mock data */
          <Box
            sx={{
              border: '1.5px dashed #D1D5DB',
              borderRadius: '10px',
              py: 5,
              textAlign: 'center',
              bgcolor: '#F9FAFB',
            }}
          >
            <Typography sx={{ fontSize: '0.85rem', color: '#6B7280', fontWeight: 600 }}>
              No wards here yet
            </Typography>
            <Typography sx={{ fontSize: '0.72rem', color: '#9CA3AF', mt: 0.25 }}>
              Wards linked to your account will appear here.
            </Typography>
          </Box>
        )}
      </Box>

      <WardPaymentHistoryModal
        open={Boolean(paymentHistoryWard)}
        onClose={() => setPaymentHistoryWard(null)}
        ward={paymentHistoryWard}
      />
    </Box>
  );
};

export default MyWards;
