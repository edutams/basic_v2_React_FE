import React from 'react';
import { Box, Card, Typography, Stack, Checkbox, Chip, FormControl, Select, MenuItem, TextField } from '@mui/material';
import {
  IconCircleCheck,
  IconLock,
  IconSchool,
  IconBulb,
  IconRun,
  IconBus,
  IconUsers,
  IconHeartHandshake,
  IconCoin,
  IconFileText,
  IconReceipt,
} from '@tabler/icons-react';

export const naira = (n) => `₦${(Number(n) || 0).toLocaleString()}`;

export const installmentLabel = (inst) =>
  inst?.inst1 ? `Pay ${inst.inst1}%` : `Pay remaining ${inst.inst2}%`;

// Default selection on load: the "pay it all now" option when one exists
// (inst1 === "100"), otherwise whatever single option is actually on
// offer (e.g. just the remaining share after a first installment is paid).
export const pickDefaultInstallment = (installments = []) => {
  if (!installments.length) return null;
  return installments.find((i) => Number(i.inst1) === 100) || installments[0];
};

// An installment option's inst1 is the "pay this % now" figure (100% for
// the system default, or the plan's own first share, e.g. 70%); once that
// first share has already been paid, the only option left carries inst2
// instead (the remaining share) and inst1 is null — in that case the
// percentage to apply is always 100% of the *current* balance, since the
// balance already reflects only what's left owing.
export const installmentPct = (inst) => (inst?.inst1 ? Number(inst.inst1) : 100);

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
export const feeStyleFor = (name = '') =>
  FEE_STYLES.find((s) => s.test.test(name)) || {
    icon: IconReceipt,
    bg: '#F1F5F9',
    color: '#64748B',
  };

// Small coloured icon-in-square badge — reused for section headers and
// per-fee icons.
export const IconBadge = ({ icon: Icon, bg, color, size = 40 }) => (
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

// A visibly thick gutter between two fee sections sharing one flush card
// (e.g. Compulsory then Optional) — each section's own top header row was
// too subtle a break on its own for the two to read as clearly separate.
export const FeeSectionDivider = () => (
  <Box sx={{ height: '10px', bgcolor: '#F1F5F9', borderTop: '1px solid #E2E8F0', borderBottom: '1px solid #E2E8F0' }} />
);

// One fee-type card — "Compulsory Fees" or "Optional Fees". Compulsory
// items are meant to start pre-selected by the caller (via `selected`),
// but — like optional ones — can still be unchecked by whoever is paying.
//
// Shared across every page that lists payable fees and lets someone
// select/pay them: the parent/student "Pay School Fees" page and the
// self-service single-invoice page, so the two never drift into looking
// or behaving differently for the same underlying concept.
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
  // Selects/deselects every item in this card at once — individual rows
  // stay toggleable afterward regardless of which way "select all" was
  // last used.
  onToggleAll,
  onInstallmentChange,
  // Current-term fees shown alongside an older unpaid term, purely as a
  // preview — never selectable/payable until that older term is cleared.
  // Rows still respond to a click, just with a warning instead of a
  // toggle, so "I tried to pay this and nothing happened" never happens.
  locked = false,
  onLockedClick,
  // True when this card sits inside another container that already draws
  // the white background/border/rounding (e.g. LockedTermFeeTabs) — its
  // own border/shadow/radius would otherwise double up against that
  // outer one instead of reading as a single continuous card.
  flush = false,
  // A tinted header row — the gap between two flush cards wasn't obvious
  // enough on its own; a visibly different header color makes "this is a
  // different section" readable at a glance, not just on close reading.
  headerBg,
  // Some schools configure a flat custom-amount entry instead of
  // percentage installment plans (bursary_settings' own
  // installment_style) — when true, every row gets a free amount
  // TextField instead of the installment Select. Mutually exclusive with
  // installments by design (a school picks one style tenant-wide), so
  // this never needs to coexist with onInstallmentChange on the same row.
  customAmountMode = false,
  onCustomAmountChange,
}) => {
  // The total still unpaid across this card's own items — every item here
  // already has balance > 0 (settled ones are dropped before reaching
  // this page), so this is just "how much of this card's total is still
  // owed".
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
    <Stack
      direction="row"
      alignItems="center"
      spacing={1.25}
      sx={{ p: '14px 16px', flexWrap: 'wrap', rowGap: 1, bgcolor: headerBg || 'transparent' }}
    >
      {!locked && onToggleAll && (
        <Checkbox
          size="small"
          checked={items.length > 0 && items.every((p) => selected[p.invoice_id])}
          indeterminate={
            items.some((p) => selected[p.invoice_id]) && !items.every((p) => selected[p.invoice_id])
          }
          onChange={(e) => onToggleAll(e.target.checked)}
          sx={{ color: '#9333EA', '&.Mui-checked': { color: '#9333EA' }, '&.MuiCheckbox-indeterminate': { color: '#9333EA' } }}
        />
      )}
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
          <React.Fragment key={p.invoice_id}>
          <Box
            onClick={() => (locked ? onLockedClick?.() : onToggle(p.invoice_id))}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              py: '12px',
              cursor: 'pointer',
              opacity: locked ? 0.55 : 1,
              borderBottom: (p.selectedOptions || []).length > 0 ? 0 : '1px solid',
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
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography
                fontWeight={700}
                sx={{ fontSize: '0.95rem', color: 'text.primary' }}
                noWrap
              >
                {p.payment_name}
              </Typography>
              {/* Discount/penalty already applied into balance/payable
                  server-side — shown here purely as a breakdown, never
                  editable (only a bursar can change either, and only from
                  Bursary Setup, never from this payment list). */}
              {(Number(p.discount_amount) > 0 || Number(p.penalty_amount) > 0) && (
                <Stack direction="row" spacing={1} sx={{ mt: 0.125 }}>
                  {Number(p.discount_amount) > 0 && (
                    <Typography sx={{ fontSize: '0.7rem', color: '#2563EB', fontWeight: 600 }}>
                      Discount {naira(p.discount_amount)}
                    </Typography>
                  )}
                  {Number(p.penalty_amount) > 0 && (
                    <Typography sx={{ fontSize: '0.7rem', color: '#D97706', fontWeight: 600 }}>
                      Penalty {naira(p.penalty_amount)}
                    </Typography>
                  )}
                </Stack>
              )}
            </Box>
            {/* Installment plan vs. flat custom amount — mutually
                exclusive by this tenant's own installment_style setting.
                Neither shown locked — nothing to configure for a fee that
                can't be paid yet. */}
            {!locked && customAmountMode && (
              <TextField
                size="small"
                type="number"
                sx={{ width: 110, flexShrink: 0 }}
                value={p.custom_amount ?? p.payable}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => onCustomAmountChange(p.invoice_id, e.target.value)}
                inputProps={{ min: 0, max: p.balance }}
              />
            )}
            {/* Only shown once an installment plan is actually assigned to
                this fee's schedule — with nothing but "pay in full" on
                offer, a one-option selector is just noise. */}
            {!locked && !customAmountMode && (p.installments || []).length > 0 && (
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
          {/* Quantity-tracked sub-items on an optional fee (e.g. "Textbook
              x2") — already priced into p.payable above, shown here just
              as an itemized breakdown of what makes it up. */}
          {(p.selectedOptions || []).length > 0 && (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, pb: '12px', pl: 6.5, borderBottom: '1px solid', borderColor: 'divider', '&:last-child': { borderBottom: 0 } }}>
              {p.selectedOptions.map((opt, oi) => {
                const optionData =
                  typeof opt === 'number' ? p.optionsPool?.find((o) => o.option_id === opt) : opt;
                const quantity = Number(optionData?.quantity) || 1;
                const lineAmount = optionData?.line_amount ?? (optionData?.amount || 0) * quantity;

                return (
                  <Chip
                    key={optionData?.option_id || oi}
                    label={`${optionData?.option_name || 'Option'}${quantity > 1 ? ` x${quantity}` : ''} : ${naira(lineAmount)}`}
                    size="small"
                    variant="outlined"
                    color="primary"
                    sx={{ fontWeight: 600, fontSize: '0.75rem' }}
                  />
                );
              })}
            </Box>
          )}
          </React.Fragment>
        );
      })}
    </Box>
  </Wrapper>
  );
};

export default FeeListCard;
