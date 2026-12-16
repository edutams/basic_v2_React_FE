import React from 'react';
import { Box, useTheme, Paper, Typography, Skeleton, Button } from '@mui/material';
import { IconChartBar, IconWallet, IconArrowRight } from '@tabler/icons-react';

const schemeMap = [
  { bg: '#DBEAFE', color: '#2563EB' },
  { bg: '#DCFCE7', color: '#16A34A' },
  { bg: '#F3E8FF', color: '#9333EA' },
  { bg: '#FEF3C7', color: '#D97706' },
  { bg: '#FEE2E2', color: '#DC2626' },
];

const formatNaira = (value) =>
  `₦${Number(value ?? 0).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const Divider = ({ isDarkMode }) => (
  <Box
    sx={{
      width: '1px',
      height: 40,
      bgcolor: isDarkMode ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
    }}
  />
);

const CardIcon = ({ scheme, isDarkMode, icon: Icon = IconChartBar }) => (
  <Box
    sx={{
      width: 32,
      height: 32,
      borderRadius: '8px',
      bgcolor: isDarkMode ? 'rgba(255,255,255,0.08)' : scheme.bg,
      color: isDarkMode ? '#fff' : scheme.color,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    <Icon size={18} color="currentColor" />
  </Box>
);

const Badge = ({ scheme, isDarkMode, value }) => (
  <Box
    sx={{
      bgcolor: isDarkMode ? 'rgba(255,255,255,0.08)' : scheme.bg,
      borderRadius: '8px',
      px: 3,
      py: 1,
      display: 'inline-flex',
      alignItems: 'center',
      alignSelf: 'flex-start',
    }}
  >
    <Typography sx={{ fontSize: 20, fontWeight: 700, color: isDarkMode ? '#fff' : scheme.color }}>
      {value}
    </Typography>
  </Box>
);

const SplitRow = ({ left, right, isDarkMode }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    <Box>
      <Typography variant="body2" color="text.secondary">
        {left.label}
      </Typography>
      <Typography sx={{ fontSize: 15, fontWeight: 700 }} noWrap>
        {left.value}
      </Typography>
    </Box>

    <Divider isDarkMode={isDarkMode} />

    <Box sx={{ textAlign: 'right' }}>
      <Typography variant="body2" color="text.secondary">
        {right.label}
      </Typography>
      <Typography sx={{ fontSize: 15, fontWeight: 700 }} noWrap>
        {right.value}
      </Typography>
    </Box>
  </Box>
);

const MyCommissionStatCards = ({
  organizationName,
  wallet,
  subOrgs,
  schools,
  loading,
  onViewTransactions,
  onViewSubOrgs,
  onViewSchools,
  onSetupWallet,
}) => {
  const theme = useTheme();
  const isDarkMode = theme.palette.mode === 'dark';

  const s0 = schemeMap[0];
  const s1 = schemeMap[1];
  const s2 = schemeMap[2];
  const s3 = schemeMap[3];

  const cardSx = (clickable) => ({
    p: '10px',
    borderRadius: '14px',
    border: '1px solid',
    borderColor: isDarkMode ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
    bgcolor: isDarkMode ? theme.palette.background.paper : '#ffffff',
    boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    gap: 1,
    cursor: clickable ? 'pointer' : 'default',
    transition: 'transform 150ms ease, box-shadow 150ms ease, border-color 150ms ease',
    '&:hover': clickable
      ? {
          transform: 'translateY(-2px)',
          borderColor: '#94a3b8',
          boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
        }
      : undefined,
  });

  if (loading) {
    return (
      <Box sx={{ mb: 1.5 }}>
        <Box
          sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(4,1fr)' }, gap: 2 }}
        >
          {[0, 1, 2, 3].map((i) => (
            <Paper key={i} sx={cardSx(false)}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Skeleton variant="text" width="60%" height={28} />
                <Skeleton variant="rounded" width={32} height={32} sx={{ borderRadius: '8px' }} />
              </Box>

              <Skeleton
                variant="rounded"
                width="55%"
                height={36}
                sx={{ borderRadius: '8px', alignSelf: 'flex-start' }}
              />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                  <Skeleton variant="text" width={70} />
                  <Skeleton variant="text" width={50} height={22} />
                </Box>
                <Divider isDarkMode={isDarkMode} />
                <Box sx={{ textAlign: 'right' }}>
                  <Skeleton variant="text" width={70} sx={{ ml: 'auto' }} />
                  <Skeleton variant="text" width={50} height={22} sx={{ ml: 'auto' }} />
                </Box>
              </Box>
            </Paper>
          ))}
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ mb: 1.5 }}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(4,1fr)' },
          alignItems: 'stretch',
          gap: 2,
        }}
      >
        {/* Wallet Card — informational only, not clickable (except the
            "Set up wallet" prompt below, when there's no wallet yet). */}
        <Paper sx={cardSx(false)}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6" fontWeight={600} noWrap>
              {organizationName || 'My Partner'}
            </Typography>
            <CardIcon scheme={s0} isDarkMode={isDarkMode} icon={IconWallet} />
          </Box>

          <Badge scheme={s0} isDarkMode={isDarkMode} value={formatNaira(wallet?.myCommission)} />

          {wallet?.accountNumber || !onSetupWallet ? (
            <SplitRow
              isDarkMode={isDarkMode}
              left={{ label: 'Account Number', value: wallet?.accountNumber || '—' }}
              right={{ label: 'Bank', value: wallet?.bankName || '—' }}
            />
          ) : (
            <Button
              size="small"
              variant="outlined"
              endIcon={<IconArrowRight size={16} />}
              onClick={onSetupWallet}
              sx={{ alignSelf: 'flex-start', textTransform: 'none', fontWeight: 600 }}
            >
              Set up your wallet
            </Button>
          )}
        </Paper>

        {/* Total Transaction Card */}
        <Paper sx={cardSx(true)} onClick={onViewTransactions}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6" fontWeight={600}>
              Total Transaction
            </Typography>
            <CardIcon scheme={s1} isDarkMode={isDarkMode} />
          </Box>

          {/* The headline figure here is money (how much has moved through
              this ledger), not a transaction count — matches how SkoolPay's
              own wallet-transaction-details-analytics reports this
              (total_inflow/total_outflow/balance, no count field). Volume
              is still available as `wallet.totalTransactionVolume` if a
              count is ever needed elsewhere. */}
          <Badge
            scheme={s1}
            isDarkMode={isDarkMode}
            value={formatNaira(wallet?.totalTransactionValue)}
          />

          <SplitRow
            isDarkMode={isDarkMode}
            left={{ label: 'Inflow', value: formatNaira(wallet?.totalInflow) }}
            right={{ label: 'Outflow', value: formatNaira(wallet?.totalOutflow) }}
          />
        </Paper>

        {/* Total Sub Orgs Card */}
        <Paper sx={cardSx(true)} onClick={onViewSubOrgs}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6" fontWeight={600}>
              Total Sub Agents
            </Typography>
            <CardIcon scheme={s2} isDarkMode={isDarkMode} />
          </Box>

          <Badge scheme={s2} isDarkMode={isDarkMode} value={subOrgs?.total ?? 0} />

          <Typography variant="body2" color="text.secondary">
            {(subOrgs?.total ?? 0) === 1
              ? '1 agent is currently earning commission under you.'
              : `${subOrgs?.total ?? 0} agents are currently earning commission under you.`}
          </Typography>
        </Paper>

        {/* Total School Card */}
        <Paper sx={cardSx(true)} onClick={onViewSchools}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6" fontWeight={600}>
              Total School
            </Typography>
            <CardIcon scheme={s3} isDarkMode={isDarkMode} />
          </Box>

          <Badge scheme={s3} isDarkMode={isDarkMode} value={schools?.total ?? 0} />

          <SplitRow
            isDarkMode={isDarkMode}
            left={{ label: 'Primary', value: schools?.primary ?? 0 }}
            right={{ label: 'Secondary', value: schools?.secondary ?? 0 }}
          />
        </Paper>
      </Box>
    </Box>
  );
};

export default MyCommissionStatCards;
