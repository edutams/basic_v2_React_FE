import React from 'react';
import { Grid } from '@mui/material';
import StatCard from '@/components/shared/StatCard';
import { IconDatabase, IconWallet, IconTrendingUp, IconUsers } from '@tabler/icons-react';
import { formatNaira } from '../constants';

const StatsRow = ({ stats }) => {
  const efficiencyUp = (stats.collection_efficiency_change_pp ?? 0) >= 0;

  return (
    <Grid container spacing={2} sx={{ mb: 2.5 }}>
      <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
        <StatCard
          align="left"
          label="Projected Revenue (Current Term)"
          count={formatNaira(stats.projected_revenue)}
          icon={IconDatabase}
          colorIndex={1}
          reserveProgressRow={false}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
        <StatCard
          align="left"
          label="Amount Collected (Current Term)"
          count={formatNaira(stats.amount_collected)}
          icon={IconWallet}
          colorIndex={2}
          reserveProgressRow={false}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
        <StatCard
          align="left"
          subtitleAfterValue
          label="Collection Efficiency (Current Term)"
          count={`${stats.collection_efficiency}%`}
          subtitle={`${efficiencyUp ? '▲' : '▼'} +${Math.abs(stats.collection_efficiency_change_pp)} pp vs Previous Term`}
          icon={IconTrendingUp}
          colorIndex={0}
          reserveProgressRow={false}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
        <StatCard
          align="left"
          subtitleAfterValue
          label="Students Paid (Current Term)"
          count={`${stats.students_paid.toLocaleString('en-NG')} / ${stats.students_total.toLocaleString('en-NG')}`}
          subtitle={`${((stats.students_paid / stats.students_total) * 100).toFixed(1)}%`}
          icon={IconUsers}
          colorIndex={3}
          reserveProgressRow={false}
        />
      </Grid>
    </Grid>
  );
};

export default StatsRow;
