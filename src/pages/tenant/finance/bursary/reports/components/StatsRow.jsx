import React from 'react';
import { Grid } from '@mui/material';
import StatCard from '@/components/shared/StatCard';
import { IconDatabase, IconWallet, IconTrendingUp, IconUsers } from '@tabler/icons-react';
import { formatNaira } from '../constants';

const StatsRow = ({ stats, loading }) => {
  const efficiencyUp = (stats?.collection_efficiency_change_pp ?? 0) >= 0;
  const studentsTotal = stats?.students_total ?? 0;
  const studentsPaidPct = studentsTotal > 0 ? ((stats.students_paid / studentsTotal) * 100).toFixed(1) : '0.0';

  return (
    <Grid container spacing={2} sx={{ mb: 2.5 }}>
      <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
        <StatCard
          loading={loading}
          align="left"
          label="Projected Revenue (Current Term)"
          count={formatNaira(stats?.projected_revenue)}
          icon={IconDatabase}
          colorIndex={1}
          reserveProgressRow={false}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
        <StatCard
          loading={loading}
          align="left"
          label="Amount Collected (Current Term)"
          count={formatNaira(stats?.amount_collected)}
          icon={IconWallet}
          colorIndex={2}
          reserveProgressRow={false}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
        <StatCard
          loading={loading}
          align="left"
          subtitleAfterValue
          label="Collection Efficiency (Current Term)"
          count={`${stats?.collection_efficiency ?? 0}%`}
          subtitle={`${efficiencyUp ? '▲' : '▼'} ${Math.abs(stats?.collection_efficiency_change_pp ?? 0)} pp vs Previous Term`}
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
