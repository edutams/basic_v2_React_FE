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
  FormControl,
  Select,
  MenuItem,
  Tabs,
  Tab,
} from '@mui/material';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import {
  IconWallet,
  IconCircleCheck,
  IconInfoCircle,
  IconArrowRight,
  IconSchool,
  IconStack2,
  IconBulb,
  IconRun,
  IconBus,
  IconUsers,
  IconHeartHandshake,
  IconCoin,
  IconFileText,
  IconReceipt,
  IconChartBar,
  IconCreditCard,
  IconLock,
} from '@tabler/icons-react';
import PageContainer from '@/components/container/PageContainer';
import StatCard from '@/components/shared/StatCard';
import { fetchParentPayments } from '@/api/tenant/bursary/classLedger';
import { createPendingPayment } from '@/api/tenant/bursary/bursaryPayment';
import { makePayment } from '@/utils/paymentGateway';
import { useNotification } from '@/hooks/useNotification';
import PaidWardCard from '@/components/tenant/bursary/PaidWardCard';
import { decodeLinkParams } from '@/utils/scoreLinks';

const naira = (n) => `₦${(Number(n) || 0).toLocaleString()}`;

// An installment option's inst1 is the "pay this % now" figure (100% for
// the system default, or the plan's own first share, e.g. 70%); once that
// first share has already been paid, the only option left carries inst2
// instead (the remaining share) and inst1 is null — in that case the
// percentage to apply is always 100% of the *current* balance, since the
// balance already reflects only what's left owing.
const installmentPct = (inst) => (inst?.inst1 ? Number(inst.inst1) : 100);

const installmentLabel = (inst) =>
  inst?.inst1 ? `Pay ${inst.inst1}%` : `Pay remaining ${inst.inst2}%`;

// Default selection on load: the "pay it all now" option when one exists
// (inst1 === "100"), otherwise whatever single option is actually on
// offer (e.g. just the remaining share after a first installment is paid).
const pickDefaultInstallment = (installments = []) => {
  if (!installments.length) return null;
  return installments.find((i) => Number(i.inst1) === 100) || installments[0];
};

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
  FEE_STYLES.find((s) => s.test.test(name)) || {
    icon: IconReceipt,
    bg: '#F1F5F9',
    color: '#64748B',
  };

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

// Same "Payment Information" callout content, rendered once for desktop
// (beside the fees) and once for mobile (below them).
const PaymentInfoBox = () => (
  <Box sx={{ bgcolor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '14px', p: 2 }}>
    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
      <IconInfoCircle size={20} color="#2563EB" />
      <Typography fontWeight={700} sx={{ fontSize: '0.9rem', color: '#1E3A8A' }}>
        Payment Information
      </Typography>
    </Stack>
    <Stack spacing={0.75}>
      {[
        'Compulsory fees are required for every student.',
        'Optional fees are additional and can be selected as needed.',
        'Your payment will be updated instantly after a successful transaction.',
      ].map((line) => (
        <Stack key={line} direction="row" spacing={1} alignItems="flex-start">
          <IconCircleCheck size={16} color="#16A34A" style={{ marginTop: 2, flexShrink: 0 }} />
          <Typography sx={{ fontSize: '0.78rem', color: '#1E40AF', lineHeight: 1.5 }}>
            {line}
          </Typography>
        </Stack>
      ))}
    </Stack>
  </Box>
);

// Breaks the ward's selection down by compulsory vs. optional before the
// grand total, instead of just showing one lump sum — so a parent can see
// at a glance how much of what they're about to pay is mandatory.
const PaymentSummaryCard = ({
  compulsoryCount,
  compulsoryTotal,
  optionalCount,
  optionalTotal,
  totalSelected,
}) => (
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
    <Stack direction="row" alignItems="center" spacing={1.25} sx={{ mb: 1.5 }}>
      <IconBadge icon={IconChartBar} bg="#F3E8FF" color="#9333EA" size={36} />
      <Typography fontWeight={700} sx={{ fontSize: '1rem', color: 'text.primary' }}>
        Payment Summary
      </Typography>
    </Stack>
    <Stack spacing={1.25}>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary', fontWeight: 600 }}>
          Compulsory Fees ({compulsoryCount})
        </Typography>
        <Typography sx={{ fontSize: '0.9rem', fontWeight: 700, color: 'text.primary' }}>
          {naira(compulsoryTotal)}
        </Typography>
      </Stack>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary', fontWeight: 600 }}>
          Optional Fees ({optionalCount})
        </Typography>
        <Typography sx={{ fontSize: '0.9rem', fontWeight: 700, color: 'text.primary' }}>
          {naira(optionalTotal)}
        </Typography>
      </Stack>
    </Stack>
    <Box sx={{ borderTop: '1px solid', borderColor: 'divider', my: 1.5 }} />
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      sx={{ bgcolor: '#F3E8FF', borderRadius: '10px', px: 1.5, py: 1.25 }}
    >
      <Typography fontWeight={700} sx={{ fontSize: '0.92rem', color: '#4C1D95' }}>
        Total Selected
      </Typography>
      <Typography sx={{ fontSize: '1.3rem', fontWeight: 800, color: '#4C1D95' }}>
        {naira(totalSelected)}
      </Typography>
    </Stack>
  </Card>
);

// The big standalone "Pay Now" action at the bottom of the desktop summary
// column — the running total already lives in PaymentSummaryCard above, so
// this button carries no amount of its own, matching the CEO's layout.
const PayNowButton = ({ paying, disabled, onClick, fullWidth = true }) => (
  <Button
    fullWidth={fullWidth}
    variant="contained"
    size="large"
    disabled={disabled || paying}
    startIcon={
      paying ? <CircularProgress size={18} color="inherit" /> : <IconCreditCard size={20} />
    }
    endIcon={!paying ? <IconArrowRight size={18} /> : null}
    onClick={onClick}
    sx={{
      py: 1.4,
      fontWeight: 700,
      fontSize: '1rem',
      textTransform: 'none',
      borderRadius: '12px',
      bgcolor: '#16A34A',
      '&:hover': { bgcolor: '#15803D' },
    }}
  >
    {paying ? 'Initiating…' : 'Pay Now'}
  </Button>
);

// The "Total Selected / Pay Now" row — used only by the mobile sticky bar,
// which (unlike the desktop column) has no separate Payment Summary card
// visible while scrolling, so it still needs its own running total next to
// the button.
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

// One fee-type card — "Compulsory Fees" or "Optional Fees" — same row
// layout either way, just different header copy. Compulsory items start
// pre-selected (see the `defaults` map in loadPayments()) but — like
// optional ones — can still be unchecked, for a parent who wants to pay
// only some of what's due right now.
const FeeListCard = ({
  id,
  icon: Icon,
  iconBg,
  iconColor,
  title,
  items,
  compulsory,
  selected,
  onToggle,
  onInstallmentChange,
  // Current-term fees shown alongside an older unpaid term, purely as a
  // preview — never selectable/payable until that older term is cleared.
  // Rows still respond to a click, just with a warning instead of a
  // toggle, so "I tried to pay this and nothing happened" never happens.
  locked = false,
  onLockedClick,
  // True when this card sits inside another container that already draws
  // the white background/border/rounding (the tabbed fee area below) —
  // its own border/shadow/radius would otherwise double up against that
  // outer one instead of reading as a single continuous card.
  flush = false,
}) => {
  // The total still unpaid across this card's own items — every item here
  // already has balance > 0 (settled ones are dropped before reaching this
  // page), so this is just "how much of this card's total is still owed".
  const owingTotal = items.reduce((sum, p) => sum + (Number(p.balance) || 0), 0);

  const Wrapper = flush ? Box : Card;

  return (
  <Wrapper
    id={id}
    {...(flush ? {} : { elevation: 0 })}
    sx={{
      scrollMarginTop: '16px',
      ...(flush
        ? {}
        : {
            borderRadius: '14px',
            border: '1px solid',
            borderColor: '#94a3b8',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            overflow: 'hidden',
          }),
    }}
  >
    <Stack direction="row" alignItems="center" spacing={1.25} sx={{ p: '14px 16px', flexWrap: 'wrap', rowGap: 1 }}>
      <IconBadge icon={Icon} bg={iconBg} color={iconColor} size={40} />
      <Typography fontWeight={700} sx={{ fontSize: '1.05rem', color: 'text.primary' }}>
        {title}
      </Typography>
      <Chip
        label={`${items.length} Item${items.length === 1 ? '' : 's'}`}
        size="small"
        sx={{ bgcolor: '#F3E8FF', color: '#9333EA', fontWeight: 700, fontSize: '0.7rem' }}
      />
      {owingTotal > 0 && (
        <Chip
          label={`Owing: ${naira(owingTotal)}`}
          size="small"
          sx={{ bgcolor: '#FEE2E2', color: '#DC2626', fontWeight: 700, fontSize: '0.7rem' }}
        />
      )}
      <Box sx={{ flex: 1 }} />
      {locked ? (
        <Chip
          icon={<IconLock size={14} />}
          label="Locked"
          size="small"
          sx={{ bgcolor: '#F1F5F9', color: '#64748B', fontWeight: 700, fontSize: '0.7rem' }}
        />
      ) : compulsory ? (
        <Chip
          icon={<IconCircleCheck size={14} />}
          label="Required (Pre-selected)"
          size="small"
          sx={{ bgcolor: '#DCFCE7', color: '#166534', fontWeight: 700, fontSize: '0.7rem' }}
        />
      ) : (
        <Typography
          sx={{
            fontSize: '0.78rem',
            color: 'text.secondary',
            fontWeight: 600,
            display: { xs: 'none', sm: 'block' },
          }}
        >
          Select any to include
        </Typography>
      )}
    </Stack>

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
      <Typography sx={{ flex: 1, fontSize: '0.72rem', fontWeight: 700, color: 'text.secondary' }}>
        Fee Item
      </Typography>
      <Typography
        sx={{
          width: 140,
          textAlign: 'right',
          fontSize: '0.72rem',
          fontWeight: 700,
          color: 'text.secondary',
        }}
      >
        Amount (₦)
      </Typography>
    </Stack>

    <Box sx={{ px: 2 }}>
      {items.map((p) => {
        const { icon: FeeIcon, bg, color } = feeStyleFor(p.payment_name);
        return (
          <Box
            key={p.invoice_id}
            onClick={() => (locked ? onLockedClick?.() : onToggle(p.invoice_id))}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              py: '12px',
              cursor: 'pointer',
              opacity: locked ? 0.55 : 1,
              borderBottom: '1px solid',
              borderColor: 'divider',
              '&:last-child': { borderBottom: 0 },
              '&:hover': { bgcolor: locked ? 'transparent' : 'action.hover' },
            }}
          >
            {locked ? (
              <IconLock size={18} color="#94A3B8" style={{ flexShrink: 0, marginLeft: 2 }} />
            ) : (
              <Checkbox
                size="small"
                checked={!!selected[p.invoice_id]}
                sx={{
                  color: '#9333EA',
                  '&.Mui-checked': { color: '#9333EA' },
                }}
              />
            )}
            <IconBadge icon={FeeIcon} bg={bg} color={color} size={40} />
            <Typography
              fontWeight={700}
              sx={{ fontSize: '0.95rem', color: 'text.primary', flex: 1, minWidth: 0 }}
              noWrap
            >
              {p.payment_name}
            </Typography>
            {/* Only shown once an installment plan is actually assigned to
                this fee's schedule — with nothing but "pay in full" on
                offer, a one-option selector is just noise. Never shown
                locked — nothing to configure for a fee that can't be paid
                yet. */}
            {!locked && (p.installments || []).length > 0 && (
              <FormControl
                size="small"
                sx={{ minWidth: 118, flexShrink: 0 }}
                onClick={(e) => e.stopPropagation()}
              >
                <Select
                  value={p.selected_installment_id ?? ''}
                  onChange={(e) => onInstallmentChange(p.invoice_id, e.target.value)}
                  sx={{
                    fontSize: '0.78rem',
                    '& .MuiSelect-select': { py: '4px' },
                  }}
                >
                  {(p.installments || []).map((inst) => (
                    <MenuItem key={inst.id} value={inst.id} sx={{ fontSize: '0.8125rem' }}>
                      {installmentLabel(inst)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
            <Typography
              fontWeight={800}
              sx={{
                fontSize: '1.05rem',
                color: 'text.primary',
                textAlign: 'right',
                width: { xs: 'auto', md: 140 },
              }}
            >
              {naira(p.payable)}
            </Typography>
          </Box>
        );
      })}
    </Box>
  </Wrapper>
  );
};

// A card whose content is an icon + two lines of text (the student-info
// card and every StatCard) — shaped the same while loading so nothing
// jumps in size once the real text replaces it.
const IconTextCardSkeleton = () => (
  <Card
    elevation={0}
    sx={{
      height: '100%',
      p: '14px',
      borderRadius: '14px',
      border: '1px solid',
      borderColor: '#94a3b8',
      display: 'flex',
      alignItems: 'center',
      gap: 1.5,
    }}
  >
    <Skeleton variant="circular" width={40} height={40} />
    <Box sx={{ minWidth: 0, flex: 1 }}>
      <Skeleton variant="text" width="70%" height={16} />
      <Skeleton variant="text" width="45%" height={22} />
    </Box>
  </Card>
);

const FeeRowSkeleton = () => (
  <Stack
    direction="row"
    alignItems="center"
    spacing={1.5}
    sx={{
      py: '12px',
      borderBottom: '1px solid',
      borderColor: 'divider',
      '&:last-child': { borderBottom: 0 },
    }}
  >
    <Skeleton variant="circular" width={20} height={20} />
    <Skeleton variant="rounded" width={40} height={40} sx={{ borderRadius: '12px' }} />
    <Skeleton variant="text" sx={{ flex: 1 }} height={20} />
    <Skeleton variant="text" width={80} height={22} />
  </Stack>
);

const FeeListCardSkeleton = ({ rows }) => (
  <Card
    elevation={0}
    sx={{ borderRadius: '14px', border: '1px solid', borderColor: '#94a3b8', overflow: 'hidden' }}
  >
    <Stack direction="row" alignItems="center" spacing={1.25} sx={{ p: '14px 16px' }}>
      <Skeleton variant="circular" width={40} height={40} />
      <Skeleton variant="text" width={150} height={24} />
      <Skeleton variant="rounded" width={60} height={20} sx={{ borderRadius: '8px' }} />
      <Box sx={{ flex: 1 }} />
      <Skeleton variant="rounded" width={130} height={22} sx={{ borderRadius: '8px' }} />
    </Stack>
    <Box sx={{ px: 2 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <FeeRowSkeleton key={i} />
      ))}
    </Box>
  </Card>
);

const PaymentSummaryCardSkeleton = () => (
  <Card
    elevation={0}
    sx={{ borderRadius: '14px', border: '1px solid', borderColor: '#94a3b8', p: 2 }}
  >
    <Stack direction="row" alignItems="center" spacing={1.25} sx={{ mb: 1.5 }}>
      <Skeleton variant="circular" width={36} height={36} />
      <Skeleton variant="text" width={150} height={22} />
    </Stack>
    <Stack spacing={1.5}>
      <Stack direction="row" justifyContent="space-between">
        <Skeleton variant="text" width={130} height={18} />
        <Skeleton variant="text" width={70} height={18} />
      </Stack>
      <Stack direction="row" justifyContent="space-between">
        <Skeleton variant="text" width={100} height={18} />
        <Skeleton variant="text" width={50} height={18} />
      </Stack>
    </Stack>
    <Box sx={{ borderTop: '1px solid', borderColor: 'divider', my: 1.5 }} />
    <Skeleton variant="rounded" height={48} sx={{ borderRadius: '10px' }} />
  </Card>
);

const PaymentInfoBoxSkeleton = () => (
  <Box sx={{ bgcolor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '14px', p: 2 }}>
    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
      <Skeleton variant="circular" width={20} height={20} />
      <Skeleton variant="text" width={160} height={20} />
    </Stack>
    <Stack spacing={0.75}>
      {[0, 1, 2].map((i) => (
        <Stack key={i} direction="row" spacing={1} alignItems="center">
          <Skeleton variant="circular" width={16} height={16} />
          <Skeleton variant="text" sx={{ flex: 1 }} height={16} />
        </Stack>
      ))}
    </Stack>
  </Box>
);

// Mirrors one ward's full section (info + stats, fee lists, summary
// column) so the loading state reads as "this page, not yet filled in"
// instead of a generic placeholder shape.
const PageSkeleton = () => (
  <Box>
    <Grid container spacing={1.5} sx={{ mb: 2 }} alignItems="stretch">
      <Grid size={{ xs: 12, md: 3 }}>
        <IconTextCardSkeleton />
      </Grid>
      <Grid size={{ xs: 4, md: 3 }}>
        <IconTextCardSkeleton />
      </Grid>
      <Grid size={{ xs: 4, md: 3 }}>
        <IconTextCardSkeleton />
      </Grid>
      <Grid size={{ xs: 4, md: 3 }}>
        <IconTextCardSkeleton />
      </Grid>
    </Grid>

    <Grid container spacing={1.5}>
      <Grid size={{ xs: 12, md: 7 }}>
        <Stack direction="row" spacing={1.25} sx={{ mb: 1.5 }}>
          <Skeleton variant="rounded" width={170} height={40} sx={{ borderRadius: '10px' }} />
          <Skeleton variant="rounded" width={150} height={40} sx={{ borderRadius: '10px' }} />
        </Stack>
        <Stack spacing={1.5}>
          <FeeListCardSkeleton rows={4} />
          <FeeListCardSkeleton rows={3} />
        </Stack>
      </Grid>
      <Grid size={{ xs: 12, md: 5 }} sx={{ display: { xs: 'none', md: 'block' } }}>
        <Stack spacing={1.5}>
          <PaymentSummaryCardSkeleton />
          <PaymentInfoBoxSkeleton />
          <Skeleton variant="rounded" height={52} sx={{ borderRadius: '12px' }} />
        </Stack>
      </Grid>
    </Grid>
  </Box>
);

/**
 * Pay School Fees — lists every payment attached to the parent's wards
 * (from /bursary/payment_schedule/parent-payments), lets the parent select
 * which to pay, then runs the same gateway flow as the invoice page.
 */
const PaySchoolFees = () => {
  const navigate = useNavigate();
  const notify = useNotification();
  const [searchParams] = useSearchParams();
  // Set when this page is reached via a specific ward's own "Fund Wallet"
  // button (my-wards.jsx) — narrows everything below to just that ward's
  // own payments instead of every ward this guardian has.
  const wardIdFilter = decodeLinkParams(searchParams.get('t')).ward_id;

  const [wards, setWards] = useState([]);
  // True when the logged-in user has no wards of their own and is
  // viewing their own balance (a student, not a parent) — changes the
  // empty/settled-state copy from "your wards" to "your fees".
  const [isSelf, setIsSelf] = useState(false);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState({}); // invoice_id -> true
  // A blocked ward's locked current-term preview used to just stack
  // underneath the payable fees, which made the card tall enough to push
  // the sticky right-hand summary column past its own (much shorter) grid
  // cell once scrolled, leaving it looking blank. Switching between the
  // two sets via tabs — like the page always showed one set — fixes both:
  // the card stays the height it always was, and nothing is hidden, just
  // one tap away. 'payable' | 'locked', defaults to 'payable'.
  const [activeFeeTab, setActiveFeeTab] = useState({}); // ward.id -> 'payable' | 'locked'
  // Which ward(s) "Pay Now" was most recently clicked for — a ward's own
  // card pays just that ward; the mobile summary bar pays every selected
  // ward at once.
  const [activeWardIds, setActiveWardIds] = useState([]);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // getParentPayments() only returns invoices with an outstanding
      // balance — already-settled ones are excluded server-side, so a
      // refetch after paying naturally drops that item with no client-side
      // filtering needed here.
      const res = await fetchParentPayments();
      if (res?.status) {
        setIsSelf(!!res.is_self);
        // Pre-select the "pay it all now" installment option (or whatever
        // single option is left once a first installment is already
        // paid) and seed each fee's displayed payable from it — this
        // reproduces the API's own payable/balance exactly (see
        // installmentPct()), so nothing visibly changes until the parent
        // actually picks a different option.
        const data = (res.data || []).map((ward) => ({
          ...ward,
          payments: (ward.payments || []).map((p) => {
            const defaultInst = pickDefaultInstallment(p.installments);
            if (!defaultInst) return p;
            const pct = installmentPct(defaultInst);
            return {
              ...p,
              selected_installment_id: defaultInst.id,
              payable: Math.max(0, Number(p.balance || 0) * (pct / 100)),
            };
          }),
        }));
        setWards(data);
        // Compulsory fees are required for every student — pre-select them
        // (and only them) on every fresh load, matching the "Required
        // (Pre-selected)" label on that section.
        const defaults = {};
        data.forEach((w) => {
          (w.payments || []).forEach((p) => {
            // Never pre-selected (or selectable at all) while locked —
            // it's a preview of the current term, not yet payable.
            defaults[p.invoice_id] =
              !p.is_locked_current_term && (p.pay_option || 'COMPULSORY') === 'COMPULSORY';
          });
        });
        setSelected(defaults);
      } else setError(res?.message || 'Failed to load payments');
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
  // mobile "pay everything" bar) can still tell which ward it belongs to.
  const allPayments = owingWards.flatMap((w) =>
    (w.payments || []).map((p) => ({ ...p, _wardId: w.id })),
  );
  const selectedCount = allPayments.filter((p) => selected[p.invoice_id]).length;
  const totalSelected = allPayments
    .filter((p) => selected[p.invoice_id])
    .reduce((sum, p) => sum + (Number(p.payable) || 0), 0);

  const toggle = (invoiceId) => {
    setSelected((prev) => ({ ...prev, [invoiceId]: !prev[invoiceId] }));
  };

  // Recompute this fee's payable off its balance whenever the parent/
  // student picks a different installment option — e.g. 70% now vs. 100%
  // now, or whatever single "remaining %" option is left after a first
  // installment has already been paid.
  const handleInstallmentChange = (invoiceId, installmentId) => {
    setWards((prev) =>
      prev.map((ward) => ({
        ...ward,
        payments: (ward.payments || []).map((p) => {
          if (p.invoice_id !== invoiceId) return p;
          const selectedInst = (p.installments || []).find(
            (inst) => inst.id === installmentId,
          );
          const pct = installmentPct(selectedInst);
          const payable = Math.max(0, Number(p.balance || 0) * (pct / 100));
          return { ...p, selected_installment_id: installmentId, payable };
        }),
      })),
    );
  };

  // Build the same schedule payload the invoice page uses. wardIds scopes
  // it to just the ward(s) this particular "Pay Now" press is for.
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
    await payForWards([wardId]);
  };

  // Mobile: the one summary bar at the bottom — pays everything selected
  // across every ward that actually has something owing.
  const handlePayAll = async () => {
    if (totalSelected <= 0) {
      notify.error('Please select at least one payment');
      return;
    }
    await payForWards(owingWards.map((w) => w.id));
  };

  // Builds the payload and opens the payment gateway immediately — no
  // "which wallet do you want to pay from" picker in between. The gateway
  // widget creates/resolves a wallet itself as part of checkout.
  const payForWards = async (wardIds) => {
    setActiveWardIds(wardIds);
    setPaying(true);
    setError('');
    try {
      const payload = buildSchedulePayload(wardIds);
      const res = await createPendingPayment({ schedules: payload });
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
      {/* <Button
        variant="text"
        color="primary"
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate('/dashboard')}
        sx={{ mb: 2, textTransform: 'none', fontWeight: 600 }}
      >
        Back to Dashboard
      </Button> */}

      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 3 }}>
        <IconBadge icon={IconWallet} bg="#DCFCE7" color="#16A34A" size={48} />
        <Box>
          <Typography
            sx={{
              fontSize: { xs: '1.25rem', md: '1.5rem' },
              fontWeight: 800,
              color: 'text.primary',
            }}
          >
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
        <PageSkeleton />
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
            {isSelf
              ? 'All your fees are settled.'
              : wardIdFilter
                ? 'All fees for this ward are settled.'
                : 'All fees for your wards are settled.'}
          </Typography>
        </Paper>
      ) : (
        <Box>
          <Stack spacing={4}>
            {owingWards.map((ward) => {
              const payments = ward.payments || [];
              // A blocked ward's payments mix their owing term's rows
              // (payable now) with their real active term's rows, shown
              // only as a locked preview — every total/selection below
              // must only ever look at the payable ones, never the locked
              // ones, or a blocked ward could silently select and pay a
              // fee she isn't actually allowed to pay yet.
              const payableItems = payments.filter((p) => !p.is_locked_current_term);
              const lockedItems = payments.filter((p) => p.is_locked_current_term);
              const compulsoryItems = payableItems.filter(
                (p) => (p.pay_option || 'COMPULSORY') === 'COMPULSORY',
              );
              const optionalItems = payableItems.filter(
                (p) => (p.pay_option || 'COMPULSORY') !== 'COMPULSORY',
              );
              const lockedCompulsoryItems = lockedItems.filter(
                (p) => (p.pay_option || 'COMPULSORY') === 'COMPULSORY',
              );
              const lockedOptionalItems = lockedItems.filter(
                (p) => (p.pay_option || 'COMPULSORY') !== 'COMPULSORY',
              );
              const compulsoryTotal = compulsoryItems.reduce(
                (s, p) => s + (Number(p.payable) || 0),
                0,
              );
              const optionalSelectedItems = optionalItems.filter((p) => selected[p.invoice_id]);
              const optionalSelectedTotal = optionalSelectedItems.reduce(
                (s, p) => s + (Number(p.payable) || 0),
                0,
              );
              const wardSelectedCount = payableItems.filter((p) => selected[p.invoice_id]).length;
              const wardTotalPayable = payableItems.reduce(
                (s, p) => s + (Number(p.payable) || 0),
                0,
              );
              const wardSelected = payableItems
                .filter((p) => selected[p.invoice_id])
                .reduce((s, p) => s + (Number(p.payable) || 0), 0);
              const wardBalanceAfter = Math.max(wardTotalPayable - wardSelected, 0);
              const { session, term } = parseSessionLabel(payableItems[0]?.session_label);
              const compulsoryId = `compulsory-fees-${ward.id}`;
              const optionalId = `optional-fees-${ward.id}`;
              // Every payable fee shown is from an older, unsettled term
              // rather than the current one once any payable payment
              // carries this — each ward has exactly one payable target
              // term at a time (earliest still owed, or their current term
              // once nothing older is owed), so checking the first payable
              // payment is enough to know it applies to all of them.
              const isPriorTermDebt = !!payableItems[0]?.is_prior_term;
              const priorTermLabel = payableItems[0]?.session_label || 'a previous term';
              const { session: lockedSession, term: lockedTerm } = parseSessionLabel(
                lockedItems[0]?.session_label,
              );
              const lockedTermLabel = [lockedSession, lockedTerm].filter(Boolean).join(' - ');
              const lockedTotal = lockedItems.reduce((s, p) => s + (Number(p.payable) || 0), 0);
              const currentFeeTab = activeFeeTab[ward.id] || 'payable';
              const handleLockedClick = () =>
                notify.error(
                  `${isSelf ? 'You' : ward.name} must first clear all outstanding fees from ${priorTermLabel} before paying for this term.`,
                );

              return (
                <Box key={ward.id}>
                  {isPriorTermDebt && (
                    <Alert
                      severity="warning"
                      sx={{
                        mb: 2,
                        borderRadius: 2,
                        bgcolor: '#FFEDD5',
                        border: '1px solid #FDBA74',
                        '& .MuiAlert-icon': { color: '#EA580C' },
                        '& .MuiAlert-message': { color: '#9A3412' },
                      }}
                    >
                      {isSelf ? 'You' : ward.name} must first clear all outstanding fees from{' '}
                      <strong>{priorTermLabel}</strong> before moving on to the new session term.
                    </Alert>
                  )}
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
                        <Avatar
                          sx={{
                            width: 40,
                            height: 40,
                            bgcolor: '#DBEAFE',
                            color: '#1E40AF',
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          {initialsOf(ward.name)}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography
                            fontWeight={700}
                            sx={{ fontSize: '0.88rem', color: 'text.primary' }}
                            noWrap
                          >
                            {ward.name}
                          </Typography>
                          <Typography
                            sx={{ fontSize: '0.7rem', color: 'text.secondary', lineHeight: 1.4 }}
                          >
                            {[
                              payableItems[0]?.class_name,
                              session && `Session: ${session}`,
                              term && `Term: ${term}`,
                            ]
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
                        countFontSize={{ xs: 17, sm: 22, md: 30 }}
                        iconSize={{ xs: 30, md: 40 }}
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
                        countFontSize={{ xs: 17, sm: 22, md: 30 }}
                        iconSize={{ xs: 30, md: 40 }}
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
                        countFontSize={{ xs: 17, sm: 22, md: 30 }}
                        iconSize={{ xs: 30, md: 40 }}
                        sx={{ height: '100%' }}
                      />
                    </Grid>
                  </Grid>

                  {/* Fee list (left) and Payment Summary / Payment Information / Pay Now (right), side by side */}
                  <Grid container spacing={1.5}>
                    <Grid size={{ xs: 12, md: 7 }}>
                      {lockedItems.length > 0 ? (
                        // One continuous white card — the tabs are its
                        // header, not a separate floating row — rather
                        // than tabs sitting on the page's grey background
                        // above a disconnected white card underneath.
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
                          <Tabs
                            value={currentFeeTab}
                            onChange={(e, v) =>
                              setActiveFeeTab((prev) => ({ ...prev, [ward.id]: v }))
                            }
                            sx={{
                              minHeight: 40,
                              px: 1.5,
                              pt: 0.5,
                              borderBottom: 1,
                              borderColor: 'divider',
                              bgcolor: 'background.paper',
                            }}
                          >
                            <Tab
                              value="payable"
                              label={`Pay Now (${payableItems.length})`}
                              sx={{ textTransform: 'none', fontWeight: 600, minHeight: 40, fontSize: '0.82rem' }}
                            />
                            <Tab
                              value="locked"
                              icon={<IconLock size={14} />}
                              iconPosition="start"
                              label={`Current Term — ${naira(lockedTotal)} (Locked)`}
                              sx={{ textTransform: 'none', fontWeight: 600, minHeight: 40, fontSize: '0.82rem' }}
                            />
                          </Tabs>
                          <Stack>
                            {currentFeeTab === 'payable' ? (
                              <>
                                {compulsoryItems.length > 0 && (
                                  <FeeListCard
                                    id={compulsoryId}
                                    icon={IconSchool}
                                    iconBg="#F3E8FF"
                                    iconColor="#9333EA"
                                    title="Compulsory Fees"
                                    items={compulsoryItems}
                                    compulsory
                                    selected={selected}
                                    onToggle={toggle}
                                    onInstallmentChange={handleInstallmentChange}
                                    flush
                                  />
                                )}
                                {optionalItems.length > 0 && (
                                  <FeeListCard
                                    id={optionalId}
                                    icon={IconStack2}
                                    iconBg="#F3E8FF"
                                    iconColor="#9333EA"
                                    title="Optional Fees"
                                    items={optionalItems}
                                    selected={selected}
                                    onToggle={toggle}
                                    onInstallmentChange={handleInstallmentChange}
                                    flush
                                  />
                                )}
                              </>
                            ) : (
                              <>
                                {lockedTermLabel && (
                                  <Typography
                                    sx={{ fontSize: '0.78rem', color: 'text.secondary', px: 2, pt: 1.5 }}
                                  >
                                    {lockedTermLabel} — these become payable once {priorTermLabel} is fully cleared.
                                  </Typography>
                                )}
                                {lockedCompulsoryItems.length > 0 && (
                                  <FeeListCard
                                    id={`locked-compulsory-fees-${ward.id}`}
                                    icon={IconSchool}
                                    iconBg="#F1F5F9"
                                    iconColor="#64748B"
                                    title="Compulsory Fees"
                                    items={lockedCompulsoryItems}
                                    compulsory
                                    selected={selected}
                                    locked
                                    onLockedClick={handleLockedClick}
                                    flush
                                  />
                                )}
                                {lockedOptionalItems.length > 0 && (
                                  <FeeListCard
                                    id={`locked-optional-fees-${ward.id}`}
                                    icon={IconStack2}
                                    iconBg="#F1F5F9"
                                    iconColor="#64748B"
                                    title="Optional Fees"
                                    items={lockedOptionalItems}
                                    selected={selected}
                                    locked
                                    onLockedClick={handleLockedClick}
                                    flush
                                  />
                                )}
                              </>
                            )}
                          </Stack>
                        </Card>
                      ) : (
                        <Stack spacing={1.5}>
                          {compulsoryItems.length > 0 && (
                            <FeeListCard
                              id={compulsoryId}
                              icon={IconSchool}
                              iconBg="#F3E8FF"
                              iconColor="#9333EA"
                              title="Compulsory Fees"
                              items={compulsoryItems}
                              compulsory
                              selected={selected}
                              onToggle={toggle}
                              onInstallmentChange={handleInstallmentChange}
                            />
                          )}
                          {optionalItems.length > 0 && (
                            <FeeListCard
                              id={optionalId}
                              icon={IconStack2}
                              iconBg="#F3E8FF"
                              iconColor="#9333EA"
                              title="Optional Fees"
                              items={optionalItems}
                              selected={selected}
                              onToggle={toggle}
                              onInstallmentChange={handleInstallmentChange}
                            />
                          )}
                        </Stack>
                      )}

                      {/* Payment Information (mobile) — once per ward, below its own fees */}
                      <Box sx={{ display: { xs: 'block', md: 'none' }, mt: 1.5 }}>
                        <PaymentInfoBox />
                      </Box>
                    </Grid>

                    <Grid size={{ xs: 12, md: 5 }} sx={{ display: { xs: 'none', md: 'block' } }}>
                      <Stack spacing={1.5} sx={{ position: 'sticky', top: 16 }}>
                        <PaymentSummaryCard
                          compulsoryCount={compulsoryItems.length}
                          compulsoryTotal={compulsoryTotal}
                          optionalCount={optionalSelectedItems.length}
                          optionalTotal={optionalSelectedTotal}
                          totalSelected={wardSelected}
                        />

                        <PaymentInfoBox />

                        <PayNowButton
                          paying={
                            paying && activeWardIds.length === 1 && activeWardIds[0] === ward.id
                          }
                          disabled={wardSelected <= 0 || paying}
                          onClick={() => handlePayWard(ward.id)}
                        />
                      </Stack>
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
                disabled={totalSelected <= 0 || paying}
                onClick={handlePayAll}
              />
            </Paper>
          )}
        </Box>
      )}
    </PageContainer>
  );
};

export default PaySchoolFees;
