import React from 'react';
import {
  Box,
  Paper,
  Avatar,
  Typography,
  Chip,
  Grid,
  IconButton,
  Divider,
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
  useTheme,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import {
  IconArrowLeft,
  IconArrowRight,
  IconMail,
  IconPhone,
  IconSchool,
  IconCake,
  IconId,
  IconGenderBigender,
  IconUsers,
  IconMessageCircle,
  IconCash,
  IconCreditCard,
  IconChartBar,
  IconCalendarCheck,
  IconLayersSubtract,
  IconMedal,
  IconSparkles,
  IconCircleCheck,
  IconBulb,
  IconClipboardList,
  IconBook2,
} from '@tabler/icons-react';
import StatCard from '@/components/shared/StatCard';

const HUE = {
  blue: '#2563EB',
  green: '#16A34A',
  purple: '#7C3AED',
  red: '#DC2626',
  amber: '#D97706',
};

// ─────────────────────────── static demo fixture ───────────────────────────
// Replicates the CEO-supplied design 1:1 with placeholder data. No API calls
// yet — wiring this up to the real learner is a deliberate follow-up step.
const DEMO = {
  name: 'Opeyemi KASALI',
  admission_no: 'TAS/JS1/0264',
  class_name: 'JS 1 Blue',
  gender: 'Male',
  dob: '14 Mar 2012 (13 yrs)',
  guardians: [
    {
      name: 'Mr. Rasheed KASALI',
      relationship: 'Father',
      primary: true,
      phone: '0803 456 7890',
      email: 'rasheed.kasali@gmail.com',
    },
    {
      name: 'Mrs. Titi KASALI',
      relationship: 'Mother',
      primary: false,
      phone: '0806 234 5678',
      email: 'titi.kasali@gmail.com',
    },
  ],
  total_fees: 62750,
  total_paid: 62750,
  outstanding: 0,
  attendance_pct: 96,
  results: [
    { subject: 'English Language', ca: 27, exam: 61, total: 88, grade: 'A1' },
    { subject: 'Mathematics', ca: 26, exam: 57, total: 83, grade: 'A1' },
    { subject: 'Basic Science', ca: 24, exam: 55, total: 79, grade: 'B2' },
  ],
  attendance_trend: [
    { week: 'W1', pct: 100 },
    { week: 'W2', pct: 95 },
    { week: 'W3', pct: 96 },
    { week: 'W4', pct: 96 },
    { week: 'W5', pct: 94 },
    { week: 'W6', pct: 97 },
    { week: 'W7', pct: 96 },
  ],
  subjects: [
    'English Language',
    'Mathematics',
    'Basic Science',
    'Social Studies',
    'ICT',
    'Agric. Science',
    'Yoruba Language',
    'Civic Education',
    'Creative Arts',
  ],
  ledger: [
    { date: '05 Jan 2027', description: 'School Fee (2nd Term)', debit: 57250, credit: null, balance: 57250 },
    { date: '08 Jan 2027', description: 'Sport Fees', debit: 2000, credit: null, balance: 59250 },
    { date: '10 Jan 2027', description: 'Payment (Online)', debit: null, credit: 59250, balance: 0 },
  ],
  class_history: [
    { session: '2026/2027', term: 'Second Term', class_name: 'JS 1 Blue', status: 'Current' },
    { session: '2025/2026', term: 'Second Term', class_name: 'JSS 2 Blue', status: 'Completed' },
    { session: '2025/2026', term: 'First Term', class_name: 'JSS 2 Blue', status: 'Completed' },
    { session: '2024/2025', term: 'Third Term', class_name: 'JSS 1 Blue', status: 'Completed' },
    { session: '2024/2025', term: 'Second Term', class_name: 'JSS 1 Blue', status: 'Completed' },
    { session: '2024/2025', term: 'First Term', class_name: 'JSS 1 Blue', status: 'Completed' },
  ],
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
    <Typography sx={{ fontSize: 12.5, color: '#111827', fontWeight: 700 }}>{value}</Typography>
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
      <Typography
        sx={{
          fontSize: 16,
          fontWeight: 800,
          color,
          textDecoration: strike ? 'line-through' : 'none',
          textDecorationThickness: '2px',
        }}
      >
        {money(value)}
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
    sx={{ cursor: 'pointer', color: HUE.purple, '&:hover': { opacity: 0.75 } }}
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
  Current: { bg: '#DBEAFE', color: '#1D4ED8' },
  Completed: { bg: '#DCFCE7', color: '#166534' },
};

const LearnerProfileOverview = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const d = DEMO;
  const maxAttendance = Math.max(...d.attendance_trend.map((w) => w.pct));

  return (
    <Box>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2.5 }}>
        <IconButton onClick={() => navigate(-1)} size="small">
          <IconArrowLeft size={20} />
        </IconButton>
        <Typography sx={{ fontSize: 19, fontWeight: 800, color: '#111827' }}>
          Learner Profile – Overview
        </Typography>
      </Stack>

      <Grid container spacing={2}>
        {/* ───────────────────────── Left: identity sidebar ───────────────────────── */}
        <Grid size={{ xs: 12, md: 3.2 }}>
          <SurfaceCard sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Avatar sx={{ width: 64, height: 64, fontSize: 22, fontWeight: 700, bgcolor: HUE.purple }}>
                {d.name.charAt(0)}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontSize: 16, fontWeight: 800, color: '#111827' }}>{d.name}</Typography>
                <Stack direction="row" spacing={0.75} sx={{ mt: 0.6 }}>
                  <Chip
                    size="small"
                    label="Learner"
                    sx={{ height: 20, fontSize: 10.5, fontWeight: 700, bgcolor: '#DBEAFE', color: '#1D4ED8' }}
                  />
                  <Chip
                    size="small"
                    label="Active"
                    sx={{ height: 20, fontSize: 10.5, fontWeight: 700, bgcolor: '#DCFCE7', color: '#166534' }}
                  />
                </Stack>
              </Box>
            </Stack>

            <Box>
              <IdentityRow icon={IconId} label="Admission No." value={d.admission_no} />
              <IdentityRow icon={IconSchool} label="Class" value={d.class_name} />
              <IdentityRow icon={IconGenderBigender} label="Gender" value={d.gender} />
              <IdentityRow icon={IconCake} label="Date of Birth" value={d.dob} />
            </Box>

            <Box>
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                sx={{ bgcolor: '#F5F3FF', borderRadius: '8px', px: 1.25, py: 0.75, mb: 1.25 }}
              >
                <IconUsers size={16} color={HUE.purple} />
                <Typography sx={{ fontSize: 13, fontWeight: 800, color: '#4C1D95' }}>
                  Parent / Guardian
                </Typography>
              </Stack>

              <Stack spacing={1.25}>
                {d.guardians.map((g) => (
                  <Box key={g.name}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Avatar sx={{ width: 30, height: 30, fontSize: 12, fontWeight: 700 }}>
                        {g.name.replace(/^(Mr\.|Mrs\.)\s*/, '').charAt(0)}
                      </Avatar>
                      <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#111827' }} noWrap>
                        {g.name}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={0.6} sx={{ mt: 0.5, ml: '38px' }}>
                      <Chip
                        size="small"
                        label={g.relationship}
                        sx={{ height: 18, fontSize: 10, fontWeight: 700, bgcolor: '#DBEAFE', color: '#1D4ED8' }}
                      />
                      {g.primary && (
                        <Chip
                          size="small"
                          label="Primary Contact"
                          sx={{ height: 18, fontSize: 10, fontWeight: 700, bgcolor: '#DCFCE7', color: '#166534' }}
                        />
                      )}
                    </Stack>
                    <Stack spacing={0.25} sx={{ mt: 0.5, ml: '38px' }}>
                      <Stack direction="row" spacing={0.75} alignItems="center">
                        <IconPhone size={13} color="#9CA3AF" />
                        <Typography sx={{ fontSize: 12, color: '#374151' }}>{g.phone}</Typography>
                      </Stack>
                      <Stack direction="row" spacing={0.75} alignItems="center">
                        <IconMail size={13} color="#9CA3AF" />
                        <Typography sx={{ fontSize: 12, color: '#374151' }} noWrap>
                          {g.email}
                        </Typography>
                      </Stack>
                    </Stack>
                  </Box>
                ))}
              </Stack>
            </Box>

            <Button
              variant="outlined"
              startIcon={<IconMessageCircle size={16} />}
              sx={{
                borderRadius: '10px',
                textTransform: 'none',
                fontWeight: 700,
                fontSize: 13,
                borderColor: HUE.purple,
                color: HUE.purple,
                '&:hover': { borderColor: HUE.purple, bgcolor: '#F5F3FF' },
              }}
            >
              Message Parent
            </Button>

            <Stack spacing={1}>
              <MiniStat label="Total Fees" value={d.total_fees} color={HUE.green} icon={IconCreditCard} />
              <MiniStat label="Total Paid" value={d.total_paid} color={HUE.green} icon={IconCash} />
              <MiniStat
                label="Outstanding"
                value={d.outstanding}
                color={HUE.green}
                icon={IconClipboardList}
                strike={d.outstanding === 0}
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
                  <IconCalendarCheck size={16} />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: HUE.blue }}>Attendance</Typography>
                  <Typography sx={{ fontSize: 16, fontWeight: 800, color: HUE.blue }}>
                    {d.attendance_pct}%
                  </Typography>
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
              <StatCard
                align="left"
                icon={IconChartBar}
                colorIndex={2}
                label="Academic Performance"
                subtitle="CGPA (Current Term)"
                count="3.62 / 4.00"
                countFontSize={22}
                reserveProgressRow={false}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <StatCard
                align="left"
                icon={IconCalendarCheck}
                colorIndex={1}
                label="Attendance"
                subtitle="This Term"
                count="96%"
                countFontSize={22}
                reserveProgressRow={false}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <StatCard
                align="left"
                icon={IconCreditCard}
                colorIndex={0}
                label="Fees Status"
                subtitle="Outstanding"
                count="₦0"
                countFontSize={22}
                valueColor="#111827"
                reserveProgressRow={false}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <StatCard
                align="left"
                icon={IconLayersSubtract}
                colorIndex={2}
                label="Subjects"
                subtitle="Registered"
                count="9"
                countFontSize={22}
                reserveProgressRow={false}
              />
            </Grid>

            {/* Recent Result + Intelligence Insight */}
            <Grid size={{ xs: 12, md: 5 }}>
              <SurfaceCard>
                <CardHeader
                  icon={IconMedal}
                  color={HUE.amber}
                  title="Recent Result"
                  right={
                    <Select
                      size="small"
                      value="current"
                      sx={{
                        fontSize: 12,
                        height: 30,
                        '& .MuiSelect-select': { py: 0.5, px: 1.25 },
                      }}
                    >
                      <MenuItem value="current" sx={{ fontSize: 12 }}>
                        Second Term, 2026/2027
                      </MenuItem>
                    </Select>
                  }
                />
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        {['Subject', 'CA (30)', 'Exam (70)', 'Total (100)', 'Grade'].map((h) => (
                          <TableCell key={h} sx={{ fontSize: 11, fontWeight: 700, color: '#6B7280', px: 0.75 }}>
                            {h}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {d.results.map((r) => (
                        <TableRow key={r.subject}>
                          <TableCell sx={{ fontSize: 12.5, fontWeight: 600, px: 0.75 }}>{r.subject}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{r.ca}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{r.exam}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, fontWeight: 700, px: 0.75 }}>{r.total}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, fontWeight: 700, px: 0.75, color: HUE.green }}>
                            {r.grade}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
                <Box sx={{ mt: 1.5 }}>
                  <ViewLink>View Full Result</ViewLink>
                </Box>
              </SurfaceCard>
            </Grid>

            <Grid size={{ xs: 12, md: 7 }}>
              <SurfaceCard
                sx={{
                  background: 'linear-gradient(135deg, #FAF5FF 0%, #F5F3FF 100%)',
                  borderColor: '#E9D5FF',
                }}
              >
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.75 }}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <IconSparkles size={19} color={HUE.purple} />
                    <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#111827' }}>
                      Intelligence Insight
                    </Typography>
                  </Stack>
                  <Chip
                    size="small"
                    label="AI"
                    sx={{ height: 20, fontSize: 10.5, fontWeight: 800, bgcolor: HUE.purple, color: '#fff' }}
                  />
                </Stack>

                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <Box
                      sx={{
                        bgcolor: '#fff',
                        borderRadius: '10px',
                        p: 1.5,
                        height: '100%',
                      }}
                    >
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box
                          sx={{
                            width: 30,
                            height: 30,
                            borderRadius: '50%',
                            bgcolor: '#DCFCE7',
                            color: HUE.green,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <IconCircleCheck size={16} />
                        </Box>
                        <Typography sx={{ fontSize: 11, color: '#6B7280', fontWeight: 600 }}>
                          Overall Performance
                        </Typography>
                      </Stack>
                      <Typography sx={{ fontSize: 15, fontWeight: 800, color: HUE.green, mt: 1 }}>
                        Very Good
                      </Typography>
                      <Divider sx={{ my: 1 }} />
                      <Typography sx={{ fontSize: 11, color: '#6B7280', fontWeight: 600 }}>Trend</Typography>
                      <Typography sx={{ fontSize: 13, fontWeight: 800, color: HUE.green }}>↑ +0.18</Typography>
                      <Typography sx={{ fontSize: 10.5, color: '#9CA3AF' }}>(vs First Term: 3.44)</Typography>
                    </Box>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <Box sx={{ p: 0.5 }}>
                      <Typography sx={{ fontSize: 12, fontWeight: 800, color: '#111827', mb: 1 }}>
                        Key Insights
                      </Typography>
                      <Stack spacing={0.9}>
                        {[
                          'Consistent performance with CGPA of 3.62.',
                          'Strong in English Language and Mathematics.',
                          'Can improve in Basic Science (79%).',
                          'Excellent attendance (96%).',
                        ].map((t, i) => (
                          <Stack direction="row" spacing={0.6} alignItems="flex-start" key={t}>
                            <Box sx={{ color: i === 2 ? HUE.amber : HUE.green, mt: '1px' }}>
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
                        <Typography sx={{ fontSize: 12, fontWeight: 800, color: '#92400E' }}>
                          Recommendations
                        </Typography>
                      </Stack>
                      <Stack spacing={0.6} component="ul" sx={{ pl: 2, m: 0 }}>
                        {[
                          'Provide extra practice in Basic Science.',
                          'Maintain high attendance.',
                          'Consider enrichment activities to sustain excellent performance.',
                        ].map((t) => (
                          <Typography
                            key={t}
                            component="li"
                            sx={{ fontSize: 11.5, color: '#78350F', lineHeight: 1.35 }}
                          >
                            {t}
                          </Typography>
                        ))}
                      </Stack>
                    </Box>
                  </Grid>
                </Grid>
              </SurfaceCard>
            </Grid>

            {/* Attendance Trend + Financial Ledger */}
            <Grid size={{ xs: 12, md: 5 }}>
              <SurfaceCard>
                <CardHeader
                  icon={IconChartBar}
                  color={HUE.blue}
                  title="Attendance Trend (This Term)"
                  right={
                    <Chip
                      size="small"
                      label="96%"
                      sx={{ height: 22, fontSize: 11.5, fontWeight: 800, bgcolor: '#DCFCE7', color: HUE.green }}
                    />
                  }
                />
                <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1, height: 110, px: 0.5 }}>
                  {d.attendance_trend.map((w) => (
                    <Box key={w.week} sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <Typography sx={{ fontSize: 10.5, fontWeight: 700, color: '#374151', mb: 0.5 }}>
                        {w.pct}%
                      </Typography>
                      <Box
                        sx={{
                          width: '100%',
                          maxWidth: 28,
                          height: `${(w.pct / maxAttendance) * 70}px`,
                          borderRadius: '4px',
                          bgcolor: w.pct < 95 ? '#FBBF24' : HUE.green,
                        }}
                      />
                      <Typography sx={{ fontSize: 10.5, color: '#9CA3AF', mt: 0.5, fontWeight: 600 }}>
                        {w.week}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </SurfaceCard>
            </Grid>

            <Grid size={{ xs: 12, md: 7 }}>
              <SurfaceCard>
                <CardHeader
                  icon={IconClipboardList}
                  color={HUE.purple}
                  title="Financial Ledger"
                  right={<ViewLink>View Full Ledger</ViewLink>}
                />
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
                      {d.ledger.map((row) => (
                        <TableRow key={row.date + row.description}>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{row.date}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, fontWeight: 600, px: 0.75 }}>{row.description}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>
                            {row.debit ? naira(row.debit, HUE.red) : '–'}
                          </TableCell>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>
                            {row.credit ? naira(row.credit, HUE.green) : '–'}
                          </TableCell>
                          <TableCell sx={{ fontSize: 12.5, fontWeight: 700, px: 0.75 }}>
                            {Number(row.balance).toLocaleString('en-NG')}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
                <Stack direction="row" spacing={1.25} sx={{ mt: 1.75 }}>
                  <Button
                    variant="outlined"
                    startIcon={<IconCash size={16} />}
                    sx={{
                      borderRadius: '10px',
                      textTransform: 'none',
                      fontWeight: 700,
                      fontSize: 12.5,
                      borderColor: '#D1D5DB',
                      color: '#374151',
                    }}
                  >
                    Post Cash
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<IconCreditCard size={16} />}
                    sx={{
                      borderRadius: '10px',
                      textTransform: 'none',
                      fontWeight: 700,
                      fontSize: 12.5,
                      bgcolor: HUE.green,
                      '&:hover': { bgcolor: '#15803D' },
                    }}
                  >
                    Make Online Payment
                  </Button>
                </Stack>
              </SurfaceCard>
            </Grid>

            {/* Subject Registration + Class History */}
            <Grid size={{ xs: 12, md: 5 }}>
              <SurfaceCard>
                <CardHeader
                  icon={IconBook2}
                  color={HUE.blue}
                  title="Subject Registration"
                  right={
                    <Chip
                      size="small"
                      label={`${d.subjects.length} Subjects Registered`}
                      sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: '#DBEAFE', color: HUE.blue }}
                    />
                  }
                />
                <Grid container spacing={0.5}>
                  {d.subjects.map((s) => (
                    <Grid size={{ xs: 6 }} key={s}>
                      <Stack direction="row" spacing={0.75} alignItems="center" sx={{ py: 0.5 }}>
                        <IconCircleCheck size={15} color={HUE.green} />
                        <Typography sx={{ fontSize: 12.5, color: '#374151', fontWeight: 500 }}>{s}</Typography>
                      </Stack>
                    </Grid>
                  ))}
                </Grid>
              </SurfaceCard>
            </Grid>

            <Grid size={{ xs: 12, md: 7 }}>
              <SurfaceCard>
                <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ mb: 0.5 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <IconSchool size={19} color={HUE.amber} />
                    <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#111827' }}>Class History</Typography>
                  </Stack>
                </Stack>
                <Typography sx={{ fontSize: 11.5, color: '#9CA3AF', mb: 1.5 }}>
                  Classes the learner has been placed from inception to date.
                </Typography>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        {['S/N', 'Session', 'Term', 'Class', 'Status', 'Action'].map((h) => (
                          <TableCell key={h} sx={{ fontSize: 11, fontWeight: 700, color: '#6B7280', px: 0.75 }}>
                            {h}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {d.class_history.map((row, i) => (
                        <TableRow key={`${row.session}-${row.term}`}>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{i + 1}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{row.session}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{row.term}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, fontWeight: 600, px: 0.75 }}>{row.class_name}</TableCell>
                          <TableCell sx={{ px: 0.75 }}>
                            <Chip
                              size="small"
                              label={row.status}
                              sx={{
                                height: 20,
                                fontSize: 10.5,
                                fontWeight: 700,
                                bgcolor: STATUS_CHIP[row.status].bg,
                                color: STATUS_CHIP[row.status].color,
                              }}
                            />
                          </TableCell>
                          <TableCell sx={{ px: 0.75 }}>
                            <ViewLink>View Result</ViewLink>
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

export default LearnerProfileOverview;
