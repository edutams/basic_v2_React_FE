import React from 'react';
import { Box } from '@mui/material';
import { IconChartLine } from '@tabler/icons-react';
import ReusableTrendChart from '@/components/shared/charts/ReusableTrendChart';
import ReportSectionCard from './ReportSectionCard';
import { formatCompact } from '../constants';

// The card keeps its normal header padding (so the icon isn't flush against
// the border); the chart itself cancels that padding out with a negative
// margin so its gridlines extend close to the card's edge instead of
// stacking the card's padding on top of ReusableTrendChart's own internal
// chart padding.
const RevenueTrajectoryCard = ({ data, currentTermLabel, previousTermLabel, showPrevious = true, loading }) => (
  <ReportSectionCard icon={IconChartLine} title="Revenue Trajectory" loading={loading} skeletonHeight={260}>
    <Box sx={{ mx: -2, mb: -2, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      <ReusableTrendChart
        data={data}
        nameKey="week"
        type="line"
        height={260}
        valueFormatter={formatCompact}
        series={[
          { dataKey: 'current_term', name: currentTermLabel ?? 'Current Term', color: '#7C3AED' },
          ...(showPrevious
            ? [{ dataKey: 'previous_term', name: previousTermLabel ?? 'Previous Term', color: '#9CA3AF', dashed: true }]
            : []),
        ]}
        cardSx={{ border: 'none', boxShadow: 'none' }}
      />
    </Box>
  </ReportSectionCard>
);

export default RevenueTrajectoryCard;
