import React, { useEffect, useMemo, useState } from 'react';
import { Box, Typography, Grid, Button, TextField, Select, MenuItem, FormControl, Table, TableBody, TableCell, TableRow, useTheme } from '@mui/material';
import {
  IconPlayerPlay,
  IconTrendingUp,
  IconTrendingDown,
  IconChartDonut3,
  IconStack2,
  IconChartBar,
  IconBuildingBank,
  IconSearch,
  IconFileText,
  IconWallet,
} from '@tabler/icons';
import ParentCard from '@/components/shared/ParentCard';
import StatCard from '@/components/shared/StatCard';
import ReusableDonutChart from '@/components/shared/charts/ReusableDonutChart';
import { LegendItem } from '@/pages/tenant/school-dashboard/AdminDashboard/common';
import InsightsCard from '@/pages/tenant/finance/reports/components/InsightsCard';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';
import { useNotification } from 'src/hooks/useNotification';
import salaryStructureApi from '@/api/tenant/payroll/salaryStructureApi';
import payrollReportsApi from '@/api/tenant/payroll/payrollReportsApi';
import PayrollTrendChart from './PayrollTrendChart';
import { formatPeriodLabel } from '../PayrollProcessing/runStatusMeta';

const nf = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tdCell = { py: 0.6, px: 1, fontSize: 12.5 };
const CATEGORY_COLORS = { Teaching: '#2563EB', 'Non-Teaching': '#9333EA' };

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

const periodKey = (periodMonth, payrollType) => `${periodMonth}|${payrollType}`;

const PayrollOverviewTab = ({ onNavigateTab }) => {
  const theme = useTheme();
  const notify = useNotification();

  const [periods, setPeriods] = useState([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [grades, setGrades] = useState([]);
  const [trendFrom, setTrendFrom] = useState('');
  const [trendTo, setTrendTo] = useState('');

  const [run, setRun] = useState(null);
  const [categoryBreakdown, setCategoryBreakdown] = useState([]);
  const [payrollByGrade, setPayrollByGrade] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [generateConfirmOpen, setGenerateConfirmOpen] = useState(false);
  const [loadingOverview, setLoadingOverview] = useState(false);

  useEffect(() => {
    salaryStructureApi.getGrades().then(setGrades).catch(() => setGrades([]));
    payrollReportsApi
      .getPeriods()
      .then((list) => {
        setPeriods(list);
        if (list.length > 0) {
          const [year, month] = list[0].periodMonth.split('-');
          setSelectedKey(periodKey(list[0].periodMonth, list[0].payrollType));
          setTrendFrom(`${year}-01`);
          setTrendTo(`${year}-${month}`);
        }
      })
      .catch(() => notify.error('Failed to load payroll periods.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [selectedPeriodMonth, selectedPayrollType] = selectedKey ? selectedKey.split('|') : [null, null];

  useEffect(() => {
    if (!selectedPeriodMonth || !selectedPayrollType) return;
    setLoadingOverview(true);
    payrollReportsApi
      .getOverview({ periodMonth: selectedPeriodMonth, payrollType: selectedPayrollType, category: categoryFilter, gradeId: gradeFilter })
      .then(({ run: r, categoryBreakdown: cb, payrollByGrade: pbg }) => {
        setRun(r);
        setCategoryBreakdown(cb);
        setPayrollByGrade(pbg);
      })
      .catch(() => notify.error('Failed to load payroll overview.'))
      .finally(() => setLoadingOverview(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPeriodMonth, selectedPayrollType, categoryFilter, gradeFilter, refreshKey]);

  const runGenerateReport = () => {
    setRefreshKey((k) => k + 1);
    notify.success('Report generated.');
  };

  useEffect(() => {
    if (!trendFrom || !trendTo || !selectedPayrollType) return;
    payrollReportsApi
      .getTrend({ from: trendFrom, to: trendTo, payrollType: selectedPayrollType })
      .then(setTrendData)
      .catch(() => notify.error('Failed to load payroll trend.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trendFrom, trendTo, selectedPayrollType]);

  const donutData = useMemo(
    () => categoryBreakdown.map((c) => ({ name: c.name, value: c.percentage, amount: c.amount, color: CATEGORY_COLORS[c.name] || '#64748B' })),
    [categoryBreakdown],
  );

  const insights = useMemo(() => {
    if (!run) return [];
    const items = [];
    const deductionsPct = run.totalGross > 0 ? ((run.totalDeductions / run.totalGross) * 100).toFixed(1) : '0.0';
    items.push({ text: `Payroll cost for ${formatPeriodLabel(run.periodMonth)} is ₦${nf.format(run.totalGross)} across ${run.staffCount} staff.` });
    items.push({ text: `Deductions account for ${deductionsPct}% of total earnings (₦${nf.format(run.totalDeductions)}).` });
    if (payrollByGrade.length > 0) {
      const top = payrollByGrade[0];
      const pct = run.totalNet > 0 ? ((top.netPay / run.totalNet) * 100).toFixed(1) : '0.0';
      items.push({ text: `Grade ${top.gradeLevel} has the highest payroll cost (₦${nf.format(top.netPay)}, ${pct}%).` });
    }
    return items;
  }, [run, payrollByGrade]);

  const periodLabel = run ? formatPeriodLabel(run.periodMonth) : '—';
  const trendLabel = trendFrom && trendTo ? `${formatPeriodLabel(trendFrom)} – ${formatPeriodLabel(trendTo)}` : '';

  return (
    <>
      <Grid container spacing={1.5} alignItems="flex-end" sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Period</Typography>
          <FormControl fullWidth size="small">
            <Select value={selectedKey} onChange={(e) => setSelectedKey(e.target.value)} displayEmpty>
              {periods.length === 0 && <MenuItem value="">No payroll generated yet</MenuItem>}
              {periods.map((p) => (
                <MenuItem key={periodKey(p.periodMonth, p.payrollType)} value={periodKey(p.periodMonth, p.payrollType)}>
                  {p.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Trend Range</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <TextField size="small" type="month" value={trendFrom} onChange={(e) => setTrendFrom(e.target.value)} sx={{ flex: 1 }} />
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>To</Typography>
            <TextField size="small" type="month" value={trendTo} onChange={(e) => setTrendTo(e.target.value)} sx={{ flex: 1 }} />
          </Box>
        </Grid>
        <Grid size={{ xs: 6, sm: 3, md: 2 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Category</Typography>
          <FormControl fullWidth size="small">
            <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <MenuItem value="All">All Staff</MenuItem>
              <MenuItem value="Teaching">Teaching</MenuItem>
              <MenuItem value="Non-Teaching">Non-Teaching</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 6, sm: 3, md: 2 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Grade</Typography>
          <FormControl fullWidth size="small">
            <Select value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value)}>
              <MenuItem value="All">All Grades</MenuItem>
              {grades.map((g) => (
                <MenuItem key={g.id} value={g.id}>
                  {g.gradeLevel}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 12, md: 2 }}>
          <Button
            fullWidth
            variant="contained"
            startIcon={<IconPlayerPlay size={16} />}
            disabled={!selectedPeriodMonth}
            onClick={() => setGenerateConfirmOpen(true)}
            sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700, whiteSpace: 'nowrap' }}
          >
            Generate Report
          </Button>
        </Grid>
      </Grid>

      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        {[
          { label: 'Total Staff', value: run?.staffCount ?? 0, icon: IconStack2, colorIndex: 0, subtitle: 'Staff included in this payroll run' },
          { label: 'Total Earnings (Gross)', value: `₦${nf.format(run?.totalGross ?? 0)}`, icon: IconTrendingUp, colorIndex: 1, subtitle: 'Sum of every earning component, before deductions' },
          { label: 'Total Deductions', value: `₦${nf.format(run?.totalDeductions ?? 0)}`, icon: IconTrendingDown, colorIndex: 4, subtitle: 'Total withheld across all staff' },
          { label: 'Total Net Pay', value: `₦${nf.format(run?.totalNet ?? 0)}`, icon: IconWallet, colorIndex: 2, subtitle: 'Amount actually paid out to staff' },
        ].map((c) => (
          <Grid key={c.label} size={{ xs: 12, sm: 6, md: 3 }}>
            <StatCard
              align="left"
              accent
              label={c.label}
              count={c.value}
              icon={c.icon}
              colorIndex={c.colorIndex}
              subtitle={c.subtitle}
              subtitleAfterValue
              reserveProgressRow={false}
              loading={loadingOverview}
            />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Grid container spacing={1.5} alignItems="stretch">
            <Grid size={{ xs: 12, md: 6 }} sx={{ display: 'flex' }}>
              <ParentCard title={sectionTitle(IconTrendingUp, `Payroll Trend (${trendLabel})`)} sx={cardSx(theme)}>
                <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <PayrollTrendChart data={trendData} height={260} />
                </Box>
              </ParentCard>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }} sx={{ display: 'flex' }}>
              <ParentCard title={sectionTitle(IconChartDonut3, `Payroll Distribution (${periodLabel})`)} sx={cardSx(theme)}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1 }}>
                  <Box sx={{ width: 180, flexShrink: 0 }}>
                    <ReusableDonutChart
                      data={donutData}
                      dataKey="value"
                      height={180}
                      innerRadius={55}
                      outerRadius={84}
                      centerValue={`₦${((run?.totalNet ?? 0) / 1000000).toFixed(2)}M`}
                      centerTitle="Net Pay"
                      valueFormatter={(v) => `${v}%`}
                      tooltipFormatter={(value, name) => [`${value}%`, name]}
                    />
                  </Box>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, flex: 1, minWidth: 0 }}>
                    {donutData.map((d) => (
                      <LegendItem key={d.name} color={d.color} label={d.name} value={`${d.value}%`} />
                    ))}
                  </Box>
                </Box>
              </ParentCard>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }} sx={{ display: 'flex' }}>
              <ParentCard title={sectionTitle(IconStack2, `Payroll by Grade (${periodLabel})`)} sx={cardSx(theme)}>
                <Table size="small" sx={{ flex: 1 }}>
                  <TableBody>
                    <TableRow sx={{ '& th': { fontWeight: 700, color: 'text.secondary' } }}>
                      {['Grade', 'Staff Count', 'Total Earnings (₦)', 'Deductions (₦)', 'Net Pay (₦)'].map((h) => (
                        <TableCell component="th" key={h} sx={tdCell}>
                          {h}
                        </TableCell>
                      ))}
                    </TableRow>
                    {payrollByGrade.map((row) => (
                      <TableRow key={row.gradeId ?? row.gradeLevel}>
                        <TableCell sx={{ ...tdCell, fontWeight: 700 }}>{row.gradeLevel}</TableCell>
                        <TableCell sx={tdCell}>{row.staffCount}</TableCell>
                        <TableCell sx={tdCell}>{nf.format(row.totalEarnings)}</TableCell>
                        <TableCell sx={tdCell}>{nf.format(row.deductions)}</TableCell>
                        <TableCell sx={{ ...tdCell, fontWeight: 700, color: '#15803D' }}>{nf.format(row.netPay)}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow sx={{ bgcolor: '#DCFCE7' }}>
                      <TableCell sx={{ ...tdCell, fontWeight: 800 }}>Total</TableCell>
                      <TableCell sx={{ ...tdCell, fontWeight: 800 }}>{run?.staffCount ?? 0}</TableCell>
                      <TableCell sx={{ ...tdCell, fontWeight: 800 }}>₦{nf.format(run?.totalGross ?? 0)}</TableCell>
                      <TableCell sx={{ ...tdCell, fontWeight: 800 }}>₦{nf.format(run?.totalDeductions ?? 0)}</TableCell>
                      <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#15803D' }}>₦{nf.format(run?.totalNet ?? 0)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </ParentCard>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }} sx={{ display: 'flex' }}>
              <ParentCard title={sectionTitle(IconChartBar, `Payroll Cost by Category (${periodLabel})`)} sx={cardSx(theme)}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, flex: 1, justifyContent: 'center' }}>
                  {donutData.map((c) => (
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
            <InsightsCard title="Payroll Insights" items={insights} />

            <ParentCard
              title={<Typography sx={{ fontWeight: 700, fontSize: 15 }}>Payment Report & Advice</Typography>}
              sx={{ '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 }, '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } } }}
            >
              <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Report Period</Typography>
              <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
                <Select value={selectedKey} onChange={(e) => setSelectedKey(e.target.value)} displayEmpty>
                  {periods.map((p) => (
                    <MenuItem key={periodKey(p.periodMonth, p.payrollType)} value={periodKey(p.periodMonth, p.payrollType)}>
                      {p.label}
                    </MenuItem>
                  ))}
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
                InputProps={{
                  startAdornment: <IconSearch size={16} style={{ marginRight: 6, flexShrink: 0 }} />,
                }}
                sx={{ mb: 1.5 }}
              />
              <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Payslip Period</Typography>
              <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
                <Select value={selectedKey} onChange={(e) => setSelectedKey(e.target.value)} displayEmpty>
                  {periods.map((p) => (
                    <MenuItem key={periodKey(p.periodMonth, p.payrollType)} value={periodKey(p.periodMonth, p.payrollType)}>
                      {p.label}
                    </MenuItem>
                  ))}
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

      <ConfirmationDialog
        open={generateConfirmOpen}
        onClose={() => setGenerateConfirmOpen(false)}
        onConfirm={runGenerateReport}
        title="Generate Report"
        message={`Generate the payroll overview report for ${periodLabel}?`}
        severity="info"
        confirmText="Generate"
      />
    </>
  );
};

export default PayrollOverviewTab;
