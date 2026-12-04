import React, { useState } from 'react';
import { Box, Typography, Grid, Button, TextField, Select, MenuItem, FormControl, Table, TableBody, TableCell, TableRow, useTheme } from '@mui/material';
import {
  IconPlayerPlay,
  IconTrendingUp,
  IconChartDonut3,
  IconStack2,
  IconChartBar,
  IconBuildingBank,
  IconSearch,
  IconFileText,
} from '@tabler/icons';
import ParentCard from '@/components/shared/ParentCard';
import StatCard from '@/components/shared/StatCard';
import ReusableDonutChart from '@/components/shared/charts/ReusableDonutChart';
import { LegendItem } from '@/pages/tenant/school-dashboard/AdminDashboard/common';
import InsightsCard from '@/pages/tenant/finance/reports/components/InsightsCard';
import { useNotification } from 'src/hooks/useNotification';
import PayrollTrendChart from './PayrollTrendChart';
import { REPORT_TOTALS, MONTHLY_TREND, CATEGORY_BREAKDOWN, PAYROLL_BY_GRADE, PAYROLL_OVERVIEW_INSIGHTS } from './mockData';

const nf = new Intl.NumberFormat('en-NG');
const tdCell = { py: 0.6, px: 1, fontSize: 12.5 };

const cardSx = (theme) => ({
  height: '100%',
  '& .MuiCardHeader-root': { pb: 0.5, pt: 1.5, px: 1.75 },
  '& .MuiCardContent-root': { p: 1.75, pt: 1, flex: 1, display: 'flex', flexDirection: 'column', '&:last-child': { pb: 1.5 } },
});

const sectionTitle = (icon, label) => {
  const Icon = icon;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      <Icon size={16} color="#4338CA" />
      <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{label}</Typography>
    </Box>
  );
};

const PayrollOverviewTab = ({ onNavigateTab }) => {
  const theme = useTheme();
  const notify = useNotification();
  const [payslipSearch, setPayslipSearch] = useState('');

  return (
    <>
      <Grid container spacing={1.5} alignItems="flex-end" sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Period</Typography>
          <FormControl fullWidth size="small">
            <Select defaultValue="2026">
              <MenuItem value="2026">Current Year (2026)</MenuItem>
              <MenuItem value="2025">Previous Year (2025)</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3.5 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>or Custom Range</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <TextField size="small" type="month" defaultValue="2026-01" sx={{ flex: 1 }} />
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>To</Typography>
            <TextField size="small" type="month" defaultValue="2026-11" sx={{ flex: 1 }} />
          </Box>
        </Grid>
        <Grid size={{ xs: 6, sm: 3, md: 2 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Category</Typography>
          <FormControl fullWidth size="small">
            <Select defaultValue="All">
              <MenuItem value="All">All Staff</MenuItem>
              <MenuItem value="Teaching">Teaching</MenuItem>
              <MenuItem value="Non-Teaching">Non-Teaching</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 6, sm: 3, md: 2 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Grade</Typography>
          <FormControl fullWidth size="small">
            <Select defaultValue="All">
              <MenuItem value="All">All Grades</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 12, md: 2 }}>
          <Button
            fullWidth
            variant="contained"
            startIcon={<IconPlayerPlay size={16} />}
            onClick={() => notify.success('Report generated.')}
            sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700, whiteSpace: 'nowrap' }}
          >
            Generate Report
          </Button>
        </Grid>
      </Grid>

      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        {[
          { label: 'Total Staff', value: REPORT_TOTALS.totalStaff, icon: IconStack2, colorIndex: 0 },
          { label: 'Total Earnings (Gross)', value: `₦${nf.format(REPORT_TOTALS.totalEarnings)}`, icon: IconTrendingUp, colorIndex: 1 },
          { label: 'Total Deductions', value: `₦${nf.format(REPORT_TOTALS.totalDeductions)}`, icon: IconTrendingUp, colorIndex: 4 },
          { label: 'Total Net Pay', value: `₦${nf.format(REPORT_TOTALS.netPay)}`, icon: IconTrendingUp, colorIndex: 1 },
        ].map((c) => (
          <Grid key={c.label} size={{ xs: 12, sm: 6, md: 3 }}>
            <StatCard align="left" accent label={c.label} count={c.value} icon={c.icon} colorIndex={c.colorIndex} />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Grid container spacing={1.5} alignItems="stretch">
            <Grid size={{ xs: 12, md: 6 }} sx={{ display: 'flex' }}>
              <ParentCard title={sectionTitle(IconTrendingUp, 'Payroll Trend (Jan – Nov 2026)')} sx={cardSx(theme)}>
                <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <PayrollTrendChart data={MONTHLY_TREND} height={260} />
                </Box>
              </ParentCard>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }} sx={{ display: 'flex' }}>
              <ParentCard title={sectionTitle(IconChartDonut3, 'Payroll Distribution (Jan – Nov 2026)')} sx={cardSx(theme)}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1 }}>
                  <Box sx={{ width: 180, flexShrink: 0 }}>
                    <ReusableDonutChart
                      data={CATEGORY_BREAKDOWN}
                      dataKey="value"
                      height={180}
                      innerRadius={55}
                      outerRadius={84}
                      centerValue={`₦${(REPORT_TOTALS.netPay / 1000000).toFixed(2)}M`}
                      centerTitle="Net Pay"
                      valueFormatter={(v) => `${v}%`}
                      tooltipFormatter={(value, name) => [`${value}%`, name]}
                    />
                  </Box>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, flex: 1, minWidth: 0 }}>
                    {CATEGORY_BREAKDOWN.map((d) => (
                      <LegendItem key={d.name} color={d.color} label={`${d.name}`} value={`${d.value}%`} />
                    ))}
                  </Box>
                </Box>
              </ParentCard>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }} sx={{ display: 'flex' }}>
              <ParentCard title={sectionTitle(IconStack2, 'Payroll by Grade (Jan – Nov 2026)')} sx={cardSx(theme)}>
                <Table size="small" sx={{ flex: 1 }}>
                  <TableBody>
                    <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary' } }}>
                      {['Grade', 'Staff Count', 'Total Earnings (₦)', 'Deductions (₦)', 'Net Pay (₦)'].map((h) => (
                        <TableCell component="th" key={h} sx={tdCell}>
                          {h}
                        </TableCell>
                      ))}
                    </TableRow>
                    {PAYROLL_BY_GRADE.map((row) => (
                      <TableRow key={row.grade}>
                        <TableCell sx={{ ...tdCell, fontWeight: 700 }}>{row.grade}</TableCell>
                        <TableCell sx={tdCell}>{row.staffCount}</TableCell>
                        <TableCell sx={tdCell}>{nf.format(row.totalEarnings)}</TableCell>
                        <TableCell sx={tdCell}>{nf.format(row.deductions)}</TableCell>
                        <TableCell sx={{ ...tdCell, fontWeight: 700, color: '#15803D' }}>{nf.format(row.netPay)}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow sx={{ bgcolor: '#DCFCE7' }}>
                      <TableCell sx={{ ...tdCell, fontWeight: 800 }}>Total</TableCell>
                      <TableCell sx={{ ...tdCell, fontWeight: 800 }}>{REPORT_TOTALS.totalStaff}</TableCell>
                      <TableCell sx={{ ...tdCell, fontWeight: 800 }}>₦{nf.format(REPORT_TOTALS.totalEarnings)}</TableCell>
                      <TableCell sx={{ ...tdCell, fontWeight: 800 }}>₦{nf.format(REPORT_TOTALS.totalDeductions)}</TableCell>
                      <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#15803D' }}>₦{nf.format(REPORT_TOTALS.netPay)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </ParentCard>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }} sx={{ display: 'flex' }}>
              <ParentCard title={sectionTitle(IconChartBar, 'Payroll Cost by Category (Jan – Nov 2026)')} sx={cardSx(theme)}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, flex: 1, justifyContent: 'center' }}>
                  {CATEGORY_BREAKDOWN.map((c) => (
                    <Box key={c.name}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
                        <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{c.name}</Typography>
                        <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                          ₦{nf.format(c.amount)} ({c.value}%)
                        </Typography>
                      </Box>
                      <Box sx={{ height: 14, borderRadius: 7, bgcolor: theme.palette.action.hover, overflow: 'hidden' }}>
                        <Box sx={{ height: '100%', width: `${c.value}%`, bgcolor: c.color, borderRadius: 7 }} />
                      </Box>
                    </Box>
                  ))}
                </Box>
              </ParentCard>
            </Grid>
          </Grid>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <InsightsCard title="AI Payroll Insights" badge="AI" items={PAYROLL_OVERVIEW_INSIGHTS} />

            <ParentCard
              title={<Typography sx={{ fontWeight: 700, fontSize: 15 }}>Payment Report & Advice</Typography>}
              sx={{ '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 }, '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } } }}
            >
              <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Report Period</Typography>
              <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
                <Select defaultValue="nov2026">
                  <MenuItem value="nov2026">Nov 2026</MenuItem>
                </Select>
              </FormControl>
              <Button
                fullWidth
                variant="outlined"
                color="inherit"
                startIcon={<IconFileText size={16} />}
                onClick={() => onNavigateTab?.(1)}
                sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, mb: 1 }}
              >
                Generate Payment Report
              </Button>
              <Button
                fullWidth
                variant="contained"
                startIcon={<IconBuildingBank size={16} />}
                onClick={() => onNavigateTab?.(1)}
                sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700 }}
              >
                Generate Payment Advice
              </Button>
            </ParentCard>

            <ParentCard
              title={<Typography sx={{ fontWeight: 700, fontSize: 15 }}>Access Staff Payslip</Typography>}
              sx={{ '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 }, '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } } }}
            >
              <TextField
                fullWidth
                size="small"
                placeholder="Search by staff name or staff ID..."
                value={payslipSearch}
                onChange={(e) => setPayslipSearch(e.target.value)}
                InputProps={{
                  startAdornment: <IconSearch size={16} style={{ marginRight: 6, flexShrink: 0 }} />,
                }}
                sx={{ mb: 1.5 }}
              />
              <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Payslip Period</Typography>
              <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
                <Select defaultValue="nov2026">
                  <MenuItem value="nov2026">Nov 2026</MenuItem>
                </Select>
              </FormControl>
              <Button
                fullWidth
                variant="contained"
                startIcon={<IconSearch size={16} />}
                onClick={() => onNavigateTab?.(2)}
                sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700 }}
              >
                View Payslip
              </Button>
            </ParentCard>
          </Box>
        </Grid>
      </Grid>
    </>
  );
};

export default PayrollOverviewTab;
