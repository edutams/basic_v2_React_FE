import React from 'react';
import { Grid } from '@mui/material';
import StatCard from '@/components/shared/StatCard';
import { IconDatabase, IconWallet, IconTrendingUp, IconUsers } from '@tabler/icons-react';
import { formatNaira } from '../constants';

// Renders "▲ 12.5% vs Previous Term" / "▼ 8.0 percentage points vs Previous
// Term" — spelled out in full rather than "pp", which read as unclear
// jargon. null means there's no previous term to compare against (Compare
// Terms is off, or the term has none), in which case no subtitle is shown.
const changeSubtitle = (value, unit) => {
  if (value == null) return undefined;
  const up = value >= 0;
  return `${up ? '▲' : '▼'} ${Math.abs(value)}${unit} vs Previous Term`;
};

const StatsRow = ({ stats, loading }) => {
  const studentsTotal = stats?.students_total ?? 0;
  const studentsPaidPct = studentsTotal > 0 ? ((stats.students_paid / studentsTotal) * 100).toFixed(1) : '0.0';
  const projectedSubtitle = changeSubtitle(stats?.projected_revenue_change_pct, '%');
  const collectedSubtitle = changeSubtitle(stats?.amount_collected_change_pct, '%');
  const efficiencySubtitle = changeSubtitle(stats?.collection_efficiency_change_pp, ' percentage points');

  return (
    <Grid container spacing={2} sx={{ mb: 2.5 }}>
      <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
        <StatCard
          loading={loading}
          align="left"
          subtitleAfterValue={!!projectedSubtitle}
          label="Projected Revenue (Current Term)"
          count={formatNaira(stats?.projected_revenue)}
          subtitle={projectedSubtitle}
          icon={IconDatabase}
          colorIndex={1}
          reserveProgressRow={false}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
        <StatCard
          loading={loading}
          align="left"
          subtitleAfterValue={!!collectedSubtitle}
          label="Amount Collected (Current Term)"
          count={formatNaira(stats?.amount_collected)}
          subtitle={collectedSubtitle}
          icon={IconWallet}
          colorIndex={2}
          reserveProgressRow={false}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
        <StatCard
          loading={loading}
          align="left"
          subtitleAfterValue={!!efficiencySubtitle}
          label="Collection Efficiency (Current Term)"
          count={`${stats?.collection_efficiency ?? 0}%`}
          subtitle={efficiencySubtitle}
          icon={IconTrendingUp}
          colorIndex={0}
          reserveProgressRow={false}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
        <StatCard
          loading={loading}
          align="left"
          subtitleAfterValue
          label="Students Paid (Current Term)"
          count={`${(stats?.students_paid ?? 0).toLocaleString('en-NG')} / ${studentsTotal.toLocaleString('en-NG')}`}
          subtitle={`${studentsPaidPct}%`}
          icon={IconUsers}
          colorIndex={3}
          reserveProgressRow={false}
        />
      </Grid>
    </Grid>
  );
};

export default StatsRow;
