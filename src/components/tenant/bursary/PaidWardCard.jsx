import React, { useState } from 'react';
import { Box, Card, Typography, Stack, Avatar, Button, Chip, CircularProgress, Grid } from '@mui/material';
import {
  IconWallet,
  IconCircleCheck,
  IconCircleCheckFilled,
  IconFileText,
  IconFileDownload,
  IconEye,
  IconCalendarEvent,
  IconFileInvoice,
  IconCreditCard,
  IconConfetti,
} from '@tabler/icons-react';
import StatCard from '@/components/shared/StatCard';
import { downloadReceiptPdf } from '@/api/tenant/bursary/transactionApi';
import { useNotification } from '@/hooks/useNotification';
import { encodeLinkParams } from '@/utils/scoreLinks';
import dayjs from 'dayjs';

const naira = (n) => `₦${(Number(n) || 0).toLocaleString()}`;

const initialsOf = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'W';

// session_label comes from the backend as "2026/2027 - Second Term (#68)"
// (describeSessionTerm()) — split back into its two display parts here
// rather than adding a new API field just for this.
const parseSessionLabel = (label = '') => {
  const clean = label.replace(/\s*\(#\d+\)\s*$/, '');
  const [session, term] = clean.split(' - ');
  return { session: session || clean, term: term || '' };
};

// Same channel labels PaymentHistory.jsx uses for these same enum values.
const CHANNEL_LABEL = { CASH: 'Post Cash', ONLINE: 'Online', BANK_TELLER: 'Bank Teller' };

const IconBadge = ({ icon: Icon, bg, color, size = 36 }) => (
  <Box
    sx={{
      width: size,
      height: size,
      borderRadius: '12px',
      bgcolor: bg,
      color,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    <Icon size={Math.round(size * 0.5)} stroke={1.75} />
  </Box>
);

const DetailLine = ({ icon: Icon, label, value, isLast }) => (
  <Stack
    direction="row"
    alignItems="center"
    justifyContent="space-between"
    sx={{ py: 1.25, borderBottom: isLast ? 'none' : '1px solid', borderColor: 'divider' }}
  >
    <Stack direction="row" alignItems="center" spacing={1}>
      <Icon size={16} color="#94a3b8" />
      <Typography sx={{ fontSize: '0.84rem', fontWeight: 600, color: 'text.secondary' }}>{label}</Typography>
    </Stack>
    <Typography sx={{ fontSize: '0.84rem', fontWeight: 700, color: 'text.primary', textAlign: 'right' }}>
      {value}
    </Typography>
  </Stack>
);

/**
 * Rendered for any ward with no outstanding balance this term — a shared
 * "All Fees Paid" view used both on the Pay School Fees page (in place of
 * that ward's Scheduled Fees card) and on the Parent Dashboard (for every
 * ward that doesn't owe), so both places show the exact same thing instead
 * of two different "you're all paid up" treatments.
 *
 * `ward` matches the shape getParentPayments() already returns for a
 * fully-paid ward: id, name, avatar, class_name, session_label,
 * session_term_id, total_fees, amount_paid, last_payment.
 */
const PaidWardCard = ({ ward }) => {
  const notify = useNotification();
  const { session, term } = parseSessionLabel(ward.session_label);
  const lastPayment = ward.last_payment;
  const [downloading, setDownloading] = useState(false);

  const openReceipt = () => {
    const token = encodeLinkParams({ user_id: ward.id, session_term_id: ward.session_term_id });
    window.open(`/bursary/transactions/print_receipt?t=${token}`, '_blank', 'noopener,noreferrer');
  };

  // Real backend-generated PDF (BursaryReceiptPdfService, via a proper
  // `attachment` download) — not a frontend trick like opening the print
  // page and calling window.print().
  const handleDownload = async () => {
    setDownloading(true);
    try {
      const blob = await downloadReceiptPdf({ user_id: ward.id, session_term_id: ward.session_term_id });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `receipt-${ward.name || ward.id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download receipt:', err);
      notify.error('Failed to download receipt');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Box>
      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        <Grid size={12}>
          <Card
            elevation={0}
            sx={{
              p: '14px',
              borderRadius: '14px',
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: '#94a3b8',
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
            }}
          >
            <Avatar sx={{ width: 40, height: 40, bgcolor: '#DBEAFE', color: '#1E40AF', fontWeight: 700, flexShrink: 0 }}>
              {initialsOf(ward.name)}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography fontWeight={700} sx={{ fontSize: '0.88rem', color: 'text.primary' }} noWrap>
                {ward.name}
              </Typography>
              <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', lineHeight: 1.4 }}>
                {[ward.class_name, session && `Session: ${session}`, term && `Term: ${term}`]
                  .filter(Boolean)
                  .join(' | ')}
              </Typography>
            </Box>
          </Card>
        </Grid>
      </Grid>

      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: '16px',
          mb: 2,
          p: { xs: 3, md: 4 },
          background: 'linear-gradient(135deg, #DCFCE7 0%, #F0FDF4 100%)',
          border: '1px solid #BBF7D0',
        }}
      >
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          alignItems="center"
          spacing={{ xs: 2, md: 3 }}
          textAlign={{ xs: 'center', md: 'left' }}
        >
          <Box sx={{ position: 'relative', flexShrink: 0 }}>
            <IconConfetti
              size={18}
              color="#16A34A"
              style={{ position: 'absolute', top: -14, left: -18, opacity: 0.6 }}
            />
            <IconConfetti
              size={14}
              color="#F59E0B"
              style={{ position: 'absolute', bottom: -10, right: -16, opacity: 0.6, transform: 'rotate(45deg)' }}
            />
            <Box
              sx={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                bgcolor: '#16A34A',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 6px 16px rgba(22,163,74,0.35)',
              }}
            >
              <IconCircleCheckFilled size={44} />
            </Box>
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: { xs: '1.4rem', md: '1.75rem' }, fontWeight: 800, color: '#14532D' }}>
              All Fees Paid
            </Typography>
            <Typography sx={{ fontSize: '0.9rem', color: '#166534', mt: 0.5 }}>
              There is no outstanding payment for {session || 'this session'}
              {term ? ` (${term})` : ''}.
            </Typography>
          </Box>
          <Box sx={{ display: { xs: 'none', md: 'flex' }, flexShrink: 0 }}>
            <IconFileText size={72} color="#86EFAC" stroke={1.25} />
          </Box>
        </Stack>
      </Box>

      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        <Grid size={{ xs: 4, sm: 4 }}>
          <StatCard
            align="left"
            icon={IconWallet}
            iconBg="#F3E8FF"
            iconColor="#9333EA"
            label="Total Fees"
            count={naira(ward.total_fees)}
            reserveProgressRow={false}
            countFontSize={{ xs: 17, sm: 22, md: 30 }}
            iconSize={{ xs: 30, md: 40 }}
            sx={{ height: '100%' }}
          />
        </Grid>
        <Grid size={{ xs: 4, sm: 4 }}>
          <StatCard
            align="left"
            icon={IconCreditCard}
            iconBg="#DCFCE7"
            iconColor="#16A34A"
            label="Amount Paid"
            count={naira(ward.amount_paid)}
            reserveProgressRow={false}
            countFontSize={{ xs: 17, sm: 22, md: 30 }}
            iconSize={{ xs: 30, md: 40 }}
            sx={{ height: '100%' }}
          />
        </Grid>
        <Grid size={{ xs: 4, sm: 4 }}>
          <StatCard
            align="left"
            icon={IconCircleCheck}
            iconBg="#DBEAFE"
            iconColor="#2563EB"
            label="Outstanding Balance"
            count={naira(0)}
            reserveProgressRow={false}
            countFontSize={{ xs: 17, sm: 22, md: 30 }}
            iconSize={{ xs: 30, md: 40 }}
            sx={{ height: '100%' }}
          />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Card
            elevation={0}
            sx={{
              borderRadius: '14px',
              border: '1px solid',
              borderColor: '#94a3b8',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              p: 2,
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1.25} sx={{ mb: 1 }}>
              <IconBadge icon={IconFileInvoice} bg="#F3E8FF" color="#9333EA" size={36} />
              <Typography fontWeight={700} sx={{ fontSize: '1rem', color: 'text.primary' }}>
                Payment Details
              </Typography>
            </Stack>
            <Box>
              <DetailLine
                icon={IconCircleCheck}
                label="Payment Status"
                value={
                  <Chip
                    size="small"
                    icon={<IconCircleCheck size={14} />}
                    label="Paid"
                    sx={{ bgcolor: '#DCFCE7', color: '#166534', fontWeight: 700 }}
                  />
                }
              />
              <DetailLine icon={IconWallet} label="Amount Paid" value={naira(ward.amount_paid)} />
              <DetailLine
                icon={IconCalendarEvent}
                label="Payment Date"
                value={lastPayment?.trans_date ? dayjs(lastPayment.trans_date).format('DD MMM YYYY, hh:mm A') : '—'}
              />
              <DetailLine icon={IconFileInvoice} label="Payment Reference" value={lastPayment?.order_id || '—'} />
              <DetailLine
                icon={IconCreditCard}
                label="Payment Channel"
                value={lastPayment?.payment_type ? CHANNEL_LABEL[lastPayment.payment_type] || lastPayment.payment_type : '—'}
                isLast
              />
            </Box>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Stack direction={{ xs: 'row', md: 'column' }} spacing={1.5} sx={{ height: '100%' }}>
            <Button
              fullWidth
              variant="contained"
              size="large"
              disabled={downloading}
              startIcon={downloading ? <CircularProgress size={16} color="inherit" /> : <IconFileDownload size={18} />}
              onClick={handleDownload}
              sx={{
                py: 1.2,
                fontWeight: 700,
                textTransform: 'none',
                bgcolor: '#4C1D95',
                // Mockup has "View Receipt" on the left on mobile (a row)
                // but "Download Receipt" on top on desktop (a column) —
                // same two buttons, DOM order unchanged, just flip which
                // one reads first per breakpoint.
                order: { xs: 2, md: 1 },
                '&:hover': { bgcolor: '#3b1572' },
              }}
            >
              {downloading ? 'Downloading…' : 'Download Receipt'}
            </Button>
            <Button
              fullWidth
              variant="outlined"
              size="large"
              startIcon={<IconEye size={18} />}
              onClick={openReceipt}
              sx={{
                py: 1.2,
                fontWeight: 700,
                textTransform: 'none',
                color: '#4C1D95',
                borderColor: '#4C1D95',
                order: { xs: 1, md: 2 },
                '&:hover': { borderColor: '#3b1572', bgcolor: 'rgba(76,29,149,0.04)' },
              }}
            >
              View Receipt
            </Button>
          </Stack>
        </Grid>
      </Grid>

      {/* A ward with nothing owing this term can still have a real wallet
          balance sitting there (e.g. a refund, or money sent ahead of the
          next term's fees) — show it here too, not just on the owing-ward
          view, so it isn't only discoverable once they open the pay-now
          gateway modal directly. */}
      <Grid container spacing={1.5}>
        <Grid size={12}>
          <Card
            elevation={0}
            sx={{
              p: '12px 14px',
              borderRadius: '14px',
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: '#94a3b8',
              display: 'flex',
              flexDirection: 'column',
              gap: 0.3,
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.3 }}>
              <IconBadge icon={IconWallet} bg="#FEF3C7" color="#D97706" size={26} />
              <Typography fontWeight={700} sx={{ fontSize: '0.75rem', color: 'text.primary' }}>
                {ward.name}'s Wallet
              </Typography>
            </Stack>
            {ward.wallet?.account_number ? (
              <>
                <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary' }} noWrap>
                  {ward.wallet.account_name || '—'}
                  {ward.wallet.bank_name ? ` · ${ward.wallet.bank_name}` : ''}
                </Typography>
                <Stack direction="row" alignItems="baseline" justifyContent="space-between" spacing={1}>
                  <Typography fontWeight={700} sx={{ fontSize: '0.8rem', color: 'text.primary' }} noWrap>
                    {ward.wallet.account_number}
                  </Typography>
                  <Typography fontWeight={800} sx={{ fontSize: '0.95rem', color: '#B45309', whiteSpace: 'nowrap' }}>
                    {naira(ward.wallet.balance)}
                  </Typography>
                </Stack>
              </>
            ) : (
              <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>
                No wallet yet — one is created automatically on the first payment.
              </Typography>
            )}
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default PaidWardCard;
