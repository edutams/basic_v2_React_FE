import React from 'react';
import { IconChartLine } from '@tabler/icons-react';
import ReusableTrendChart from '@/components/shared/charts/ReusableTrendChart';
import ReportSectionCard from './ReportSectionCard';
import { formatCompact } from '../constants';

const RevenueTrajectoryCard = ({ data, currentTermLabel, previousTermLabel }) => (
  <ReportSectionCard icon={IconChartLine} title="Revenue Trajectory" sx={{ p: 0 }}>
    <ReusableTrendChart
      data={data}
      nameKey="week"
      type="line"
      height={260}
      valueFormatter={formatCompact}
      series={[
        { dataKey: 'current_term', name: currentTermLabel ?? 'Current Term', color: '#7C3AED' },
        { dataKey: 'previous_term', name: previousTermLabel ?? 'Previous Term', color: '#9CA3AF', dashed: true },
      ]}
      cardSx={{ border: 'none', boxShadow: 'none' }}
    />
  </ReportSectionCard>
);

export default RevenueTrajectoryCard;
