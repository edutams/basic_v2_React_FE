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
  IconCake,
  IconId,
  IconGenderBigender,
  IconUsers,
  IconMessageCircle,
  IconBriefcase,
  IconChartBar,
  IconCalendarCheck,
  IconClipboardList,
  IconMedal,
  IconSparkles,
  IconCircleCheck,
  IconBulb,
  IconHistory,
  IconClockHour4,
  IconAward,
} from '@tabler/icons-react';
import StatCard from '@/components/shared/StatCard';

/**
 * Design-only mock — mirrors LearnerProfileOverview's layout language
 * (identity sidebar, stat row, insight summary, trend chart, ledger,
 * registration grid, history table) adapted for a staff member instead
 * of a learner. Populated with hard-coded dummy data so the design can
 * be reviewed before it's wired to a real endpoint.
 */
const DUMMY = {
  name: 'Adaeze Okafor',
  avatar: '',
  staff_id: 'STF-2041',
  staff_type: 'Teaching',
  role: 'Mathematics Teacher',
  department: 'Science & Mathematics',
  is_active: true,
  is_class_teacher: true,
  gender: 'female',
  dob: '12 Mar 1988',
  phone: '0803 456 7890',
  email: 'adaeze.okafor@school.edu.ng',
  date_of_appointment: '04 Sep 2019',
  confirmation_date: '04 Mar 2020',
  years_of_service: 6,
  emergency_contact: { name: 'Chuka Okafor', relationship: 'Spouse', phone: '0802 111 2233' },
  classes: [
    { id: 1, class_name: 'JSS2 Blue' },
    { id: 2, class_name: 'JSS3 Gold' },
  ],
  subjects: [
    { id: 1, subject_name: 'Mathematics', class_name: 'JSS2 Blue' },
    { id: 2, subject_name: 'Mathematics', class_name: 'JSS3 Gold' },
    { id: 3, subject_name: 'Further Mathematics', class_name: 'SS1 Silver' },
  ],
  attendance_pct: 96,
  attendance_trend: [
    { week: 'Wk 1', pct: 100 },
    { week: 'Wk 2', pct: 100 },
    { week: 'Wk 3', pct: 90 },
    { week: 'Wk 4', pct: 95 },
    { week: 'Wk 5', pct: 100 },
    { week: 'Wk 6', pct: 90 },
  ],
  leave_days_used: 2,
  leave_days_total: 14,
  ledger: [
    { date: '2026-09-04', description: 'Resumed duty — 2026/2027 First Term', type: 'Status', status: 'Active' },
    { date: '2026-10-12', description: 'Casual leave approved (1 day)', type: 'Leave', status: 'Approved' },
    { date: '2026-11-20', description: 'Sick leave approved (1 day)', type: 'Leave', status: 'Approved' },
  ],
  assignment_history: [
    { session: '2025/2026', term: 'Third Term', role: 'Mathematics Teacher', department: 'JSS2 Blue', status: 'Completed' },
    { session: '2026/2027', term: 'First Term', role: 'Mathematics Teacher', department: 'JSS2 Blue, JSS3 Gold', status: 'Current' },
  ],
};

const HUE = {
  blue: '#2563EB',
  green: '#16A34A',
  purple: '#7C3AED',
  red: '#DC2626',
  amber: '#D97706',
};

const IdentityRow = ({ icon: Icon, label, value }) => (
  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ py: 0.6 }}>
    <Stack direction="row" alignItems="center" spacing={1}>
      <Icon size={16} color="#9CA3AF" />
      <Typography sx={{ fontSize: 12.5, color: '#6B7280', fontWeight: 500 }}>{label}</Typography>
    </Stack>
    <Typography sx={{ fontSize: 12.5, color: '#111827', fontWeight: 700 }}>{value ?? '—'}</Typography>
  </Stack>
);

const MiniStat = ({ label, value, color, icon: Icon }) => (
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
      <Typography sx={{ fontSize: 16, fontWeight: 800, color }}>{value}</Typography>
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
  Current: { bg: '#DBEAFE', color: '#1D4ED8' },
  Completed: { bg: '#DCFCE7', color: '#166534' },
  Approved: { bg: '#DCFCE7', color: '#166534' },
  Active: { bg: '#DBEAFE', color: '#1D4ED8' },
};

const StaffProfileOverview = () => {
  const navigate = useNavigate();
  const d = DUMMY;

  const maxAttendance = d.attendance_trend.length ? Math.max(...d.attendance_trend.map((w) => w.pct)) : 100;

  const insights = [
    `${d.attendance_pct}% attendance this term — consistently punctual.`,
    `Teaching ${d.subjects.length} subject assignment${d.subjects.length === 1 ? '' : 's'} across ${d.classes.length} class${d.classes.length === 1 ? '' : 'es'}.`,
    `${d.years_of_service} years of service, confirmed since ${d.confirmation_date}.`,
  ];
  const recommendations = [
    'Maintain current attendance and punctuality standard.',
    'Consider for subject-head nomination next session.',
  ];

  return (
    <Box>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2.5 }}>
        <IconButton onClick={() => navigate(-1)} size="small">
          <IconArrowLeft size={20} />
        </IconButton>
        <Typography sx={{ fontSize: 19, fontWeight: 800, color: '#111827' }}>Staff Profile – Overview</Typography>
      </Stack>

      <Grid container spacing={2}>
        {/* ───────────────────────── Left: identity sidebar ───────────────────────── */}
        <Grid size={{ xs: 12, md: 3.2 }}>
          <SurfaceCard sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Avatar src={d.avatar} sx={{ width: 64, height: 64, fontSize: 22, fontWeight: 700, bgcolor: HUE.blue }}>
                {d.name?.charAt(0)}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontSize: 16, fontWeight: 800, color: '#111827' }}>{d.name}</Typography>
                <Stack direction="row" spacing={0.75} sx={{ mt: 0.6 }} flexWrap="wrap" useFlexGap>
                  <Chip
                    size="small"
                    label={`${d.staff_type} Staff`}
                    sx={{ height: 20, fontSize: 10.5, fontWeight: 700, bgcolor: '#DBEAFE', color: '#1D4ED8' }}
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

            {d.is_class_teacher && (
              <Chip size="small" label="Class Teacher" sx={{ height: 20, fontSize: 10.5, fontWeight: 600, alignSelf: 'flex-start' }} />
            )}

            <Box>
              <IdentityRow icon={IconId} label="Staff ID" value={d.staff_id} />
              <IdentityRow icon={IconBriefcase} label="Department" value={d.department} />
              <IdentityRow icon={IconGenderBigender} label="Gender" value={d.gender ? d.gender.charAt(0).toUpperCase() + d.gender.slice(1) : null} />
              <IdentityRow icon={IconCake} label="Date of Birth" value={d.dob} />
              <IdentityRow icon={IconPhone} label="Phone" value={d.phone} />
              <IdentityRow icon={IconMail} label="Email" value={d.email} />
            </Box>

            <Box>
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                sx={{ bgcolor: '#FEF2F2', borderRadius: '8px', px: 1.25, py: 0.75, mb: 1.25 }}
              >
                <IconUsers size={16} color={HUE.red} />
                <Typography sx={{ fontSize: 13, fontWeight: 800, color: '#991B1B' }}>Emergency Contact</Typography>
              </Stack>

              {!d.emergency_contact?.name ? (
                <Typography sx={{ fontSize: 12, color: '#9CA3AF' }}>No emergency contact on file.</Typography>
              ) : (
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Avatar sx={{ width: 30, height: 30, fontSize: 12, fontWeight: 700 }}>
                      {d.emergency_contact.name.charAt(0)}
                    </Avatar>
                    <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#111827' }} noWrap>
                      {d.emergency_contact.name}
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={0.6} sx={{ mt: 0.5, ml: '38px' }}>
                    <Chip
                      size="small"
                      label={d.emergency_contact.relationship}
                      sx={{ height: 18, fontSize: 10, fontWeight: 700, bgcolor: '#DBEAFE', color: '#1D4ED8' }}
                    />
                  </Stack>
                  <Stack spacing={0.25} sx={{ mt: 0.5, ml: '38px' }}>
                    <Stack direction="row" spacing={0.75} alignItems="center">
                      <IconPhone size={13} color="#9CA3AF" />
                      <Typography sx={{ fontSize: 12, color: '#374151' }}>{d.emergency_contact.phone}</Typography>
                    </Stack>
                  </Stack>
                </Box>
              )}
            </Box>

            <Button
              variant="outlined"
              startIcon={<IconMessageCircle size={16} />}
              sx={{
                borderRadius: '10px',
                textTransform: 'none',
                fontWeight: 700,
                fontSize: 13,
                borderColor: HUE.blue,
                color: HUE.blue,
                '&:hover': { borderColor: HUE.blue, bgcolor: '#EFF6FF' },
              }}
            >
              Message Staff
            </Button>

            <Stack spacing={1}>
              <MiniStat label="Years of Service" value={d.years_of_service} color={HUE.blue} icon={IconClockHour4} />
              <MiniStat label="Classes Assigned" value={d.classes.length} color={HUE.purple} icon={IconSchool} />
              <MiniStat label="Subjects Taught" value={d.subjects.length} color={HUE.purple} icon={IconBriefcase} />
              <Box
                sx={{
                  bgcolor: `${HUE.green}14`,
                  border: '1px solid',
                  borderColor: `${HUE.green}33`,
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
                    bgcolor: `${HUE.green}22`,
                    color: HUE.green,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <IconCalendarCheck size={16} />
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: HUE.green }}>Attendance</Typography>
                  <Typography sx={{ fontSize: 16, fontWeight: 800, color: HUE.green }}>{d.attendance_pct}%</Typography>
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
                icon={IconSchool}
                colorIndex={2}
                label="Classes Taught"
                subtitle="This Term"
                count={d.classes.length}
                countFontSize={22}
                reserveProgressRow={false}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <StatCard
                align="left"
                icon={IconBriefcase}
                colorIndex={0}
                label="Subjects Taught"
                subtitle="This Term"
                count={d.subjects.length}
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
                count={`${d.attendance_pct}%`}
                countFontSize={22}
                reserveProgressRow={false}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <StatCard
                align="left"
                icon={IconClockHour4}
                colorIndex={2}
                label="Years of Service"
                subtitle={`Since ${d.date_of_appointment}`}
                count={d.years_of_service}
                countFontSize={22}
                reserveProgressRow={false}
              />
            </Grid>

            {/* Class & Subject Assignments + Performance Insight */}
            <Grid size={{ xs: 12, md: 5 }}>
              <SurfaceCard>
                <CardHeader
                  icon={IconMedal}
                  color={HUE.amber}
                  title="Class & Subject Assignments"
                  right={
                    <Select
                      size="small"
                      value="current"
                      sx={{ fontSize: 12, height: 30, '& .MuiSelect-select': { py: 0.5, px: 1.25 } }}
                    >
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
                        {['Subject', 'Class'].map((h) => (
                          <TableCell key={h} sx={{ fontSize: 11, fontWeight: 700, color: '#6B7280', px: 0.75 }}>
                            {h}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {d.subjects.map((s) => (
                        <TableRow key={s.id}>
                          <TableCell sx={{ fontSize: 12.5, fontWeight: 600, px: 0.75 }}>{s.subject_name}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{s.class_name}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
                <Box sx={{ mt: 1.5 }}>
                  <ViewLink>View Full Timetable</ViewLink>
                </Box>
              </SurfaceCard>
            </Grid>

            <Grid size={{ xs: 12, md: 7 }}>
              <SurfaceCard sx={{ background: 'linear-gradient(135deg, #EFF6FF 0%, #EEF2FF 100%)', borderColor: '#BFDBFE' }}>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.75 }}>
                  <IconSparkles size={19} color={HUE.blue} />
                  <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#111827' }}>Performance Insight Summary</Typography>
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
                            bgcolor: `${HUE.green}22`,
                            color: HUE.green,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <IconAward size={16} />
                        </Box>
                        <Typography sx={{ fontSize: 11, color: '#6B7280', fontWeight: 600 }}>Overall Rating</Typography>
                      </Stack>
                      <Typography sx={{ fontSize: 15, fontWeight: 800, color: HUE.green, mt: 1 }}>Excellent</Typography>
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

            {/* Attendance Trend + Leave & Status Ledger */}
            <Grid size={{ xs: 12, md: 5 }}>
              <SurfaceCard>
                <CardHeader
                  icon={IconChartBar}
                  color={HUE.blue}
                  title="Attendance Trend (This Term)"
                  right={
                    <Chip
                      size="small"
                      label={`${d.attendance_pct}%`}
                      sx={{ height: 22, fontSize: 11.5, fontWeight: 800, bgcolor: '#DCFCE7', color: HUE.green }}
                    />
                  }
                />
                <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1, height: 110, px: 0.5 }}>
                  {d.attendance_trend.map((w) => (
                    <Box key={w.week} sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <Typography sx={{ fontSize: 10.5, fontWeight: 700, color: '#374151', mb: 0.5 }}>{w.pct}%</Typography>
                      <Box
                        sx={{
                          width: '100%',
                          maxWidth: 28,
                          height: `${(w.pct / maxAttendance) * 70}px`,
                          borderRadius: '4px',
                          bgcolor: w.pct < 95 ? '#FBBF24' : HUE.green,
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
                <CardHeader icon={IconHistory} color={HUE.purple} title="Leave & Status Ledger" right={<ViewLink>View Full History</ViewLink>} />
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        {['Date', 'Description', 'Type', 'Status'].map((h) => (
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
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{row.type}</TableCell>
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
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
                <Stack direction="row" spacing={1.25} sx={{ mt: 1.75 }}>
                  <Button
                    variant="outlined"
                    startIcon={<IconClockHour4 size={16} />}
                    sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700, fontSize: 12.5, borderColor: '#D1D5DB', color: '#374151' }}
                  >
                    {d.leave_days_used} / {d.leave_days_total} Leave Days Used
                  </Button>
                </Stack>
              </SurfaceCard>
            </Grid>

            {/* Subjects grid + Assignment History */}
            <Grid size={{ xs: 12, md: 5 }}>
              <SurfaceCard>
                <CardHeader
                  icon={IconBriefcase}
                  color={HUE.blue}
                  title="Subjects Taught"
                  right={
                    <Chip
                      size="small"
                      label={`${d.subjects.length} Subjects`}
                      sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: '#DBEAFE', color: HUE.blue }}
                    />
                  }
                />
                <Grid container spacing={0.5}>
                  {d.subjects.map((s) => (
                    <Grid size={{ xs: 12 }} key={s.id}>
                      <Stack direction="row" spacing={0.75} alignItems="center" sx={{ py: 0.5 }}>
                        <IconCircleCheck size={15} color={HUE.green} />
                        <Typography sx={{ fontSize: 12.5, color: '#374151', fontWeight: 500 }}>
                          {s.subject_name} — {s.class_name}
                        </Typography>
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
                    <IconClipboardList size={19} color={HUE.amber} />
                    <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#111827' }}>Assignment History</Typography>
                  </Stack>
                </Stack>
                <Typography sx={{ fontSize: 11.5, color: '#9CA3AF', mb: 1.5 }}>
                  Roles and class assignments held from appointment to date.
                </Typography>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        {['S/N', 'Session', 'Term', 'Role', 'Classes', 'Status'].map((h) => (
                          <TableCell key={h} sx={{ fontSize: 11, fontWeight: 700, color: '#6B7280', px: 0.75 }}>
                            {h}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {d.assignment_history.map((row, i) => (
                        <TableRow key={`${row.session}-${row.term}`}>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{i + 1}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{row.session}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{row.term}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, fontWeight: 600, px: 0.75 }}>{row.role}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, px: 0.75 }}>{row.department}</TableCell>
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

export default StaffProfileOverview;
