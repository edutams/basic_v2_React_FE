import { Box, Typography } from '@mui/material';
import Chart from 'react-apexcharts';

const GRADE_COLORS = { A: '#16A34A', B: '#2563EB', C: '#D97706', D: '#EA580C', E: '#DC2626', F: '#991B1B' };
export const gradeColor = (grade) => GRADE_COLORS[grade?.[0]] || '#64748B';

/**
 * Grade Distribution donut + a custom legend beside it (colored dot, grade
 * letter with its real score range from grade_settings, count, and
 * percent) — the CEO-approved design's legend isn't ApexCharts' own
 * auto-legend (no score ranges, different styling), so it's built here
 * instead of via the chart's `legend` option.
 */
const GradeDistributionDonut = ({ gradeDistribution = [], gradeSettings = [], totalLabel, isDark, height = 180 }) => {
  const settingsByGrade = Object.fromEntries(gradeSettings.map((g) => [g.grade, g]));

  const donutOptions = {
    chart: { type: 'donut' },
    labels: gradeDistribution.map((g) => g.grade),
    colors: gradeDistribution.map((g) => gradeColor(g.grade)),
    legend: { show: false },
    dataLabels: { enabled: false },
    stroke: { width: 0 },
    plotOptions: {
      pie: {
        donut: {
          labels: {
            show: true,
            total: { show: true, label: 'Subjects', formatter: () => totalLabel },
          },
        },
      },
    },
    tooltip: { y: { formatter: (v) => `${v} subject(s)` } },
  };
  const donutSeries = gradeDistribution.map((g) => g.count);

  if (gradeDistribution.length === 0) return null;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <Box sx={{ flexShrink: 0, width: 170 }}>
        <Chart options={donutOptions} series={donutSeries} type="donut" height={height} />
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, flexGrow: 1, minWidth: 0 }}>
        {gradeDistribution.map((g) => {
          const settings = settingsByGrade[g.grade];
          const range = settings
            ? ` (${Math.round(settings.min_score)} – ${Math.round(settings.max_score)})`
            : '';
          return (
            <Box key={g.grade} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box
                sx={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  bgcolor: gradeColor(g.grade),
                  flexShrink: 0,
                }}
              />
              <Typography variant="body2" fontWeight={800} noWrap sx={{ flexGrow: 1 }}>
                {g.grade}
                {range}
              </Typography>
              <Typography variant="body2" fontWeight={800}>
                {g.count}
              </Typography>
              <Typography variant="body2" fontWeight={700} color="text.secondary">
                ({g.percent}%)
              </Typography>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};

export default GradeDistributionDonut;
