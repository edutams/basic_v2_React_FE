import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Card,
  Typography,
  Stack,
  Avatar,
  Checkbox,
  Button,
  Paper,
  Skeleton,
  Alert,
  Chip,
  CircularProgress,
  Grid,
  Collapse,
  IconButton,
  useMediaQuery,
} from '@mui/material';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import {
  IconWallet,
  IconCircleCheck,
  IconCircleCheckFilled,
  IconStack2,
  IconBolt,
  IconInfoCircle,
  IconChecklist,
  IconRefresh,
  IconChevronDown,
  IconChevronUp,
  IconArrowRight,
  IconSchool,
  IconBulb,
  IconRun,
  IconBus,
  IconUsers,
  IconHeartHandshake,
  IconCoin,
  IconFileText,
  IconReceipt,
  IconFileDownload,
  IconEye,
  IconCalendarEvent,
  IconFileInvoice,
  IconCreditCard,
  IconConfetti,
} from '@tabler/icons-react';
import PageContainer from '@/components/container/PageContainer';
import StatCard from '@/components/shared/StatCard';
import { fetchParentPayments } from '@/api/tenant/bursary/classLedger';
import { createPendingPayment } from '@/api/tenant/bursary/bursaryPayment';
import { downloadReceiptPdf } from '@/api/tenant/bursary/transactionApi';
import { getParentPaymentWallets } from '@/api/tenant/admission/admissionApi';
import { makePayment } from '@/utils/paymentGateway';
import { useNotification } from '@/hooks/useNotification';
import SelectWalletModal from '@/components/tenant/bursary/SelectWalletModal';
import { decodeLinkParams, encodeLinkParams } from '@/utils/scoreLinks';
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

// Colour + icon per fee type, matched by keyword — purely cosmetic, falls
// back to a neutral receipt icon for any fee name that doesn't match. Same
// icon set/colours as the rest of the Bursary module (@tabler/icons-react).
const FEE_STYLES = [
  { test: /school fee/i, icon: IconSchool, bg: '#F3E8FF', color: '#9333EA' },
  { test: /utilit|peep/i, icon: IconBulb, bg: '#FEF3C7', color: '#D97706' },
  { test: /sport/i, icon: IconRun, bg: '#DCFCE7', color: '#16A34A' },
  { test: /transport/i, icon: IconBus, bg: '#DBEAFE', color: '#2563EB' },
  { test: /\bsrc\b/i, icon: IconUsers, bg: '#F3E8FF', color: '#9333EA' },
  { test: /\bpta\b/i, icon: IconHeartHandshake, bg: '#FEE2E2', color: '#DC2626' },
  { test: /foundation/i, icon: IconCoin, bg: '#FFEDD5', color: '#EA580C' },
  { test: /lesson/i, icon: IconFileText, bg: '#F3E8FF', color: '#9333EA' },
];
const feeStyleFor = (name = '') =>
  FEE_STYLES.find((s) => s.test.test(name)) || { icon: IconReceipt, bg: '#F1F5F9', color: '#64748B' };

// Same channel labels PaymentHistory.jsx uses for these same enum values.
const CHANNEL_LABEL = { CASH: 'Post Cash', ONLINE: 'Online', BANK_TELLER: 'Bank Teller' };

// Small coloured icon-in-square badge — same shape the shared StatCard uses
// internally (40px, 12px radius), reused here for the section headers and
// per-fee icons that aren't a StatCard themselves.
const IconBadge = ({ icon: Icon, bg, color, size = 40 }) => (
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

// Shared by the desktop "Quick Select" card and the mobile inline row inside
// the Scheduled Fees card — same three actions, same handlers either way.
const QuickSelectButtons = ({ onSelectAll, onClearAll, onTermFeesOnly }) => (
  <Stack direction="row" spacing={1} sx={{ width: '100%' }}>
    <Button
      size="small"
      startIcon={<IconChecklist size={16} />}
      onClick={onSelectAll}
      sx={{
        flex: 1,
        textTransform: 'none',
        fontWeight: 700,
        fontSize: '0.74rem',
        bgcolor: '#DCFCE7',
        color: '#166534',
        border: '1px solid transparent',
        transition: 'background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease',
        '&:hover': {
          bgcolor: '#86EFAC',
          borderColor: '#16A34A',
          boxShadow: '0 2px 6px rgba(22,163,74,0.25)',
        },
      }}
    >
      Select All
    </Button>
    <Button
      size="small"
      startIcon={<IconRefresh size={16} />}
      onClick={onClearAll}
      sx={{
        flex: 1,
        textTransform: 'none',
        fontWeight: 700,
        fontSize: '0.74rem',
        bgcolor: '#F3F4F6',
        color: '#4B5563',
        border: '1px solid transparent',
        transition: 'background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease',
        '&:hover': {
          bgcolor: '#D1D5DB',
          borderColor: '#9CA3AF',
          boxShadow: '0 2px 6px rgba(75,85,99,0.2)',
        },
      }}
    >
      Clear All
    </Button>
    <Button
      size="small"
      startIcon={<IconStack2 size={16} />}
      onClick={onTermFeesOnly}
      sx={{
        flex: 1,
        textTransform: 'none',
        fontWeight: 700,
        fontSize: '0.74rem',
        bgcolor: '#F3E8FF',
        color: '#9333EA',
        border: '1px solid transparent',
        transition: 'background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease',
        '&:hover': {
          bgcolor: '#D8B4FE',
          borderColor: '#9333EA',
          boxShadow: '0 2px 6px rgba(147,51,234,0.25)',
        },
      }}
    >
      Term Fees Only
    </Button>
  </Stack>
);

// Same "Payment Information" callout content, rendered once for desktop
// (beside the fees) and once for mobile (below them).
const PaymentInfoBox = ({ session, term }) => (
  <Box sx={{ bgcolor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '14px', p: 2 }}>
    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
      <IconInfoCircle size={20} color="#2563EB" />
      <Typography fontWeight={700} sx={{ fontSize: '0.9rem', color: '#1E3A8A' }}>
        Payment Information
      </Typography>
    </Stack>
    <Stack spacing={0.75}>
      {[
        `These are your scheduled fees for ${session || 'this session'}${term ? ` (${term})` : ''}.`,
        'You can pay all or select specific items.',
        'Your payment will be updated instantly after a successful transaction.',
      ].map((line) => (
        <Stack key={line} direction="row" spacing={1} alignItems="flex-start">
          <IconCircleCheck size={16} color="#16A34A" style={{ marginTop: 2, flexShrink: 0 }} />
          <Typography sx={{ fontSize: '0.78rem', color: '#1E40AF', lineHeight: 1.5 }}>{line}</Typography>
        </Stack>
      ))}
    </Stack>
  </Box>
);

// The "Total Selected / Pay Now" row — rendered as its own card beside each
// ward's Scheduled Fees card on desktop, and as one fixed bar at the bottom
// of the screen on mobile.
const PayNowContent = ({ totalSelected, selectedCount, paying, disabled, onClick }) => (
  <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="body2" fontWeight={600} color="text.secondary" noWrap>
        Total Selected
      </Typography>
      <Typography sx={{ fontSize: '1.3rem', fontWeight: 800, color: 'text.primary' }} noWrap>
        {naira(totalSelected)}
      </Typography>
    </Box>
    <Button
      variant="contained"
      size="large"
      disabled={disabled || paying}
      startIcon={paying ? <CircularProgress size={18} color="inherit" /> : null}
      endIcon={!paying ? <IconArrowRight size={18} /> : null}
      onClick={onClick}
      sx={{
        px: 3,
        py: 1.1,
        fontWeight: 700,
        textTransform: 'none',
        flexShrink: 0,
        bgcolor: '#16A34A',
        '&:hover': { bgcolor: '#15803D' },
      }}
    >
      {paying ? 'Initiating…' : `Pay Now${selectedCount ? ` (${selectedCount})` : ''}`}
    </Button>
  </Stack>
);

const DetailLine = ({ icon: Icon, label, value, isLast }) => (
  <Stack
    direction="row"
    alignItems="center"
    justifyContent="space-between"
    sx={{
      py: 1.25,
      borderBottom: isLast ? 'none' : '1px solid',
      borderColor: 'divider',
    }}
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

// Rendered per ward instead of the Scheduled Fees card, when that ward has
// no outstanding balance this term (fully_paid from getParentPayments) —
// same student-info header, but a success banner + fee summary + the last
// payment's receipt details instead of a checkbox list to pay.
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
            <Avatar sx={{ width: 40, height: 40, bgcolor: '#DBEAFE', color: '#1E40AF', fontWeight: 700 }}>
              {initialsOf(ward.name)}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography fontWeight={700} sx={{ fontSize: '0.88rem', color: 'text.primary' }} noWrap>
                {ward.name}
              </Typography>
              <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary' }} noWrap>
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
              <DetailLine
                icon={IconFileInvoice}
                label="Payment Reference"
                value={lastPayment?.order_id || '—'}
              />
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
    </Box>
  );
};

/**
 * Pay School Fees — lists every payment attached to the parent's wards
 * (from /bursary/payment_schedule/parent-payments), lets the parent select
 * which to pay, then runs the same gateway flow as the invoice page.
 */
const PaySchoolFees = () => {
  const navigate = useNavigate();
  const notify = useNotification();
  const [searchParams] = useSearchParams();
  const isMdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));
  // Set when this page is reached via a specific ward's own "Fund Wallet"
  // button (my-wards.jsx) — narrows everything below to just that ward's
  // own payments instead of every ward this guardian has.
  const wardIdFilter = decodeLinkParams(searchParams.get('t')).ward_id;

  const [wards, setWards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState({}); // invoice_id -> true
  const [collapsedWards, setCollapsedWards] = useState({}); // ward.id -> true (mobile only)
  // Which ward(s) "Pay Now" was most recently clicked for — a ward's own
  // card pays just that ward; the mobile summary bar pays every selected
  // ward at once. Scopes the wallet modal and the confirm step to match.
  const [activeWardIds, setActiveWardIds] = useState([]);

  // Wallet picker — opened by "Pay Now", scoped to just the wards that
  // actually have a selected payment right now (not every ward this
  // guardian has).
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [wallets, setWallets] = useState([]);
  const [walletsLoading, setWalletsLoading] = useState(false);
  const [selectedWalletId, setSelectedWalletId] = useState(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // getParentPayments() only returns invoices with an outstanding
      // balance — already-settled ones are excluded server-side, so a
      // refetch after paying naturally drops that item with no client-side
      // filtering needed here.
      const res = await fetchParentPayments();
      if (res?.status) setWards(res.data || []);
      else setError(res?.message || 'Failed to load payments');
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  // getParentPayments() now includes a ward even once nothing is left to
  // pay this term — tagged fully_paid, with payments: [] — rather than
  // just disappearing from the response.
  const visibleWards = wardIdFilter ? wards.filter((w) => w.id === wardIdFilter) : wards;
  const owingWards = visibleWards.filter((w) => (w.payments || []).length > 0);
  const paidWards = visibleWards.filter((w) => w.fully_paid);
  // Tag each payment with its ward id so a flattened list (used for the
  // mobile "pay everything" bar and the wallet-modal amount) can still tell
  // which ward it belongs to.
  const allPayments = owingWards.flatMap((w) => (w.payments || []).map((p) => ({ ...p, _wardId: w.id })));
  const selectedCount = allPayments.filter((p) => selected[p.invoice_id]).length;
  const totalSelected = allPayments
    .filter((p) => selected[p.invoice_id])
    .reduce((sum, p) => sum + (Number(p.payable) || 0), 0);
  // What "Pay Now" is actually about to submit right now — every selected
  // payment when the mobile bar triggered it, or just one ward's when that
  // ward's own card did.
  const activeSelectedTotal = allPayments
    .filter((p) => activeWardIds.includes(p._wardId) && selected[p.invoice_id])
    .reduce((sum, p) => sum + (Number(p.payable) || 0), 0);

  const toggle = (invoiceId) => {
    setSelected((prev) => ({ ...prev, [invoiceId]: !prev[invoiceId] }));
  };

  // "Quick Select" actions — scoped to just the one ward whose Scheduled
  // Fees card they sit beside (or are nested inside, on mobile), not every
  // visible ward.
  const setWardPayments = (wardId, predicate) => {
    const ward = visibleWards.find((w) => w.id === wardId);
    if (!ward) return;
    setSelected((prev) => {
      const next = { ...prev };
      (ward.payments || []).forEach((p) => {
        next[p.invoice_id] = predicate(p);
      });
      return next;
    });
  };
  // Each action also tells the parent plainly what it just did — these
  // buttons act immediately with no confirmation step, so without this a
  // parent has to infer what changed from checkbox states alone.
  const selectAllForWard = (wardId, wardName) => {
    setWardPayments(wardId, () => true);
    notify.info(`All scheduled fees for ${wardName} are now selected.`);
  };
  const clearAllForWard = (wardId, wardName) => {
    setWardPayments(wardId, () => false);
    notify.info(`Selection cleared for ${wardName}.`);
  };
  const selectTermFeesOnlyForWard = (wardId, wardName) => {
    setWardPayments(wardId, (p) => (p.pay_option || 'COMPULSORY') === 'COMPULSORY');
    notify.info(`Only ${wardName}'s recurring term fees are selected — one-off items were left unchecked.`);
  };

  const toggleWardCollapse = (wardId) => {
    setCollapsedWards((prev) => ({ ...prev, [wardId]: !prev[wardId] }));
  };

  // Build the same schedule payload the invoice page uses — extracted so
  // both "Pay Now" (to know which wards to fetch wallets for) and the
  // actual confirm step can share it. wardIds scopes it to just the ward(s)
  // this particular "Pay Now" press is for.
  const buildSchedulePayload = (wardIds) => {
    const payload = [];
    visibleWards
      .filter((ward) => wardIds.includes(ward.id))
      .forEach((ward) => {
        const fname = ward.name?.split(' ')[0] || '';
        const lname = ward.name?.split(' ').slice(1).join(' ') || '';
        (ward.payments || []).forEach((p) => {
          if (!selected[p.invoice_id]) return;
          payload.push({
            bursary_schedule_id: p.bursary_schedule_id,
            user_id: ward.id,
            session_term_id: p.session_term_id,
            amount: p.schedule_amount || p.payable,
            instValue: p.payable,
            paymentname: { name: p.payment_name, rev_code: p.rev_code },
            fee_bearer: p.fee_bearer || 'client',
            checked: true,
            fname,
            lname,
            payment_type: 'ONLINE',
          });
        });
      });
    return payload;
  };

  const openWalletModalForWards = async (wardIds) => {
    setActiveWardIds(wardIds);
    setSelectedWalletId(null);
    setWalletModalOpen(true);
    setWalletsLoading(true);
    try {
      const res = await getParentPaymentWallets(wardIds);
      const wardWallets = res?.status ? res.data || [] : [];
      setWallets(wardWallets);
      // Reached via one specific ward's own "Fund Wallet" button — default
      // to that ward's own wallet rather than making the parent pick
      // between it and their own (still free to change it in the modal).
      if (wardIdFilter) {
        const wardWallet = wardWallets.find((w) => w.id === wardIdFilter);
        if (wardWallet) setSelectedWalletId(wardWallet.id);
      }
    } catch (err) {
      console.error('Failed to load payment wallets:', err);
      setWallets([]);
    } finally {
      setWalletsLoading(false);
    }
  };

  // Desktop: each ward's own "Pay Now" card — pays just that ward.
  const handlePayWard = async (wardId) => {
    const ward = visibleWards.find((w) => w.id === wardId);
    const wardSelectedTotal = (ward?.payments || [])
      .filter((p) => selected[p.invoice_id])
      .reduce((s, p) => s + (Number(p.payable) || 0), 0);
    if (wardSelectedTotal <= 0) {
      notify.error('Please select at least one payment');
      return;
    }
    await openWalletModalForWards([wardId]);
  };

  // Mobile: the one summary bar at the bottom — pays everything selected
  // across every ward that actually has something owing.
  const handlePayAll = async () => {
    if (totalSelected <= 0) {
      notify.error('Please select at least one payment');
      return;
    }
    await openWalletModalForWards(owingWards.map((w) => w.id));
  };

  const handleConfirmPayment = async () => {
    // A selection is only required when there's actually a wallet to pick
    // — if wallets is empty, proceed anyway: SkoolPay's own widget creates
    // one as part of the checkout flow itself.
    if (wallets.length > 0 && !selectedWalletId) return;

    setPaying(true);
    setError('');
    try {
      const payload = buildSchedulePayload(activeWardIds);
      const res = await createPendingPayment({ schedules: payload, payer_user_id: selectedWalletId });
      if (res?.success) {
        const paymentData = res.data || [];
        if (paymentData.length === 0) {
          setError('Payment initiated but no gateway data returned. Please try again.');
          notify.error('Payment initiation failed');
          return;
        }
        const hash = res.xpress;
        const gatewayCode = res.gateway_code;
        const pubKey = res.pub_key;

        const data = paymentData.map((item) => ({
          ...item,
          gateway_code: gatewayCode,
          pub_key: pubKey,
          hash,
        }));

        setWalletModalOpen(false);
        makePayment(data, hash);
      } else {
        setError(res?.message || 'Payment initiation failed');
        notify.error(res?.message || 'Payment initiation failed');
      }
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || 'Payment initiation failed');
      notify.error(err?.response?.data?.message || 'Payment initiation failed');
    } finally {
      setPaying(false);
    }
  };

  // Refresh after a successful gateway callback.
  useEffect(() => {
    const handler = () => {
      notify.success('Payment successful and confirmed!');
      loadPayments();
      setSelected({});
    };
    window.addEventListener('paymentCompleted', handler);
    return () => window.removeEventListener('paymentCompleted', handler);
  }, [loadPayments, notify]);

  return (
    <PageContainer title="Pay School Fees" description="Pay for one or more wards">
      <Button
        variant="text"
        color="primary"
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate('/dashboard')}
        sx={{ mb: 2, textTransform: 'none', fontWeight: 600 }}
      >
        Back to Dashboard
      </Button>

      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 3 }}>
        <IconBadge icon={IconWallet} bg="#DCFCE7" color="#16A34A" size={48} />
        <Box>
          <Typography sx={{ fontSize: { xs: '1.25rem', md: '1.5rem' }, fontWeight: 800, color: 'text.primary' }}>
            Pay School Fees
          </Typography>
          <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary' }}>
            Select the fees you want to pay and proceed to payment.
          </Typography>
        </Box>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Stack spacing={2}>
          <Skeleton variant="rounded" height={90} />
          <Skeleton variant="rounded" height={280} />
        </Stack>
      ) : owingWards.length === 0 && paidWards.length === 0 ? (
        <Paper
          elevation={0}
          sx={{ p: 5, textAlign: 'center', borderRadius: 3, border: '1px dashed #D1D5DB' }}
        >
          <IconReceipt size={42} color="#9CA3AF" style={{ marginBottom: 8 }} />
          <Typography fontWeight={700} sx={{ color: '#374151' }}>
            No outstanding payments
          </Typography>
          <Typography variant="body2" sx={{ color: '#9CA3AF', mt: 0.5 }}>
            {wardIdFilter ? 'All fees for this ward are settled.' : 'All fees for your wards are settled.'}
          </Typography>
        </Paper>
      ) : (
        <Box>
          <Stack spacing={4}>
            {owingWards.map((ward) => {
              const payments = ward.payments || [];
              const wardSelectedCount = payments.filter((p) => selected[p.invoice_id]).length;
              const wardTotalPayable = payments.reduce((s, p) => s + (Number(p.payable) || 0), 0);
              const wardSelected = payments
                .filter((p) => selected[p.invoice_id])
                .reduce((s, p) => s + (Number(p.payable) || 0), 0);
              const wardBalanceAfter = Math.max(wardTotalPayable - wardSelected, 0);
              const { session, term } = parseSessionLabel(payments[0]?.session_label);
              const isCollapsed = !!collapsedWards[ward.id];

              return (
                <Box key={ward.id}>
                  {/* Student info + stat row — full width, not squeezed into the left column */}
                  <Grid container spacing={1.5} sx={{ mb: 2 }} alignItems="stretch">
                    <Grid size={{ xs: 12, md: 3 }}>
                      <Card
                        elevation={0}
                        sx={{
                          height: '100%',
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
                        <Avatar sx={{ width: 40, height: 40, bgcolor: '#DBEAFE', color: '#1E40AF', fontWeight: 700 }}>
                          {initialsOf(ward.name)}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography fontWeight={700} sx={{ fontSize: '0.88rem', color: 'text.primary' }} noWrap>
                            {ward.name}
                          </Typography>
                          <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary' }} noWrap>
                            {[payments[0]?.class_name, session && `Session: ${session}`, term && `Term: ${term}`]
                              .filter(Boolean)
                              .join(' | ')}
                          </Typography>
                        </Box>
                      </Card>
                    </Grid>
                    <Grid size={{ xs: 4, md: 3 }}>
                      <StatCard
                        align="left"
                        icon={IconWallet}
                        iconBg="#DCFCE7"
                        iconColor="#16A34A"
                        label="Total Payable"
                        count={naira(wardTotalPayable)}
                        reserveProgressRow={false}
                        sx={{ height: '100%' }}
                      />
                    </Grid>
                    <Grid size={{ xs: 4, md: 3 }}>
                      <StatCard
                        align="left"
                        icon={IconCircleCheck}
                        iconBg="#F3E8FF"
                        iconColor="#9333EA"
                        label="Selected Amount"
                        count={naira(wardSelected)}
                        reserveProgressRow={false}
                        sx={{ height: '100%' }}
                      />
                    </Grid>
                    <Grid size={{ xs: 4, md: 3 }}>
                      <StatCard
                        align="left"
                        icon={IconWallet}
                        iconBg="#DBEAFE"
                        iconColor="#2563EB"
                        label="Balance After Payment"
                        count={naira(wardBalanceAfter)}
                        reserveProgressRow={false}
                        sx={{ height: '100%' }}
                      />
                    </Grid>
                  </Grid>

                  {/* Scheduled Fees (left) and Quick Select / Payment Information / Pay Now (right), side by side */}
                  <Grid container spacing={3}>
                    <Grid size={{ xs: 12, md: 7 }}>
                      <Card
                        elevation={0}
                        sx={{
                          borderRadius: '14px',
                          border: '1px solid',
                          borderColor: '#94a3b8',
                          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                          overflow: 'hidden',
                        }}
                      >
                        <Box sx={{ p: '14px 16px' }}>
                          <Stack direction="row" alignItems="center" spacing={1.25}>
                            <IconBadge icon={IconStack2} bg="#F3E8FF" color="#9333EA" size={36} />
                            <Typography fontWeight={700} sx={{ fontSize: '1rem', color: 'text.primary', flex: 1 }}>
                              Scheduled Fees
                            </Typography>
                            <Chip
                              label={`${payments.length} Item${payments.length === 1 ? '' : 's'}`}
                              size="small"
                              sx={{ bgcolor: '#F3E8FF', color: '#9333EA', fontWeight: 700, fontSize: '0.68rem' }}
                            />
                            <IconButton
                              size="small"
                              onClick={() => toggleWardCollapse(ward.id)}
                              sx={{ display: { md: 'none' } }}
                            >
                              {isCollapsed ? <IconChevronDown size={18} /> : <IconChevronUp size={18} />}
                            </IconButton>
                          </Stack>

                          {/* Quick Select, inline — mobile only; desktop shows it in its own card alongside */}
                          <Box sx={{ display: { xs: 'block', md: 'none' }, mt: 1.5 }}>
                            <QuickSelectButtons
                              onSelectAll={() => selectAllForWard(ward.id, ward.name)}
                              onClearAll={() => clearAllForWard(ward.id, ward.name)}
                              onTermFeesOnly={() => selectTermFeesOnlyForWard(ward.id, ward.name)}
                            />
                          </Box>
                        </Box>

                        <Collapse in={isMdUp || !isCollapsed}>
                          {/* Column headers — desktop only */}
                          <Stack
                            direction="row"
                            sx={{
                              display: { xs: 'none', md: 'flex' },
                              px: 2,
                              py: '8px',
                              bgcolor: 'action.hover',
                              borderTop: '1px solid',
                              borderBottom: '1px solid',
                              borderColor: 'divider',
                            }}
                          >
                            <Typography sx={{ flex: 1, fontSize: '0.7rem', fontWeight: 700, color: 'text.secondary' }}>
                              Fee Item
                            </Typography>
                            <Typography sx={{ width: 120, textAlign: 'right', fontSize: '0.7rem', fontWeight: 700, color: 'text.secondary' }}>
                              Amount (₦)
                            </Typography>
                            <Typography sx={{ width: 120, textAlign: 'right', fontSize: '0.7rem', fontWeight: 700, color: 'text.secondary' }}>
                              Balance
                            </Typography>
                          </Stack>

                          <Box sx={{ px: 2 }}>
                            {payments.map((p) => {
                              const { icon: FeeIcon, bg, color } = feeStyleFor(p.payment_name);
                              return (
                                <Box
                                  key={p.invoice_id}
                                  onClick={() => toggle(p.invoice_id)}
                                  sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 1.25,
                                    py: '10px',
                                    cursor: 'pointer',
                                    borderBottom: '1px solid',
                                    borderColor: 'divider',
                                    '&:last-child': { borderBottom: 0 },
                                    '&:hover': { bgcolor: 'action.hover' },
                                  }}
                                >
                                  <Checkbox
                                    size="small"
                                    checked={!!selected[p.invoice_id]}
                                    sx={{ color: '#16A34A', '&.Mui-checked': { color: '#16A34A' } }}
                                  />
                                  <IconBadge icon={FeeIcon} bg={bg} color={color} size={32} />
                                  <Typography fontWeight={600} sx={{ fontSize: '0.84rem', color: 'text.primary', flex: 1, minWidth: 0 }} noWrap>
                                    {p.payment_name}
                                  </Typography>
                                  <Typography
                                    fontWeight={700}
                                    sx={{ fontSize: '0.85rem', color: 'text.primary', textAlign: 'right', width: { xs: 'auto', md: 120 } }}
                                  >
                                    {naira(p.payable)}
                                  </Typography>
                                  <Typography
                                    sx={{
                                      display: { xs: 'none', md: 'block' },
                                      fontSize: '0.85rem',
                                      color: 'text.secondary',
                                      textAlign: 'right',
                                      width: 120,
                                    }}
                                  >
                                    {naira(p.balance)}
                                  </Typography>
                                </Box>
                              );
                            })}
                          </Box>
                        </Collapse>
                      </Card>
                    </Grid>

                    <Grid size={{ xs: 12, md: 5 }} sx={{ display: { xs: 'none', md: 'block' } }}>
                      <Stack spacing={3} sx={{ position: 'sticky', top: 16 }}>
                        <Card
                          elevation={0}
                          sx={{ borderRadius: '14px', border: '1px solid', borderColor: '#94a3b8', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', p: 2 }}
                        >
                          <Stack direction="row" alignItems="center" spacing={1.25} sx={{ mb: 1.5 }}>
                            <IconBadge icon={IconBolt} bg="#F3E8FF" color="#9333EA" size={32} />
                            <Typography fontWeight={700} sx={{ fontSize: '0.95rem', color: 'text.primary' }}>
                              Quick Select
                            </Typography>
                          </Stack>
                          <QuickSelectButtons
                            onSelectAll={() => selectAllForWard(ward.id, ward.name)}
                            onClearAll={() => clearAllForWard(ward.id, ward.name)}
                            onTermFeesOnly={() => selectTermFeesOnlyForWard(ward.id, ward.name)}
                          />
                        </Card>

                        <PaymentInfoBox session={session} term={term} />

                        <Card
                          elevation={0}
                          sx={{ borderRadius: '14px', border: '1px solid', borderColor: '#94a3b8', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', p: 2 }}
                        >
                          <PayNowContent
                            totalSelected={wardSelected}
                            selectedCount={wardSelectedCount}
                            paying={paying && activeWardIds.length === 1 && activeWardIds[0] === ward.id}
                            disabled={wardSelected <= 0 || paying || walletsLoading}
                            onClick={() => handlePayWard(ward.id)}
                          />
                        </Card>
                      </Stack>
                    </Grid>

                    {/* Payment Information (mobile) — once per ward, below its own fees */}
                    <Grid size={12} sx={{ display: { xs: 'block', md: 'none' } }}>
                      <PaymentInfoBox session={session} term={term} />
                    </Grid>
                  </Grid>
                </Box>
              );
            })}

            {paidWards.map((ward) => (
              <PaidWardCard key={ward.id} ward={ward} />
            ))}
          </Stack>

          {/* ── Mobile-only sticky bar: pays everything selected across every owing ward ── */}
          {owingWards.length > 0 && (
          <Paper
            elevation={3}
            sx={{
              display: { xs: 'flex', md: 'none' },
              position: 'sticky',
              bottom: 0,
              zIndex: 10,
              mt: 3,
              p: 2,
              borderRadius: '14px 14px 0 0',
              boxShadow: '0 -4px 16px rgba(0,0,0,0.1)',
            }}
          >
            <PayNowContent
              totalSelected={totalSelected}
              selectedCount={selectedCount}
              paying={paying && activeWardIds.length !== 1}
              disabled={totalSelected <= 0 || paying || walletsLoading}
              onClick={handlePayAll}
            />
          </Paper>
          )}
        </Box>
      )}

      <SelectWalletModal
        open={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        wallets={wallets}
        loading={walletsLoading}
        selectedWalletId={selectedWalletId}
        onSelect={setSelectedWalletId}
        onConfirm={handleConfirmPayment}
        amount={activeSelectedTotal}
        confirmLoading={paying}
      />
    </PageContainer>
  );
};

export default PaySchoolFees;
