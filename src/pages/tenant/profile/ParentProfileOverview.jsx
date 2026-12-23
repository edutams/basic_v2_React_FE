import React from 'react';
import {
  Box,
  Paper,
  Avatar,
  Typography,
  Chip,
  Grid,
  IconButton,
  Stack,
  Button,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import {
  IconArrowLeft,
  IconArrowRight,
  IconMail,
  IconPhone,
  IconSchool,
  IconId,
  IconGenderBigender,
  IconUsers,
  IconWallet,
  IconCash,
  IconReceipt,
  IconBuildingBank,
  IconBriefcase,
  IconChartBar,
  IconClipboardList,
  IconMedal,
  IconSparkles,
  IconCircleCheck,
  IconBulb,
} from '@tabler/icons-react';
import { encodeLinkParams } from '@/utils/scoreLinks';

/**
 * Design-only mock — mirrors LearnerProfileOverview's layout language
 * (identity sidebar, stat row, insight summary, trend chart, ledger,
 * breakdown grid, history table) adapted for a parent/guardian instead
 * of a learner. Populated with hard-coded dummy data so the design can
 * be reviewed before it's wired to a real endpoint.
 */
const DUMMY = {
  name: 'Chinedu Williams',
  avatar: '',
  parent_id: 'PAR-0987',
  relationship: 'Father',
  occupation: 'Civil Engineer',
  gender: 'male',
  phone: '0806 222 9981',
  email: 'chinedu.williams@gmail.com',
  is_active: true,
  wards: [
    { user_id: 'dummy-ward-1', name: 'Chiamaka Williams', admission_no: 'STU-2241', class_name: 'JSS2 Blue', relationship: 'Daughter', primary: true, outstanding: 0, total_paid: 185000 },
    { user_id: 'dummy-ward-2', name: 'Kelechi Williams', admission_no: 'STU-2298', class_name: 'Primary 5', relationship: 'Son', primary: false, outstanding: 15000, total_paid: 140000 },
  ],
  wallet: {
    balance: 42500,
    total_inflow: 420000,
    total_outflow: 377500,
    account_number: '9870932148',
    bank_name: 'Globus Bank',
    account_name: 'Chinedu Williams',
  },
  wallet_trend: [
    { week: 'Wk 1', pct: 60 },
    { week: 'Wk 2', pct: 40 },
    { week: 'Wk 3', pct: 90 },
    { week: 'Wk 4', pct: 30 },
    { week: 'Wk 5', pct: 70 },
    { week: 'Wk 6', pct: 50 },
  ],
  ledger: [
    { date: '2026-10-02', description: 'Wallet funding — bank transfer', debit: null, credit: 100000, balance: 100000 },
    { date: '2026-10-18', description: 'Tuition — Chiamaka Williams (JSS2 Blue)', debit: 85000, credit: null, balance: 15000 },
    { date: '2026-11-05', description: 'Wallet funding — bank transfer', debit: null, credit: 50000, balance: 65000 },
    { date: '2026-11-22', description: 'PTA Levy — Kelechi Williams (Primary 5)', debit: 22500, credit: null, balance: 42500 },
  ],
  payment_history: [
    { session: '2026/2027', term: 'First Term', ward: 'Chiamaka Williams', amount: 185000, status: 'Completed' },
    { session: '2026/2027', term: 'First Term', ward: 'Kelechi Williams', amount: 140000, status: 'Incomplete' },
  ],
};

const HUE = {
  blue: '#2563EB',
  green: '#16A34A',
  purple: '#7C3AED',
  red: '#DC2626',
  amber: '#D97706',
};

const money = (n) => `₦${Number(n || 0).toLocaleString('en-NG')}`;

const naira = (n, color) => (
  <Typography component="span" sx={{ fontWeight: 700, color, fontSize: 'inherit' }}>
    {n === null || n === undefined ? '–' : money(n)}
  </Typography>
);

const IdentityRow = ({ icon: Icon, label, value }) => (
  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ py: 0.6 }}>
    <Stack direction="row" alignItems="center" spacing={1}>
      <Icon size={16} color="#9CA3AF" />
      <Typography sx={{ fontSize: 12.5, color: '#6B7280', fontWeight: 500 }}>{label}</Typography>
    </Stack>
    <Typography sx={{ fontSize: 12.5, color: '#111827', fontWeight: 700 }}>{value ?? '—'}</Typography>
  </Stack>
);

const MiniStat = ({ label, value, color, icon: Icon, strike }) => (
  <Box
    sx={{
      bgcolor: `${color}14`,
      border: '1px solid',
      borderColor: `${color}33`,
      borderRadius: '10px',
      p: '10px 12px',
      display: 'flex',
      alignItems: 'center',
      gap: 1,
    }}
  >
    <Box
      sx={{
        width: 30,
        height: 30,
        borderRadius: '8px',
        bgcolor: `${color}22`,
        color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <Icon size={16} />
    </Box>
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ fontSize: 11.5, fontWeight: 700, color }}>{label}</Typography>
      <Typography sx={{ fontSize: 16, fontWeight: 800, color, textDecoration: strike ? 'line-through' : 'none' }}>
        {typeof value === 'number' ? money(value) : value}
      </Typography>
    </Box>
  </Box>
);

const CardHeader = ({ icon: Icon, color = HUE.purple, title, right }) => (
  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.75 }}>
    <Stack direction="row" alignItems="center" spacing={1}>
      <Box sx={{ color, display: 'flex' }}>
        <Icon size={19} />
      </Box>
      <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#111827' }}>{title}</Typography>
    </Stack>
    {right}
  </Stack>
);

const ViewLink = ({ children, onClick }) => (
  <Stack
    direction="row"
    alignItems="center"
    spacing={0.4}
    onClick={onClick}
    sx={{ cursor: onClick ? 'pointer' : 'default', color: HUE.purple, '&:hover': onClick ? { opacity: 0.75 } : undefined }}
  >
    <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: 'inherit' }}>{children}</Typography>
    <IconArrowRight size={14} />
  </Stack>
);

const SurfaceCard = ({ children, sx }) => (
  <Paper
    elevation={0}
    sx={{
      borderRadius: '14px',
      border: '1px solid',
      borderColor: '#E5E7EB',
      p: 2.25,
      height: '100%',
      boxSizing: 'border-box',
      ...sx,
    }}
  >
    {children}
  </Paper>
);

const STATUS_CHIP = {
  Completed: { bg: '#DCFCE7', color: '#166534' },
  Incomplete: { bg: '#FEF3C7', color: '#92400E' },
  Pending: { bg: '#FEE2E2', color: '#991B1B' },
};

const ParentProfileOverview = () => {
  const navigate = useNavigate();
  const d = DUMMY;

  const maxTrend = d.wallet_trend.length ? Math.max(...d.wallet_trend.map((w) => w.pct)) : 100;
  const totalPaidAllWards = d.wards.reduce((sum, w) => sum + (Number(w.total_paid) || 0), 0);
  const totalOutstandingAllWards = d.wards.reduce((sum, w) => sum + (Number(w.outstanding) || 0), 0);

  const insights = [
    `${d.wards.length} ward${d.wards.length === 1 ? '' : 's'} linked to this account.`,
    totalOutstandingAllWards > 0
      ? `${money(totalOutstandingAllWards)} outstanding across all wards.`
      : 'All wards are fully cleared for this term.',
    `Wallet balance currently at ${money(d.wallet.balance)}.`,
  ];
  const recommendations = [
    totalOutstandingAllWards > 0 ? 'Send a reminder about the outstanding balance.' : 'No action needed — account is in good standing.',
    'Encourage wallet top-ups ahead of next term to ease payment.',
  ];

  return (
    <Box>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2.5 }}>
        <IconButton onClick={() => navigate(-1)} size="small">
          <IconArrowLeft size={20} />
        </IconButton>
        <Typography sx={{ fontSize: 19, fontWeight: 800, color: '#111827' }}>Parent Profile – Overview</Typography>
      </Stack>

      <Grid container spacing={2}>
        {/* ───────────────────────── Left: identity sidebar ───────────────────────── */}
        <Grid size={{ xs: 12, md: 3.2 }}>
          <SurfaceCard sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Avatar src={d.avatar} sx={{ width: 64, height: 64, fontSize: 22, fontWeight: 700, bgcolor: HUE.green }}>
                {d.name?.charAt(0)}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontSize: 16, fontWeight: 800, color: '#111827' }}>{d.name}</Typography>
                <Stack direction="row" spacing={0.75} sx={{ mt: 0.6 }} flexWrap="wrap" useFlexGap>
                  <Chip
                    size="small"
                    label="Parent / Guardian"
                    sx={{ height: 20, fontSize: 10.5, fontWeight: 700, bgcolor: '#DCFCE7', color: '#166534' }}
                  />
                  <Chip
                    size="small"
                    label={d.is_active ? 'Active' : 'Inactive'}
                    sx={{
                      height: 20,
                      fontSize: 10.5,
                      fontWeight: 700,
                      bgcolor: d.is_active ? '#DCFCE7' : '#FEE2E2',
                      color: d.is_active ? '#166534' : '#991B1B',
                    }}
                  />
                </Stack>
              </Box>
            </Stack>

            <Box>
              <IdentityRow icon={IconId} label="Parent ID" value={d.parent_id} />
              <IdentityRow icon={IconBriefcase} label="Occupation" value={d.occupation} />
              <IdentityRow icon={IconGenderBigender} label="Gender" value={d.gender ? d.gender.charAt(0).toUpperCase() + d.gender.slice(1) : null} />
              <IdentityRow icon={IconPhone} label="Phone" value={d.phone} />
              <IdentityRow icon={IconMail} label="Email" value={d.email} />
            </Box>

            <Box>
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                sx={{ bgcolor: '#F0FDF4', borderRadius: '8px', px: 1.25, py: 0.75, mb: 1.25 }}
              >
                <IconSchool size={16} color={HUE.green} />
                <Typography sx={{ fontSize: 13, fontWeight: 800, color: '#166534' }}>Linked Wards</Typography>
              </Stack>

              {d.wards.length === 0 ? (
                <Typography sx={{ fontSize: 12, color: '#9CA3AF' }}>No wards linked yet.</Typography>
              ) : (
                <Stack spacing={1.25}>
                  {d.wards.map((w) => (
                    <Box
                      key={w.user_id}
                      onClick={() => navigate(`/profile/learner?t=${encodeLinkParams({ id: w.user_id })}`)}
                      sx={{ cursor: 'pointer', '&:hover': { opacity: 0.8 } }}
                    >
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Avatar sx={{ width: 30, height: 30, fontSize: 12, fontWeight: 700 }}>{w.name?.charAt(0)}</Avatar>
                        <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#111827' }} noWrap>
                          {w.name}
                        </Typography>
                      </Stack>
                      <Stack direction="row" spacing={0.6} sx={{ mt: 0.5, ml: '38px' }} flexWrap="wrap" useFlexGap>
                        {w.relationship && (
                          <Chip
                            size="small"
                            label={w.relationship}
                            sx={{ height: 18, fontSize: 10, fontWeight: 700, bgcolor: '#DBEAFE', color: '#1D4ED8' }}
                          />
                        )}
                        {w.primary && (
                          <Chip
                            size="small"
                            label="Primary Ward"
                            sx={{ height: 18, fontSize: 10, fontWeight: 700, bgcolor: '#DCFCE7', color: '#166534' }}
                          />
                        )}
                      </Stack>
                      <Typography sx={{ fontSize: 12, color: '#374151', mt: 0.5, ml: '38px' }}>
                        {w.admission_no} · {w.class_name}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>

            <Button
              variant="outlined"
              startIcon={<IconWallet size={16} />}
              sx={{
                borderRadius: '10px',
                textTransform: 'none',
                fontWeight: 700,
                fontSize: 13,
                borderColor: HUE.green,
                color: HUE.green,
                '&:hover': { borderColor: HUE.green, bgcolor: '#F0FDF4' },
              }}
            >
              Fund Wallet
            </Button>

            <Stack spacing={1}>
              <MiniStat label="Wards Linked" value={d.wards.length} color={HUE.purple} icon={IconUsers} />
              <MiniStat label="Total Paid (All Wards)" value={totalPaidAllWards} color={HUE.green} icon={IconCash} />
              <MiniStat
                label="Outstanding (All Wards)"
                value={totalOutstandingAllWards}
                color={totalOutstandingAllWards > 0 ? HUE.red : HUE.green}
                icon={IconClipboardList}
                strike={totalOutstandingAllWards === 0}
              />
              <Box
                sx={{
                  bgcolor: `${HUE.blue}14`,
                  border: '1px solid',
                  borderColor: `${HUE.blue}33`,
                  borderRadius: '10px',
                  p: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                }}
              >
                <Box
                  sx={{
                    width: 30,
                    height: 30,
                    borderRadius: '8px',
                    bgcolor: `${HUE.blue}22`,
                    color: HUE.blue,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <IconWallet size={16} />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: HUE.blue }}>Wallet Balance</Typography>
                  <Typography sx={{ fontSize: 16, fontWeight: 800, color: HUE.blue }}>{money(d.wallet.balance)}</Typography>
                </Box>
              </Box>
            </Stack>
          </SurfaceCard>
        </Grid>

        {/* ───────────────────────── Right column ───────────────────────── */}
        <Grid size={{ xs: 12, md: 8.8 }}>
          <Grid container spacing={1.5}>
            {/* Top stat row */}
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <SurfaceCard sx={{ p: 1.75 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Box sx={{ color: HUE.purple, display: 'flex' }}>
                    <IconUsers size={18} />
                  </Box>
                  <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: '#6B7280' }}>Wards Linked</Typography>
                </Stack>
                <Typography sx={{ fontSize: 22, fontWeight: 800, color: '#111827', mt: 0.75 }}>{d.wards.length}</Typography>
              </SurfaceCard>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <SurfaceCard sx={{ p: 1.75 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Box sx={{ color: HUE.blue, display: 'flex' }}>
                    <IconWallet size={18} />
                  </Box>
                  <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: '#6B7280' }}>Wallet Balance</Typography>
                </Stack>
                <Typography sx={{ fontSize: 22, fontWeight: 800, color: '#111827', mt: 0.75 }}>{money(d.wallet.balance)}</Typography>
              </SurfaceCard>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <SurfaceCard sx={{ p: 1.75 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Box sx={{ color: HUE.green, display: 'flex' }}>
                    <IconCash size={18} />
                  </Box>
                  <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: '#6B7280' }}>Total Paid (All Wards)</Typography>
                </Stack>
                <Typography sx={{ fontSize: 22, fontWeight: 800, color: '#111827', mt: 0.75 }}>{money(totalPaidAllWards)}</Typography>
              </SurfaceCard>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <SurfaceCard sx={{ p: 1.75 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Box sx={{ color: totalOutstandingAllWards > 0 ? HUE.red : HUE.green, display: 'flex' }}>
                    <IconClipboardList size={18} />
                  </Box>
                  <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: '#6B7280' }}>Outstanding (All Wards)</Typography>
                </Stack>
                <Typography
                  sx={{ fontSize: 22, fontWeight: 800, color: totalOutstandingAllWards > 0 ? HUE.red : HUE.green, mt: 0.75 }}
                >
                  {money(totalOutstandingAllWards)}
                </Typography>
              </SurfaceCard>
            </Grid>

            {/* Wards Overview + Payment Insight */}
            <Grid size={{ xs: 12, md: 5 }}>
              <SurfaceCard>
                <CardHeader
                  icon={IconMedal}
                  color={HUE.amber}
                  title="Wards Overview"
                  right={
                    <Select size="small" value="current" sx={{ fontSize: 12, height: 30, '& .MuiSelect-select': { py: 0.5, px: 1.25 } }}>
                      <MenuItem value="current" sx={{ fontSize: 12 }}>
                        Current Term
                      </MenuItem>
                    </Select>
                  }
                />
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        {['Ward', 'Class', 'Outstanding'].map((h) => (
                          <TableCell key={h} sx={{ fontSize: 11, fontWeight: 700, color: '#6B7280', px: 0.75 }}>
                            {h}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {d.wards.map((w) => (
                        <TableRow key={w.user_id}>
                          <TableCell sx={{ fontSize: 12.5, fontWeight: 600, px: 0.75 }}>{w.name}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{w.class_name}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, fontWeight: 700, px: 0.75, color: w.outstanding > 0 ? HUE.red : HUE.green }}>
                            {money(w.outstanding)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
                <Box sx={{ mt: 1.5 }}>
                  <ViewLink>View All Wards</ViewLink>
                </Box>
              </SurfaceCard>
            </Grid>

            <Grid size={{ xs: 12, md: 7 }}>
              <SurfaceCard sx={{ background: 'linear-gradient(135deg, #F0FDF4 0%, #ECFDF5 100%)', borderColor: '#BBF7D0' }}>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.75 }}>
                  <IconSparkles size={19} color={HUE.green} />
                  <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#111827' }}>Payment Insight Summary</Typography>
                </Stack>

                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <Box sx={{ bgcolor: '#fff', borderRadius: '10px', p: 1.5, height: '100%' }}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box
                          sx={{
                            width: 30,
                            height: 30,
                            borderRadius: '50%',
                            bgcolor: totalOutstandingAllWards > 0 ? `${HUE.amber}22` : `${HUE.green}22`,
                            color: totalOutstandingAllWards > 0 ? HUE.amber : HUE.green,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <IconCircleCheck size={16} />
                        </Box>
                        <Typography sx={{ fontSize: 11, color: '#6B7280', fontWeight: 600 }}>Payment Standing</Typography>
                      </Stack>
                      <Typography
                        sx={{ fontSize: 15, fontWeight: 800, color: totalOutstandingAllWards > 0 ? HUE.amber : HUE.green, mt: 1 }}
                      >
                        {totalOutstandingAllWards > 0 ? 'Partial Balance' : 'Fully Cleared'}
                      </Typography>
                    </Box>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <Box sx={{ p: 0.5 }}>
                      <Typography sx={{ fontSize: 12, fontWeight: 800, color: '#111827', mb: 1 }}>Key Insights</Typography>
                      <Stack spacing={0.9}>
                        {insights.map((t) => (
                          <Stack direction="row" spacing={0.6} alignItems="flex-start" key={t}>
                            <Box sx={{ color: HUE.green, mt: '1px' }}>
                              <IconCircleCheck size={13} />
                            </Box>
                            <Typography sx={{ fontSize: 11.5, color: '#374151', lineHeight: 1.35 }}>{t}</Typography>
                          </Stack>
                        ))}
                      </Stack>
                    </Box>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <Box sx={{ bgcolor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '10px', p: 1.5 }}>
                      <Stack direction="row" spacing={0.6} alignItems="center" sx={{ mb: 1 }}>
                        <IconBulb size={15} color={HUE.amber} />
                        <Typography sx={{ fontSize: 12, fontWeight: 800, color: '#92400E' }}>Recommendations</Typography>
                      </Stack>
                      <Stack spacing={0.6} component="ul" sx={{ pl: 2, m: 0 }}>
                        {recommendations.map((t) => (
                          <Typography key={t} component="li" sx={{ fontSize: 11.5, color: '#78350F', lineHeight: 1.35 }}>
                            {t}
                          </Typography>
                        ))}
                      </Stack>
                    </Box>
                  </Grid>
                </Grid>
              </SurfaceCard>
            </Grid>

            {/* Wallet Activity Trend + Wallet Ledger */}
            <Grid size={{ xs: 12, md: 5 }}>
              <SurfaceCard>
                <CardHeader
                  icon={IconChartBar}
                  color={HUE.blue}
                  title="Wallet Activity (This Term)"
                  right={
                    <Chip
                      size="small"
                      label={money(d.wallet.total_inflow)}
                      sx={{ height: 22, fontSize: 11.5, fontWeight: 800, bgcolor: '#DCFCE7', color: HUE.green }}
                    />
                  }
                />
                <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1, height: 110, px: 0.5 }}>
                  {d.wallet_trend.map((w) => (
                    <Box key={w.week} sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <Typography sx={{ fontSize: 10.5, fontWeight: 700, color: '#374151', mb: 0.5 }}>{w.pct}%</Typography>
                      <Box
                        sx={{
                          width: '100%',
                          maxWidth: 28,
                          height: `${(w.pct / maxTrend) * 70}px`,
                          borderRadius: '4px',
                          bgcolor: HUE.blue,
                        }}
                      />
                      <Typography sx={{ fontSize: 10.5, color: '#9CA3AF', mt: 0.5, fontWeight: 600 }}>{w.week}</Typography>
                    </Box>
                  ))}
                </Box>
              </SurfaceCard>
            </Grid>

            <Grid size={{ xs: 12, md: 7 }}>
              <SurfaceCard>
                <CardHeader icon={IconClipboardList} color={HUE.purple} title="Wallet Ledger" right={<ViewLink>View Full Ledger</ViewLink>} />
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        {['Date', 'Description', 'Debit (₦)', 'Credit (₦)', 'Balance (₦)'].map((h) => (
                          <TableCell key={h} sx={{ fontSize: 11, fontWeight: 700, color: '#6B7280', px: 0.75 }}>
                            {h}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {d.ledger.map((row, i) => (
                        <TableRow key={`${row.date}-${i}`}>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>
                            {new Date(row.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </TableCell>
                          <TableCell sx={{ fontSize: 12.5, fontWeight: 600, px: 0.75 }}>{row.description}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{row.debit ? naira(row.debit, HUE.red) : '–'}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{row.credit ? naira(row.credit, HUE.green) : '–'}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, fontWeight: 700, px: 0.75 }}>{Number(row.balance).toLocaleString('en-NG')}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
                <Stack direction="row" spacing={1.25} sx={{ mt: 1.75 }}>
                  <Button
                    variant="outlined"
                    startIcon={<IconBuildingBank size={16} />}
                    sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700, fontSize: 12.5, borderColor: '#D1D5DB', color: '#374151' }}
                  >
                    {d.wallet.account_number} ({d.wallet.bank_name})
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<IconWallet size={16} />}
                    sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700, fontSize: 12.5, bgcolor: HUE.green, '&:hover': { bgcolor: '#15803D' } }}
                  >
                    Fund Wallet
                  </Button>
                </Stack>
              </SurfaceCard>
            </Grid>

            {/* Ward Payment Breakdown + Payment History */}
            <Grid size={{ xs: 12, md: 5 }}>
              <SurfaceCard>
                <CardHeader
                  icon={IconReceipt}
                  color={HUE.blue}
                  title="Ward Payment Breakdown"
                  right={
                    <Chip
                      size="small"
                      label={`${d.wards.length} Wards`}
                      sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: '#DBEAFE', color: HUE.blue }}
                    />
                  }
                />
                <Stack spacing={1}>
                  {d.wards.map((w) => (
                    <Stack key={w.user_id} direction="row" spacing={0.75} alignItems="center" justifyContent="space-between" sx={{ py: 0.5 }}>
                      <Stack direction="row" spacing={0.75} alignItems="center">
                        <IconCircleCheck size={15} color={w.outstanding > 0 ? HUE.amber : HUE.green} />
                        <Typography sx={{ fontSize: 12.5, color: '#374151', fontWeight: 500 }}>{w.name}</Typography>
                      </Stack>
                      <Chip
                        size="small"
                        label={w.outstanding > 0 ? `${money(w.outstanding)} owing` : 'Cleared'}
                        sx={{
                          height: 20,
                          fontSize: 10.5,
                          fontWeight: 700,
                          bgcolor: w.outstanding > 0 ? '#FEF3C7' : '#DCFCE7',
                          color: w.outstanding > 0 ? '#92400E' : '#166534',
                        }}
                      />
                    </Stack>
                  ))}
                </Stack>
              </SurfaceCard>
            </Grid>

            <Grid size={{ xs: 12, md: 7 }}>
              <SurfaceCard>
                <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ mb: 0.5 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <IconSchool size={19} color={HUE.amber} />
                    <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#111827' }}>Payment History</Typography>
                  </Stack>
                </Stack>
                <Typography sx={{ fontSize: 11.5, color: '#9CA3AF', mb: 1.5 }}>
                  Payments made across all wards this session.
                </Typography>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        {['S/N', 'Session', 'Term', 'Ward', 'Amount', 'Status', 'Action'].map((h) => (
                          <TableCell key={h} sx={{ fontSize: 11, fontWeight: 700, color: '#6B7280', px: 0.75 }}>
                            {h}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {d.payment_history.map((row, i) => (
                        <TableRow key={`${row.session}-${row.ward}`}>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{i + 1}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{row.session}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{row.term}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, fontWeight: 600, px: 0.75 }}>{row.ward}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{money(row.amount)}</TableCell>
                          <TableCell sx={{ px: 0.75 }}>
                            <Chip
                              size="small"
                              label={row.status}
                              sx={{
                                height: 20,
                                fontSize: 10.5,
                                fontWeight: 700,
                                bgcolor: STATUS_CHIP[row.status]?.bg || '#F1F5F9',
                                color: STATUS_CHIP[row.status]?.color || '#475569',
                              }}
                            />
                          </TableCell>
                          <TableCell sx={{ px: 0.75 }}>
                            <ViewLink>View Receipt</ViewLink>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </SurfaceCard>
            </Grid>
          </Grid>
        </Grid>
      </Grid>
    </Box>
  );
};

export default ParentProfileOverview;
