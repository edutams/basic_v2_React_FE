import React from 'react';
import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useTheme } from '@mui/material/styles';
import { Box } from '@mui/material';

const nf = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const compact = (v) => `${(v / 1000000).toFixed(0)}M`;

// Jan–Nov payroll cost trend — stacked Gross Earnings + Deductions bars
// with a Net Pay line overlay, matching the design's combo chart.
const PayrollTrendChart = ({ data, height = 230 }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Box sx={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.08)' : '#EEF0F6'} vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: theme.palette.text.secondary }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={compact} tick={{ fontSize: 10.5, fill: theme.palette.text.secondary }} axisLine={false} tickLine={false} />
          <Tooltip
            formatter={(value) => `₦${nf.format(value)}`}
            contentStyle={{
              backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.14)' : theme.palette.divider}`,
              borderRadius: 10,
              fontSize: 12,
            }}
          />
          <Bar dataKey="gross" name="Gross Earnings" stackId="a" fill="#60A5FA" radius={[0, 0, 0, 0]} barSize={18} />
          <Bar dataKey="deductions" name="Deductions" stackId="a" fill="#C4B5FD" radius={[4, 4, 0, 0]} barSize={18} />
          <Line
            dataKey="netPay"
            name="Net Pay"
            stroke="#16A34A"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: '#16A34A', strokeWidth: 0 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </Box>
  );
};

export default PayrollTrendChart;
