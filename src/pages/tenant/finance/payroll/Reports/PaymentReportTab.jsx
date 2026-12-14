import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Typography,
  Grid,
  Button,
  TextField,
  InputAdornment,
  Select,
  MenuItem,
  FormControl,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Pagination,
  Skeleton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  useTheme,
} from '@mui/material';
import {
  IconPlayerPlay,
  IconSearch,
  IconFileDownload,
  IconBuildingBank,
  IconEye,
  IconCircleCheck,
  IconDownload,
  IconStack2,
  IconTrendingUp,
  IconTrendingDown,
  IconWallet,
} from '@tabler/icons';
import ParentCard from '@/components/shared/ParentCard';
import StatCard from '@/components/shared/StatCard';
import InsightsCard from '@/pages/tenant/finance/reports/components/InsightsCard';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';
import { useNotification } from 'src/hooks/useNotification';
import salaryStructureApi from '@/api/tenant/payroll/salaryStructureApi';
import payrollReportsApi from '@/api/tenant/payroll/payrollReportsApi';
import { CATEGORY_META } from '../SalaryStructure/mockData';
import { formatPeriodLabel } from '../PayrollProcessing/runStatusMeta';

const thCell = { fontWeight: 700, py: 0.75, px: 1.25 };
const tdCell = { py: 0.5, px: 1.25 };
const nf = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ROWS_PER_PAGE = 5;

const TABLE_HEAD_BG = (isDark) => (isDark ? 'rgba(99,102,241,0.16)' : '#E0E7FF');
const periodKey = (periodMonth, payrollType) => `${periodMonth}|${payrollType}`;

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

const PaymentReportTab = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const notify = useNotification();

  const [periods, setPeriods] = useState([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [grades, setGrades] = useState([]);
  const [page, setPage] = useState(1);

  const [run, setRun] = useState(null);
  const [loadingRun, setLoadingRun] = useState(false);
  const [payslips, setPayslips] = useState([]);
  const [payslipsMeta, setPayslipsMeta] = useState({ total: 0, lastPage: 1 });
  const [loadingPayslips, setLoadingPayslips] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [generateConfirmOpen, setGenerateConfirmOpen] = useState(false);

  const [exportPreviewOpen, setExportPreviewOpen] = useState(false);
  const [exportRows, setExportRows] = useState([]);
  const [exportLoading, setExportLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [previewingAdvice, setPreviewingAdvice] = useState(false);
  const [downloadingAdvice, setDownloadingAdvice] = useState(false);

  useEffect(() => {
    salaryStructureApi.getGrades().then(setGrades).catch(() => setGrades([]));
    payrollReportsApi
      .getPeriods()
      .then((list) => {
        setPeriods(list);
        if (list.length > 0) setSelectedKey(periodKey(list[0].periodMonth, list[0].payrollType));
      })
      .catch(() => notify.error('Failed to load payroll periods.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearchQuery(searchQuery), 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const [selectedPeriodMonth, selectedPayrollType] = selectedKey ? selectedKey.split('|') : [null, null];

  useEffect(() => {
    if (!selectedPeriodMonth || !selectedPayrollType) return;
    setLoadingRun(true);
    payrollReportsApi
      .getOverview({ periodMonth: selectedPeriodMonth, payrollType: selectedPayrollType })
      .then(({ run: r }) => setRun(r))
      .catch(() => notify.error('Failed to load payroll totals.'))
      .finally(() => setLoadingRun(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPeriodMonth, selectedPayrollType, refreshKey]);

  useEffect(() => {
    if (!selectedPeriodMonth || !selectedPayrollType) return;
    setLoadingPayslips(true);
    payrollReportsApi
      .getPayslips({
        periodMonth: selectedPeriodMonth,
        payrollType: selectedPayrollType,
        search: debouncedSearchQuery,
        category: categoryFilter,
        gradeId: gradeFilter,
        paymentStatus: statusFilter === 'Paid' ? 'paid' : statusFilter === 'Pending' ? 'pending' : undefined,
        page,
        perPage: ROWS_PER_PAGE,
      })
      .then(({ data, meta }) => {
        setPayslips(data);
        setPayslipsMeta({ total: meta.total, lastPage: meta.last_page });
      })
      .catch(() => notify.error('Failed to load payment report.'))
      .finally(() => setLoadingPayslips(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPeriodMonth, selectedPayrollType, debouncedSearchQuery, categoryFilter, gradeFilter, statusFilter, page, refreshKey]);

  const currentFilters = {
    periodMonth: selectedPeriodMonth,
    payrollType: selectedPayrollType,
    search: debouncedSearchQuery,
    category: categoryFilter,
    gradeId: gradeFilter,
    paymentStatus: statusFilter === 'Paid' ? 'paid' : statusFilter === 'Pending' ? 'pending' : undefined,
  };

  const runGenerateReport = () => {
    setRefreshKey((k) => k + 1);
    notify.success('Report generated.');
  };

  const openExportPreview = () => {
    if (!selectedPeriodMonth) return;
    setExportPreviewOpen(true);
    setExportLoading(true);
    payrollReportsApi
      .getPayslips({ ...currentFilters, page: 1, perPage: 500 })
      .then(({ data }) => setExportRows(data))
      .catch(() => notify.error('Failed to load export preview.'))
      .finally(() => setExportLoading(false));
  };

  const handleExportDownload = async (format) => {
    setExporting(true);
    try {
      const blob = await payrollReportsApi.exportPayslips({ ...currentFilters, format });
      downloadBlob(blob, `payment-report-${selectedPeriodMonth}-${selectedPayrollType}.${format}`.replace(/\s+/g, '-').toLowerCase());
    } catch (error) {
      notify.error('Failed to export payment report.');
    } finally {
      setExporting(false);
    }
  };

  const handlePreviewAdvice = async () => {
    if (!selectedPeriodMonth) return;
    setPreviewingAdvice(true);
    try {
      const blob = await payrollReportsApi.getPaymentAdvicePdf({
        periodMonth: selectedPeriodMonth,
        payrollType: selectedPayrollType,
        mode: 'inline',
      });
      window.open(URL.createObjectURL(blob), '_blank');
    } catch (error) {
      notify.error('Failed to load payment advice.');
    } finally {
      setPreviewingAdvice(false);
    }
  };

  const handleDownloadAdvice = async () => {
    if (!selectedPeriodMonth) return;
    setDownloadingAdvice(true);
    try {
      const blob = await payrollReportsApi.getPaymentAdvicePdf({
        periodMonth: selectedPeriodMonth,
        payrollType: selectedPayrollType,
        mode: 'download',
      });
      downloadBlob(blob, `payment-advice-${selectedPeriodMonth}-${selectedPayrollType}.pdf`.replace(/\s+/g, '-').toLowerCase());
    } catch (error) {
      notify.error('Failed to download payment advice.');
    } finally {
      setDownloadingAdvice(false);
    }
  };

  const periodLabel = run ? formatPeriodLabel(run.periodMonth) : '—';

  const insights = useMemo(() => {
    if (!run) return [];
    const deductionsPct = run.totalGross > 0 ? ((run.totalDeductions / run.totalGross) * 100).toFixed(1) : '0.0';
    return [
      { text: `Payroll cost is ₦${nf.format(run.totalNet)} (net) for ${periodLabel}.` },
      { text: `${run.staffCount} staff were paid${run.paymentAdviceNo ? ' successfully' : ''}.` },
      { text: `Deductions account for ${deductionsPct}% of total earnings (₦${nf.format(run.totalDeductions)}).` },
    ];
  }, [run, periodLabel]);

  return (
    <>
      <Grid container spacing={1.5} alignItems="flex-end" sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Report Period</Typography>
          <FormControl fullWidth size="small">
            <Select value={selectedKey} onChange={(e) => { setSelectedKey(e.target.value); setPage(1); }} displayEmpty>
              {periods.length === 0 && <MenuItem value="">No payroll generated yet</MenuItem>}
              {periods.map((p) => (
                <MenuItem key={periodKey(p.periodMonth, p.payrollType)} value={periodKey(p.periodMonth, p.payrollType)}>
                  {p.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 6, sm: 3, md: 2 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Staff Category</Typography>
          <FormControl fullWidth size="small">
            <Select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}>
              <MenuItem value="All">All Staff</MenuItem>
              <MenuItem value="Teaching">Teaching</MenuItem>
              <MenuItem value="Non-Teaching">Non-Teaching</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 6, sm: 3, md: 2 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Payment Status</Typography>
          <FormControl fullWidth size="small">
            <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <MenuItem value="All">All Status</MenuItem>
              <MenuItem value="Paid">Paid</MenuItem>
              <MenuItem value="Pending">Pending</MenuItem>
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
          { label: 'Staff in Payroll', value: run?.staffCount ?? 0, icon: IconStack2, colorIndex: 0, subtitle: 'Staff paid in this payroll run' },
          { label: 'Total Earnings (Gross)', value: `₦${nf.format(run?.totalGross ?? 0)}`, icon: IconTrendingUp, colorIndex: 1, subtitle: 'Total before deductions' },
          { label: 'Total Deductions', value: `₦${nf.format(run?.totalDeductions ?? 0)}`, icon: IconTrendingDown, colorIndex: 4, subtitle: 'Total withheld across all staff' },
          { label: 'Total Payment (Net Pay)', value: `₦${nf.format(run?.totalNet ?? 0)}`, icon: IconWallet, colorIndex: 2, subtitle: 'Actual amount disbursed to staff' },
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
              loading={loadingRun}
            />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 15, mb: 1.25 }}>Payment Report (Staff Schedule)</Typography>

          <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
            <TextField
              size="small"
              placeholder="Search staff by name or staff ID..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <IconSearch size={18} />
                  </InputAdornment>
                ),
              }}
              sx={{ flex: '1 1 200px', minWidth: 160 }}
            />
            <FormControl size="small" sx={{ width: 130 }}>
              <Select value={gradeFilter} onChange={(e) => { setGradeFilter(e.target.value); setPage(1); }}>
                <MenuItem value="All">Grade: All</MenuItem>
                {grades.map((g) => (
                  <MenuItem key={g.id} value={g.id}>
                    {g.gradeLevel}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button
              variant="outlined"
              color="inherit"
              startIcon={<IconFileDownload size={16} />}
              disabled={!selectedPeriodMonth}
              onClick={openExportPreview}
              sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
            >
              Export
            </Button>
          </Box>

          <TableContainer>
            <Table size="small" sx={{ minWidth: 900 }}>
              <TableHead sx={{ bgcolor: TABLE_HEAD_BG(isDark) }}>
                <TableRow sx={{ '& .MuiTableCell-root': { borderBottom: `2px solid ${theme.palette.divider}` } }}>
                  <TableCell sx={thCell}>#</TableCell>
                  <TableCell sx={thCell}>Staff ID</TableCell>
                  <TableCell sx={thCell}>Staff Name</TableCell>
                  <TableCell sx={thCell}>Category</TableCell>
                  <TableCell sx={thCell}>Grade</TableCell>
                  <TableCell sx={thCell}>Bank</TableCell>
                  <TableCell sx={thCell}>Account Number</TableCell>
                  <TableCell sx={thCell}>Net Pay (₦)</TableCell>
                  <TableCell sx={thCell}>Payment Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loadingPayslips ? (
                  Array.from({ length: ROWS_PER_PAGE }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 9 }).map((__, j) => (
                        <TableCell key={j} sx={tdCell}>
                          <Skeleton variant="text" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  payslips.map((row, idx) => {
                    const meta = CATEGORY_META[row.category];
                    return (
                      <TableRow key={row.id} hover>
                        <TableCell sx={{ ...tdCell, color: 'text.secondary' }}>{(page - 1) * ROWS_PER_PAGE + idx + 1}</TableCell>
                        <TableCell sx={{ ...tdCell, color: 'text.secondary' }}>{row.staffId}</TableCell>
                        <TableCell sx={{ ...tdCell, fontWeight: 600 }}>{row.name}</TableCell>
                        <TableCell sx={tdCell}>
                          <Chip label={row.category} size="small" sx={{ bgcolor: meta.bg, color: meta.color, fontWeight: 700, borderRadius: '8px', fontSize: 11 }} />
                        </TableCell>
                        <TableCell sx={{ ...tdCell, fontWeight: 700 }}>{row.gradeLevel}</TableCell>
                        <TableCell sx={tdCell}>{row.bank}</TableCell>
                        <TableCell sx={tdCell}>{row.accountNumber}</TableCell>
                        <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#15803D' }}>{nf.format(row.netPay)}</TableCell>
                        <TableCell sx={tdCell}>
                          <Chip
                            icon={<IconCircleCheck size={13} />}
                            label={row.paymentStatus === 'paid' ? 'Paid' : 'Pending'}
                            size="small"
                            sx={{ bgcolor: '#DCFCE7', color: '#15803D', fontWeight: 700, fontSize: 11 }}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5,
              px: 1,
              pt: 1.5,
            }}
          >
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
              Showing {payslipsMeta.total === 0 ? 0 : (page - 1) * ROWS_PER_PAGE + 1} –{' '}
              {Math.min(page * ROWS_PER_PAGE, payslipsMeta.total)} of {payslipsMeta.total} staff
            </Typography>
            <Pagination count={payslipsMeta.lastPage} page={page} onChange={(_, v) => setPage(v)} shape="rounded" color="primary" size="small" />
          </Box>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <ParentCard
              title={<Typography sx={{ fontWeight: 700, fontSize: 15 }}>Payment Advice (Bank Mandate)</Typography>}
              sx={{ '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 }, '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } } }}
            >
              <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 1.5 }}>
                The official payment advice (mandate letter) sent to the bank for this payroll period.
              </Typography>
              {[
                ['Payroll Period:', periodLabel],
                ['No. of Staff:', run?.staffCount ?? 0],
                ['Advice No.:', run?.paymentAdviceNo || 'Not yet generated'],
                ['Total Payment (Net Pay):', `₦${nf.format(run?.totalNet ?? 0)}`],
              ].map(([k, v]) => (
                <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>{k}</Typography>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>{v}</Typography>
                </Box>
              ))}
              <Button
                fullWidth
                variant="outlined"
                color="inherit"
                startIcon={<IconEye size={16} />}
                disabled={!selectedPeriodMonth || previewingAdvice}
                onClick={handlePreviewAdvice}
                sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, mt: 1.5, mb: 1 }}
              >
                {previewingAdvice ? 'Loading...' : 'Preview Advice'}
              </Button>
              <Button
                fullWidth
                variant="outlined"
                color="inherit"
                startIcon={<IconFileDownload size={16} />}
                disabled={!selectedPeriodMonth || downloadingAdvice}
                onClick={handleDownloadAdvice}
                sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
              >
                {downloadingAdvice ? 'Downloading...' : 'Download PDF'}
              </Button>
            </ParentCard>

            <InsightsCard title="Payment Insights" items={insights} />
          </Box>
        </Grid>
      </Grid>

      <ConfirmationDialog
        open={generateConfirmOpen}
        onClose={() => setGenerateConfirmOpen(false)}
        onConfirm={runGenerateReport}
        title="Generate Report"
        message={`Generate the payment report for ${periodLabel}?`}
        severity="info"
        confirmText="Generate"
      />

      <Dialog open={exportPreviewOpen} onClose={() => setExportPreviewOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Export Preview — {periodLabel}</DialogTitle>
        <DialogContent>
          <TableContainer sx={{ maxHeight: 420 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={thCell}>Staff ID</TableCell>
                  <TableCell sx={thCell}>Staff Name</TableCell>
                  <TableCell sx={thCell}>Category</TableCell>
                  <TableCell sx={thCell}>Grade</TableCell>
                  <TableCell sx={thCell}>Net Pay (₦)</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {exportLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 5 }).map((__, j) => (
                        <TableCell key={j} sx={tdCell}>
                          <Skeleton variant="text" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : exportRows.length > 0 ? (
                  exportRows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell sx={tdCell}>{row.staffId}</TableCell>
                      <TableCell sx={tdCell}>{row.name}</TableCell>
                      <TableCell sx={tdCell}>{row.category}</TableCell>
                      <TableCell sx={tdCell}>{row.gradeLevel}</TableCell>
                      <TableCell sx={{ ...tdCell, fontWeight: 700 }}>{nf.format(row.netPay)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                      No staff match the current filters.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setExportPreviewOpen(false)} color="inherit" sx={{ textTransform: 'none', fontWeight: 600 }}>
            Close
          </Button>
          <Button
            variant="outlined"
            disabled={exporting}
            startIcon={<IconDownload size={16} />}
            onClick={() => handleExportDownload('csv')}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
          >
            Download CSV
          </Button>
          <Button
            variant="contained"
            disabled={exporting}
            startIcon={<IconDownload size={16} />}
            onClick={() => handleExportDownload('pdf')}
            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
          >
            Download PDF
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default PaymentReportTab;
