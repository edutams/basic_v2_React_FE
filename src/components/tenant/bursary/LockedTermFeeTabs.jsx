import React from 'react';
import { Box, Card, Stack, Tabs, Tab, Typography, Alert, Tooltip } from '@mui/material';
import { IconLock, IconSchool, IconStack2 } from '@tabler/icons-react';
import FeeListCard, { FeeSectionDivider, naira } from './FeeListCard';

/**
 * Switches between "what's payable right now" and "what's coming up for
 * the current term, locked until the above is cleared" — one set of fees
 * ever occupies the page's height at a time, instead of stacking both and
 * making every card (and the page itself) grow every time someone is
 * blocked on an older term.
 *
 * `payableContent` is fully caller-supplied (a page may have its own
 * editable fee rows, like Invoice.jsx's discount/penalty controls) — this
 * component only standardizes the *locked* half and the tab chrome around
 * both, so every page that can show a locked current-term preview looks
 * and behaves identically, without forcing every page onto the exact same
 * payable-fee UI.
 *
 * When `hasLocked` is false, renders `payableContent` directly with no
 * tabs at all — the common, unblocked case looks exactly as if this
 * component didn't exist.
 */
const LockedTermFeeTabs = ({
  idPrefix,
  hasLocked,
  payableLabel,
  payableContent,
  lockedCompulsoryItems = [],
  lockedOptionalItems = [],
  lockedTermLabel,
  priorTermLabel,
  selected,
  onLockedClick,
  activeTab,
  onTabChange,
}) => {
  if (!hasLocked) {
    return payableContent;
  }

  const lockedItems = [...lockedCompulsoryItems, ...lockedOptionalItems];
  const lockedTotal = lockedItems.reduce((s, p) => s + (Number(p.payable) || 0), 0);

  return (
    // One continuous white card — the tabs are its header, not a separate
    // floating row above a disconnected white card underneath.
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
        value={activeTab}
        onChange={(e, v) => onTabChange(v)}
        // MUI's own sliding indicator kept not rendering visibly here
        // across several override attempts (TabIndicatorProps, slotProps,
        // a .MuiTabs-indicator class override) — rather than keep
        // fighting whichever of those this version actually wants,
        // dropped it entirely and draw the active bar directly on each
        // Tab below instead (a plain conditional borderBottom), which
        // depends on nothing but this component's own activeTab state.
        slotProps={{ indicator: { style: { display: 'none' } } }}
        sx={{
          minHeight: 40,
          px: 1.5,
          pt: 0.5,
          borderBottom: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Tooltip title="Fees you can select and pay right now" arrow>
          <Tab
            value="payable"
            label={payableLabel}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              minHeight: 40,
              fontSize: '0.82rem',
              borderBottom: '3px solid',
              borderColor: activeTab === 'payable' ? '#9333EA' : 'transparent',
            }}
          />
        </Tooltip>
        <Tooltip
          title={`Preview of ${lockedTermLabel || 'the current term'}'s fees — tap to view, but they only become payable once ${priorTermLabel || 'the term above'} is fully cleared`}
          arrow
        >
          <Tab
            value="locked"
            icon={<IconLock size={14} />}
            iconPosition="start"
            label={`Current Term — ${naira(lockedTotal)} (Locked)`}
            // A normal tab, same shape/underline behavior as "Pay Now" —
            // just permanently colored text/icon, not just while
            // selected, so it still stands out without looking like a
            // separate button bolted onto the tab row.
            sx={{
              textTransform: 'none',
              fontWeight: 700,
              minHeight: 40,
              fontSize: '0.82rem',
              color: '#C2410C',
              borderBottom: '3px solid',
              borderColor: activeTab === 'locked' ? '#EA580C' : 'transparent',
              '&:hover': { color: '#9A3412' },
              '&.Mui-selected': { color: '#9A3412' },
            }}
          />
        </Tooltip>
      </Tabs>
      <Stack>
        {activeTab === 'payable' ? (
          payableContent
        ) : (
          <>
            {lockedTermLabel && (
              <Typography sx={{ fontSize: '0.78rem', color: 'text.secondary', px: 2, pt: 1.5 }}>
                {lockedTermLabel} — these become payable once {priorTermLabel} is fully cleared.
              </Typography>
            )}
            {lockedCompulsoryItems.length === 0 && (
              <Alert
                severity="info"
                sx={{
                  m: 2,
                  borderRadius: 2,
                  bgcolor: '#FFF7ED',
                  border: '1px solid #FDBA74',
                  color: '#9A3412',
                  '& .MuiAlert-icon': { color: '#EA580C' },
                }}
              >
                No compulsory fee schedule has been set up for {lockedTermLabel || 'this term'} yet
                — check back once your school has set it up.
              </Alert>
            )}
            {lockedCompulsoryItems.length > 0 && (
              <FeeListCard
                id={`${idPrefix}-locked-compulsory`}
                icon={IconSchool}
                iconBg="#F1F5F9"
                iconColor="#64748B"
                title="Compulsory Fees"
                items={lockedCompulsoryItems}
                compulsory
                selected={selected}
                locked
                onLockedClick={onLockedClick}
                flush
              />
            )}
            {lockedCompulsoryItems.length > 0 && lockedOptionalItems.length > 0 && (
              <FeeSectionDivider />
            )}
            {lockedOptionalItems.length > 0 && (
              <FeeListCard
                id={`${idPrefix}-locked-optional`}
                icon={IconStack2}
                iconBg="#F1F5F9"
                iconColor="#64748B"
                headerBg="#EFF1F5"
                title="Optional Fees"
                items={lockedOptionalItems}
                selected={selected}
                locked
                onLockedClick={onLockedClick}
                flush
              />
            )}
          </>
        )}
      </Stack>
    </Card>
  );
};

export default LockedTermFeeTabs;
