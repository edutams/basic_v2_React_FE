import { Box, Paper, Typography, Button, useTheme } from '@mui/material';
import Chart from 'react-apexcharts';
import { IconSparkles, IconInfoCircle, IconSchool, IconRobotFace } from '@tabler/icons-react';
import GradeDistributionDonut, { gradeColor } from './GradeDistributionDonut';

const PASS_BENCHMARK = 70;

const SectionHeading = ({ icon, title, infoTip = true, color = 'text.primary' }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, mb: 1 }}>
    {icon}
    <Typography variant="subtitle2" fontWeight={800} sx={{ color }}>
      {title}
    </Typography>
    {infoTip && <IconInfoCircle size={14} color="#9CA3AF" />}
  </Box>
);

/**
 * Compact analytics strip shown above a report card / dossier — real
 * subject-score bar chart, grade distribution donut (with a Grade Average
 * summary strip above it), and a deterministic "AI Performance Insight" +
 * recommendations (see ResultDossierController::buildInsights(), the same
 * rule-based-labelled-AI convention as CommentBankService). The "View
 * Detailed Performance Insights" button opens ResultInsightsModal with the
 * full breakdown.
 */
const ResultInsightsPanel = ({ report, onViewDetails }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const subjects = report?.subjects || [];
  const insights = report?.insights || {};
  const summary = report?.summary || {};
  const scored = subjects.filter((s) => s.overall_total !== null && s.overall_total !== undefined);
  const sorted = [...scored].sort((a, b) => (b.overall_total ?? 0) - (a.overall_total ?? 0));
  const recommendations = insights.key_takeaways?.next_steps || [];

  if (sorted.length === 0) return null;

  const barOptions = {
    chart: { type: 'bar', toolbar: { show: false }, fontFamily: theme.typography.fontFamily },
    plotOptions: {
      bar: {
        borderRadius: 4,
        columnWidth: '55%',
        distributed: true,
        dataLabels: { position: 'top' },
      },
    },
    colors: sorted.map((s) => (s.overall_total >= PASS_BENCHMARK ? '#22C55E' : '#F59E0B')),
    dataLabels: {
      enabled: true,
      offsetY: -18,
      style: { fontSize: '10px', fontWeight: 700, colors: [isDark ? '#E5E7EB' : '#111827'] },
    },
    xaxis: { categories: sorted.map((s) => s.subject_code || s.subject_name) },
    yaxis: { max: 100, labels: { formatter: (v) => Math.round(v) } },
    legend: { show: false },
    tooltip: {
      y: { formatter: (v, opts) => `${sorted[opts.dataPointIndex]?.subject_name}: ${v}%` },
    },
    theme: { mode: isDark ? 'dark' : 'light' },
  };
  const barSeries = [{ name: 'Score', data: sorted.map((s) => s.overall_total) }];

  const gradeDistribution = insights.grade_distribution || [];
  const gradeSettings = report?.grade_settings || [];

  return (
    <Box sx={{ mb: 2.5 }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: 1.5,
          alignItems: 'stretch',
        }}
      >
        <Paper
          elevation={0}
          sx={{
            flex: 1.3,
            p: 1.5,
            borderRadius: '10px',
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <SectionHeading icon={null} title="Subject Performance (Total Score %)" />
          <Chart options={barOptions} series={barSeries} type="bar" height={230} />
        </Paper>

        {gradeDistribution.length > 0 && (
          <Paper
            elevation={0}
            sx={{
              flex: 1,
              p: 1.5,
              borderRadius: '10px',
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            <SectionHeading icon={null} title={`Grade Distribution (${scored.length} Subjects)`} />

            {/* Grade Average strip — the same average/grade shown in the
                stat cards above, repeated here right before the donut so
                the grade letter reads at a glance next to its breakdown. */}
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                p: 1,
                mb: 1.25,
                borderRadius: '10px',
                bgcolor: isDark ? 'rgba(124,58,237,0.1)' : '#F5F3FF',
                border: '1px solid',
                borderColor: isDark ? 'rgba(124,58,237,0.3)' : '#E9D5FF',
              }}
            >
              <IconSchool size={22} color="#7C3AED" />
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">
                  Grade Average
                </Typography>
                <Typography
                  variant="h6"
                  fontWeight={800}
                  sx={{ color: '#7C3AED', lineHeight: 1.1 }}
                >
                  {summary.average_score != null ? `${summary.average_score}%` : '-'}
                </Typography>
              </Box>
              {insights.overall_grade && (
                <Box
                  sx={{
                    px: 1.25,
                    py: 0.4,
                    borderRadius: '999px',
                    bgcolor: gradeColor(insights.overall_grade),
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: '0.78rem',
                  }}
                >
                  {insights.overall_grade}
                </Box>
              )}
            </Box>

            <GradeDistributionDonut
              gradeDistribution={gradeDistribution}
              gradeSettings={gradeSettings}
              totalLabel={scored.length}
              isDark={isDark}
              height={170}
            />
          </Paper>
        )}

        <Paper
          elevation={0}
          sx={{
            flex: 1.2,
            p: 1.5,
            borderRadius: '10px',
            border: '1px solid',
            borderColor: isDark ? 'rgba(124,58,237,0.35)' : '#DDD6FE',
            bgcolor: isDark ? 'rgba(124,58,237,0.08)' : '#F5F3FF',
            display: 'flex',
            flexDirection: 'column',
            position: 'relative',
            overflow: 'visible',
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              top: -12,
              right: 12,
              width: 30,
              height: 30,
              borderRadius: '50%',
              bgcolor: '#7C3AED',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 6px rgba(124,58,237,0.5)',
            }}
          >
            <IconRobotFace size={17} color="#fff" />
          </Box>

          <SectionHeading
            icon={<IconSparkles size={18} color="#7C3AED" />}
            title="AI Performance Insight"
            color="#6D28D9"
          />
          <Typography variant="body2" fontWeight={700} sx={{ flexGrow: 0 }}>
            {insights.ai_insight}
          </Typography>

          {/* {recommendations.length > 0 && (
            <>
              <Typography variant="body2" fontWeight={800} sx={{ mt: 1.25, color: '#6D28D9' }}>
                Recommendations:
              </Typography>
              <Box component="ul" sx={{ pl: 2.5, m: 0, mt: 0.5 }}>
                {recommendations.slice(0, 3).map((t, i) => (
                  <li key={i}>
                    <Typography variant="body2" fontWeight={700}>
                      {t}
                    </Typography>
                  </li>
                ))}
              </Box>
            </>
          )} */}

          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 1.5 }}>
            <Button
              variant="outlined"
              startIcon={<IconSparkles size={16} />}
              onClick={onViewDetails}
              sx={{
                borderRadius: 999,
                borderWidth: 1.5,
                borderColor: '#7C3AED',
                color: '#7C3AED',
                fontWeight: 800,
                px: 3,
                bgcolor: isDark ? 'rgba(124,58,237,0.1)' : '#F5F3FF',
                '&:hover': {
                  borderWidth: 1.5,
                  borderColor: '#6D28D9',
                  bgcolor: isDark ? 'rgba(124,58,237,0.22)' : '#EDE9FE',
                  color: '#6D28D9',
                },
              }}
            >
              View Detailed Performance Insights
            </Button>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
};

export default ResultInsightsPanel;
