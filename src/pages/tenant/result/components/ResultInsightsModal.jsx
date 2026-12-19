import {
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Box,
  Typography,
  Grid,
  Paper,
  Divider,
  useTheme,
} from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import Chart from 'react-apexcharts';
import {
  IconSparkles,
  IconTrophy,
  IconCalendar,
  IconBook,
  IconClipboardCheck,
  IconAlertTriangle,
  IconChartBar,
  IconChartPie,
  IconTrendingUp,
  IconClipboardList,
  IconCircleCheck,
  IconTarget,
  IconRobotFace,
} from '@tabler/icons-react';
import GradeDistributionDonut, { gradeColor } from './GradeDistributionDonut';

const PASS_BENCHMARK = 70;

const StatRow = ({ icon, label, value, sub }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.9 }}>
    {icon}
    <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ flexGrow: 1 }}>
      {label}
    </Typography>
    <Typography variant="body2" fontWeight={700} sx={{ textAlign: 'right' }}>
      {value}
      {sub ? (
        <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
          {sub}
        </Typography>
      ) : null}
    </Typography>
  </Box>
);

/**
 * Big "Detailed Performance Insights" modal — the CEO-approved analytics
 * view for a single student's report card / dossier. All figures come
 * straight from ResultDossierController::buildReport()'s `summary` +
 * `insights` blocks (real subject scores, real attendance, real class
 * position); only the narrative text and takeaways are generated text
 * (deterministic, not a live external AI call — see buildInsights()).
 */
const ResultInsightsModal = ({ open, onClose, report }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  if (!report) return null;

  const subjects = report.subjects || [];
  const scored = subjects.filter((s) => s.overall_total !== null && s.overall_total !== undefined);
  const sorted = [...scored].sort((a, b) => (b.overall_total ?? 0) - (a.overall_total ?? 0));
  const insights = report.insights || {};
  const summary = report.summary || {};
  const attendance = report.attendance || {};
  const studentName = `${report.student?.fname || ''} ${report.student?.lname || ''}`.trim();
  const sessionTermLabel = report.session_term
    ? `${report.session_term.session_name} – ${report.session_term.term_name}`
    : '';

  const gaugeOptions = {
    chart: { type: 'radialBar', fontFamily: theme.typography.fontFamily },
    colors: ['#16A34A'],
    plotOptions: {
      radialBar: {
        hollow: { size: '62%' },
        track: { background: isDark ? '#1f2937' : '#E5E7EB' },
        dataLabels: {
          name: { show: false },
          value: { fontSize: '26px', fontWeight: 800, offsetY: 8, formatter: (v) => `${v}%` },
        },
      },
    },
    stroke: { lineCap: 'round' },
    theme: { mode: isDark ? 'dark' : 'light' },
  };

  const barOptions = {
    chart: { type: 'bar', toolbar: { show: false }, fontFamily: theme.typography.fontFamily },
    plotOptions: { bar: { borderRadius: 4, columnWidth: '60%', distributed: true } },
    colors: sorted.map((s) => (s.overall_total >= PASS_BENCHMARK ? '#22C55E' : '#F59E0B')),
    dataLabels: { enabled: true, offsetY: -18, style: { fontSize: '10px', fontWeight: 700 } },
    xaxis: { categories: sorted.map((s) => s.subject_code || s.subject_name), labels: { style: { fontWeight: 700 } } },
    yaxis: { max: 100 },
    legend: { show: false },
    tooltip: { y: { formatter: (v, opts) => `${sorted[opts.dataPointIndex]?.subject_name}: ${v}%` } },
    theme: { mode: isDark ? 'dark' : 'light' },
  };
  const barSeries = [{ name: 'Score', data: sorted.map((s) => s.overall_total) }];

  const gradeDistribution = insights.grade_distribution || [];
  const gradeSettings = report.grade_settings || [];

  const trend = insights.performance_trend || [];
  const trendOptions = {
    chart: { type: 'line', toolbar: { show: false }, fontFamily: theme.typography.fontFamily },
    stroke: { curve: 'smooth', width: 3, colors: ['#7C3AED'] },
    markers: { size: 4, colors: ['#7C3AED'] },
    xaxis: { categories: trend.map((t) => t.label), labels: { style: { fontWeight: 700 } } },
    yaxis: { max: 100 },
    dataLabels: {
      enabled: true,
      formatter: (v) => (v != null ? `${v}%` : ''),
      style: { fontSize: '10px', fontWeight: 700 },
    },
    theme: { mode: isDark ? 'dark' : 'light' },
  };
  const trendSeries = [{ name: 'Average', data: trend.map((t) => t.average_score) }];

  const takeaways = insights.key_takeaways || { going_well: [], improve: [], next_steps: [] };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, pr: 6 }}>
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: '10px',
            bgcolor: '#7C3AED',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <IconSparkles size={20} color="#fff" />
        </Box>
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="h6" fontWeight={800} noWrap>
            Detailed Performance Insights – {studentName}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            AI-powered analysis of the learner&apos;s performance for {sessionTermLabel}
          </Typography>
        </Box>
        <IconButton onClick={onClose} sx={{ position: 'absolute', right: 12, top: 12 }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Grid container spacing={1.5} sx={{ mb: 1.5 }}>
          <Grid size={{ xs: 12, md: 3 }}>
            <Paper
              elevation={0}
              sx={{
                p: 1.5,
                borderRadius: '10px',
                border: '1px solid',
                borderColor: 'divider',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Chart options={gaugeOptions} series={[summary.average_score ?? 0]} type="radialBar" height={160} />
              <Typography variant="body1" fontWeight={800}>
                Grade: {insights.overall_grade || '-'}
              </Typography>
            </Paper>
          </Grid>

          <Grid size={{ xs: 12, md: 4 }}>
            <Paper
              elevation={0}
              sx={{ p: 1.5, borderRadius: '10px', border: '1px solid', borderColor: 'divider', height: '100%' }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, mb: 0.5 }}>
                <IconTrophy size={16} color="#7C3AED" />
                <Typography variant="subtitle2" fontWeight={800}>
                  Summary
                </Typography>
              </Box>
              <StatRow
                icon={<IconTrophy size={16} color="#D97706" />}
                label="Class Position"
                value={summary.overall_position || '-'}
                sub={
                  summary.class_population
                    ? ` of ${summary.class_population}${insights.class_position_percent ? ` (Top ${insights.class_position_percent}%)` : ''}`
                    : ''
                }
              />
              <Divider />
              <StatRow
                icon={<IconCalendar size={16} color="#2563EB" />}
                label="Attendance"
                value={insights.attendance_percent != null ? `${insights.attendance_percent}%` : '-'}
                sub={attendance.opened ? ` (${attendance.present} of ${attendance.opened} days)` : ''}
              />
              <Divider />
              <StatRow icon={<IconBook size={16} color="#7C3AED" />} label="Total Subjects" value={summary.subjects_taken ?? 0} />
              <Divider />
              <StatRow
                icon={<IconClipboardCheck size={16} color="#16A34A" />}
                label="Subjects Passed"
                value={summary.passed_count ?? 0}
                sub={` (${insights.passed_percent ?? 0}%)`}
              />
              <Divider />
              <StatRow
                icon={<IconAlertTriangle size={16} color="#DC2626" />}
                label="Subjects to Improve"
                value={insights.subjects_to_improve ?? 0}
                sub={` (${insights.subjects_to_improve_percent ?? 0}%)`}
              />
            </Paper>
          </Grid>

          <Grid size={{ xs: 12, md: 5 }}>
            <Paper
              elevation={0}
              sx={{
                position: 'relative',
                overflow: 'visible',
                p: 1.5,
                borderRadius: '10px',
                border: '1px solid',
                borderColor: isDark ? 'rgba(124,58,237,0.35)' : '#DDD6FE',
                bgcolor: isDark ? 'rgba(124,58,237,0.08)' : '#F5F3FF',
                height: '100%',
              }}
            >
              <Box
                sx={{
                  position: 'absolute',
                  top: -12,
                  right: 16,
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  bgcolor: '#7C3AED',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 6px rgba(124,58,237,0.5)',
                }}
              >
                <IconRobotFace size={18} color="#fff" />
              </Box>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 1 }}>
                <IconSparkles size={16} color="#7C3AED" />
                <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#6D28D9' }}>
                  AI Performance Insight
                </Typography>
              </Box>
              <Typography variant="body2" fontWeight={700}>
                {insights.ai_insight}
              </Typography>
            </Paper>
          </Grid>
        </Grid>

        <Grid container spacing={1.5} sx={{ mb: 1.5 }}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Paper elevation={0} sx={{ p: 1.5, borderRadius: '10px', border: '1px solid', borderColor: 'divider' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, mb: 1 }}>
                <IconChartBar size={18} color="#7C3AED" />
                <Typography variant="subtitle2" fontWeight={800}>
                  Subject Performance (Total Score %)
                </Typography>
              </Box>
              <Chart options={barOptions} series={barSeries} type="bar" height={240} />
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Paper elevation={0} sx={{ p: 1.5, borderRadius: '10px', border: '1px solid', borderColor: 'divider' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, mb: 1 }}>
                <IconChartPie size={18} color="#7C3AED" />
                <Typography variant="subtitle2" fontWeight={800}>
                  Grade Distribution ({scored.length} Subjects)
                </Typography>
              </Box>
              <GradeDistributionDonut
                gradeDistribution={gradeDistribution}
                gradeSettings={gradeSettings}
                totalLabel={scored.length}
                isDark={isDark}
                height={180}
              />
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <Paper elevation={0} sx={{ p: 1.5, borderRadius: '10px', border: '1px solid', borderColor: 'divider' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, mb: 1 }}>
                <IconTrendingUp size={18} color="#7C3AED" />
                <Typography variant="subtitle2" fontWeight={800}>
                  Performance Trend (Last {trend.length} Terms)
                </Typography>
              </Box>
              <Chart options={trendOptions} series={trendSeries} type="line" height={240} />
            </Paper>
          </Grid>
        </Grid>

        <Paper
          elevation={0}
          sx={{
            p: 1.5,
            borderRadius: '10px',
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: isDark ? 'rgba(34,197,94,0.06)' : '#F0FDF4',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, mb: 1.5 }}>
            <IconClipboardList size={18} />
            <Typography variant="subtitle2" fontWeight={800}>
              Key Takeaways &amp; Recommendations
            </Typography>
          </Box>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <IconCircleCheck size={16} color="#16A34A" />
                <Typography variant="caption" fontWeight={800} sx={{ color: '#16A34A' }}>
                  What&apos;s Going Well
                </Typography>
              </Box>
              <Box component="ul" sx={{ pl: 2.5, m: 0, mt: 0.5 }}>
                {takeaways.going_well.map((t, i) => (
                  <li key={i}>
                    <Typography variant="body2" fontWeight={700}>
                      {t}
                    </Typography>
                  </li>
                ))}
              </Box>
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <IconChartBar size={16} color="#D97706" />
                <Typography variant="caption" fontWeight={800} sx={{ color: '#D97706' }}>
                  Areas for Improvement
                </Typography>
              </Box>
              <Box component="ul" sx={{ pl: 2.5, m: 0, mt: 0.5 }}>
                {takeaways.improve.map((t, i) => (
                  <li key={i}>
                    <Typography variant="body2" fontWeight={700}>
                      {t}
                    </Typography>
                  </li>
                ))}
              </Box>
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <IconTarget size={16} color="#2563EB" />
                <Typography variant="caption" fontWeight={800} sx={{ color: '#2563EB' }}>
                  Recommended Next Steps
                </Typography>
              </Box>
              <Box component="ul" sx={{ pl: 2.5, m: 0, mt: 0.5 }}>
                {takeaways.next_steps.map((t, i) => (
                  <li key={i}>
                    <Typography variant="body2" fontWeight={700}>
                      {t}
                    </Typography>
                  </li>
                ))}
              </Box>
            </Grid>
          </Grid>
        </Paper>
      </DialogContent>
    </Dialog>
  );
};

export default ResultInsightsModal;
