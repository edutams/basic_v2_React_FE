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
  Avatar,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Pagination,
  Skeleton,
  Tooltip,
  useTheme,
} from '@mui/material';
import { IconSearch, IconEye, IconPrinter, IconFileDownload, IconMail, IconUsers, IconFileText } from '@tabler/icons';
import ParentCard from '@/components/shared/ParentCard';
import InsightsCard from '@/pages/tenant/finance/reports/components/InsightsCard';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';
import { useNotification } from 'src/hooks/useNotification';
import salaryStructureApi from '@/api/tenant/payroll/salaryStructureApi';
import payrollReportsApi from '@/api/tenant/payroll/payrollReportsApi';
import { CATEGORY_META } from '../SalaryStructure/mockData';
import { formatPeriodLabel } from '../PayrollProcessing/runStatusMeta';

const thCell = { fontWeight: 700, py: 0.6, px: 1, fontSize: 12 };
const tdCell = { py: 0.5, px: 1, fontSize: 12.5 };
const nf = new Intl.NumberFormat('en-NG');
const ROWS_PER_PAGE = 5;
const AVATAR_PALETTE = ['#2563EB', '#16A34A', '#9333EA', '#D97706', '#DC2626'];
const periodKey = (periodMonth, payrollType) => `${periodMonth}|${payrollType}`;

const StaffPayslipAccessTab = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const notify = useNotification();

  const [periods, setPeriods] = useState([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [grades, setGrades] = useState([]);
  const [page, setPage] = useState(1);
  const [selectedStaff, setSelectedStaff] = useState(null);

  const [run, setRun] = useState(null);
  const [payslips, setPayslips] = useState([]);
  const [payslipsMeta, setPayslipsMeta] = useState({ total: 0, lastPage: 1 });
  const [loadingPayslips, setLoadingPayslips] = useState(false);

  const [printing, setPrinting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [emailConfirmOpen, setEmailConfirmOpen] = useState(false);
  const [emailing, setEmailing] = useState(false);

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
    payrollReportsApi
      .getOverview({ periodMonth: selectedPeriodMonth, payrollType: selectedPayrollType })
      .then(({ run: r }) => setRun(r))
      .catch(() => notify.error('Failed to load payroll totals.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPeriodMonth, selectedPayrollType]);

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
        page,
        perPage: ROWS_PER_PAGE,
      })
      .then(({ data, meta }) => {
        setPayslips(data);
        setPayslipsMeta({ total: meta.total, lastPage: meta.last_page });
      })
      .catch(() => notify.error('Failed to load staff payslips.'))
      .finally(() => setLoadingPayslips(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPeriodMonth, selectedPayrollType, debouncedSearchQuery, categoryFilter, gradeFilter, page]);

  // Default to the first visible row, same convention as Salary Structure's
  // Grade Assignment staff table.
  useEffect(() => {
    if (payslips.length === 0) {
      setSelectedStaff(null);
      return;
    }
    const stillVisible = selectedStaff && payslips.some((s) => s.id === selectedStaff.id);
    if (!stillVisible) setSelectedStaff(payslips[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payslips]);

  const periodLabel = run ? formatPeriodLabel(run.periodMonth) : '—';
  const publishedCount = payslips.filter((p) => p.publishedAt).length;

  const handlePrint = async () => {
    if (!selectedStaff) return;
    setPrinting(true);
    try {
      const blob = await payrollReportsApi.getPayslipPdf(selectedStaff.id, 'inline');
      window.open(URL.createObjectURL(blob), '_blank');
    } catch (error) {
      notify.error('Failed to load payslip.');
    } finally {
      setPrinting(false);
    }
  };

  const handleDownload = async () => {
    if (!selectedStaff) return;
    setDownloading(true);
    try {
      const blob = await payrollReportsApi.getPayslipPdf(selectedStaff.id, 'download');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `payslip-${selectedStaff.staffId || selectedStaff.id}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      notify.error('Failed to download payslip.');
    } finally {
      setDownloading(false);
    }
  };

  const handleEmailPayslip = async () => {
    if (!selectedStaff) return;
    setEmailing(true);
    try {
      await payrollReportsApi.emailPayslip(selectedStaff.id);
      notify.success(`Payslip emailed to ${selectedStaff.email}.`);
    } catch (error) {
      notify.error(error.response?.data?.message || 'Failed to email payslip.');
    } finally {
      setEmailing(false);
    }
  };

  const insights = useMemo(() => {
    if (!run) return [];
    const publishedPct = run.staffCount > 0 ? Math.round((publishedCount / Math.max(payslips.length, 1)) * 100) : 0;
    const avgNet = run.staffCount > 0 ? run.totalNet / run.staffCount : 0;
    return [
      { text: `${run.staffCount} staff have payslips for ${periodLabel}.` },
      { text: `Average net pay per staff: ₦${nf.format(Math.round(avgNet))}.` },
      { text: `Total payroll (net): ₦${nf.format(run.totalNet)}.` },
    ];
  }, [run, periodLabel, publishedCount, payslips.length]);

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
          <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Grade</Typography>
          <FormControl fullWidth size="small">
            <Select value={gradeFilter} onChange={(e) => { setGradeFilter(e.target.value); setPage(1); }}>
              <MenuItem value="All">All Grades</MenuItem>
              {grades.map((g) => (
                <MenuItem key={g.id} value={g.id}>
                  {g.gradeLevel}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <ParentCard
            title={<Typography sx={{ fontWeight: 700, fontSize: 15 }}>Staff List ({payslipsMeta.total})</Typography>}
            sx={{ '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 }, '& .MuiCardContent-root': { p: 1.5, '&:last-child': { pb: 1.5 } } }}
          >
            <TextField
              fullWidth
              size="small"
              placeholder="Search by staff name or staff ID..."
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
              sx={{ mb: 1.5 }}
            />
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: isDark ? 'rgba(99,102,241,0.16)' : '#E0E7FF' }}>
                    <TableCell sx={thCell}>#</TableCell>
                    <TableCell sx={thCell}>Staff Name</TableCell>
                    <TableCell sx={thCell}>Grade</TableCell>
                    <TableCell sx={thCell}>Category</TableCell>
                    <TableCell sx={thCell} align="center">
                      Action
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loadingPayslips ? (
                    Array.from({ length: ROWS_PER_PAGE }).map((_, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: 5 }).map((__, j) => (
                          <TableCell key={j} sx={tdCell}>
                            <Skeleton variant="text" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : (
                    payslips.map((row, idx) => {
                      const meta = CATEGORY_META[row.category];
                      const active = selectedStaff?.id === row.id;
                      return (
                        <TableRow key={row.id} hover selected={active} onClick={() => setSelectedStaff(row)} sx={{ cursor: 'pointer' }}>
                          <TableCell sx={{ ...tdCell, color: 'text.secondary' }}>{(page - 1) * ROWS_PER_PAGE + idx + 1}</TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 600 }}>{row.name}</TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 700 }}>{row.gradeLevel}</TableCell>
                          <TableCell sx={tdCell}>
                            <Chip label={row.category} size="small" sx={{ bgcolor: meta.bg, color: meta.color, fontWeight: 700, borderRadius: '8px', fontSize: 10.5 }} />
                          </TableCell>
                          <TableCell sx={tdCell} align="center">
                            <IconButton size="small" onClick={(e) => { e.stopPropagation(); setSelectedStaff(row); }}>
                              <IconEye size={16} />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <Box sx={{ display: 'flex', justifyContent: 'center', pt: 1.5 }}>
              <Pagination count={payslipsMeta.lastPage} page={page} onChange={(_, v) => setPage(v)} shape="rounded" color="primary" size="small" />
            </Box>
          </ParentCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <ParentCard
            title={<Typography sx={{ fontWeight: 700, fontSize: 15 }}>Staff Payslip</Typography>}
            codeModel={
              selectedStaff?.publishedAt ? (
                <Chip label="Published" size="small" icon={<IconFileText size={13} />} sx={{ bgcolor: '#DCFCE7', color: '#15803D', fontWeight: 700 }} />
              ) : (
                <Chip label="Not Published" size="small" icon={<IconFileText size={13} />} sx={{ bgcolor: theme.palette.action.hover, color: 'text.secondary', fontWeight: 700 }} />
              )
            }
            sx={{ '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 }, '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } } }}
          >
            {selectedStaff && (
              <>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                    <Avatar
                      sx={{
                        width: 44,
                        height: 44,
                        bgcolor: `${AVATAR_PALETTE[selectedStaff.id % AVATAR_PALETTE.length]}22`,
                        color: AVATAR_PALETTE[selectedStaff.id % AVATAR_PALETTE.length],
                      }}
                    >
                      {selectedStaff.name.split(' ')[1]?.[0] || selectedStaff.name[0]}
                    </Avatar>
                    <Box>
                      <Typography sx={{ fontWeight: 700, fontSize: 14.5 }}>{selectedStaff.name}</Typography>
                      <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>
                        Staff ID: {selectedStaff.staffId} &nbsp;|&nbsp; Grade: {selectedStaff.gradeLevel} &nbsp;|&nbsp; Category:{' '}
                        {selectedStaff.category}
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ textAlign: 'right' }}>
                    <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>Payslip for</Typography>
                    <Typography sx={{ fontWeight: 700, fontSize: 12.5 }}>{periodLabel}</Typography>
                  </Box>
                </Box>

                <Grid container spacing={1.5} sx={{ mb: 1.5 }} alignItems="stretch">
                  <Grid size={6} sx={{ display: 'flex' }}>
                    <Box
                      sx={{
                        border: `1px solid ${theme.palette.divider}`,
                        borderRadius: '10px',
                        width: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden',
                      }}
                    >
                      <Box sx={{ bgcolor: isDark ? 'rgba(22,163,74,0.16)' : '#ECFDF5', px: 1.5, py: 1 }}>
                        <Typography sx={{ fontWeight: 700, fontSize: 12.5, color: '#15803D' }}>+ Earnings (₦)</Typography>
                      </Box>
                      <Box sx={{ p: 1.5, flex: 1, display: 'flex', flexDirection: 'column' }}>
                        {[
                          ['Basic Salary', selectedStaff.basicSalary],
                          ['Housing Allowance', selectedStaff.housingAllowance],
                          ['Transport Allowance', selectedStaff.transportAllowance],
                          ['Responsibility Allow.', selectedStaff.responsibilityAllowance],
                          ['Other Earnings', selectedStaff.otherEarnings],
                        ].map(([k, v]) => (
                          <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.4 }}>
                            <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{k}</Typography>
                            <Typography sx={{ fontSize: 11.5 }}>{nf.format(v)}</Typography>
                          </Box>
                        ))}
                        <Box
                          sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            bgcolor: isDark ? 'rgba(22,163,74,0.16)' : '#ECFDF5',
                            borderRadius: '6px',
                            px: 1,
                            py: 0.75,
                            mt: 'auto',
                          }}
                        >
                          <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#15803D' }}>Gross Earnings</Typography>
                          <Typography sx={{ fontSize: 12, fontWeight: 800, color: '#15803D' }}>{nf.format(selectedStaff.totalEarnings)}</Typography>
                        </Box>
                      </Box>
                    </Box>
                  </Grid>
                  <Grid size={6} sx={{ display: 'flex' }}>
                    <Box
                      sx={{
                        border: `1px solid ${theme.palette.divider}`,
                        borderRadius: '10px',
                        width: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden',
                      }}
                    >
                      <Box sx={{ bgcolor: isDark ? 'rgba(220,38,38,0.16)' : '#FEF2F2', px: 1.5, py: 1 }}>
                        <Typography sx={{ fontWeight: 700, fontSize: 12.5, color: '#B91C1C' }}>- Deductions (₦)</Typography>
                      </Box>
                      <Box sx={{ p: 1.5, flex: 1, display: 'flex', flexDirection: 'column' }}>
                        {[
                          ['PAYE (Tax)', selectedStaff.paye],
                          ['Pension', selectedStaff.pension],
                          ['NHIS', selectedStaff.nhis],
                          ['Union Dues', selectedStaff.unionDues],
                          ['Other Deductions', selectedStaff.otherDeductions],
                        ].map(([k, v]) => (
                          <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.4 }}>
                            <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{k}</Typography>
                            <Typography sx={{ fontSize: 11.5 }}>{nf.format(v)}</Typography>
                          </Box>
                        ))}
                        <Box
                          sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            bgcolor: isDark ? 'rgba(220,38,38,0.16)' : '#FEF2F2',
                            borderRadius: '6px',
                            px: 1,
                            py: 0.75,
                            mt: 'auto',
                          }}
                        >
                          <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#B91C1C' }}>Total Deductions</Typography>
                          <Typography sx={{ fontSize: 12, fontWeight: 800, color: '#B91C1C' }}>{nf.format(selectedStaff.totalDeductions)}</Typography>
                        </Box>
                      </Box>
                    </Box>
                  </Grid>
                </Grid>

                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    bgcolor: theme.palette.primary.main,
                    color: '#fff',
                    borderRadius: '10px',
                    px: 2,
                    py: 1.25,
                    mb: 1.5,
                  }}
                >
                  <Typography sx={{ fontWeight: 700, fontSize: 13.5 }}>Net Pay (₦)</Typography>
                  <Typography sx={{ fontWeight: 800, fontSize: 17 }}>{nf.format(selectedStaff.netPay)}</Typography>
                </Box>

                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button
                    fullWidth
                    variant="contained"
                    startIcon={<IconPrinter size={16} />}
                    disabled={printing}
                    onClick={handlePrint}
                    sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700 }}
                  >
                    {printing ? 'Loading...' : 'Print Payslip'}
                  </Button>
                  <Button
                    fullWidth
                    variant="outlined"
                    color="inherit"
                    startIcon={<IconFileDownload size={16} />}
                    disabled={downloading}
                    onClick={handleDownload}
                    sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                  >
                    {downloading ? 'Downloading...' : 'Download PDF'}
                  </Button>
                  <Tooltip title={!selectedStaff.email ? 'Staff has no email on file.' : ''} disableHoverListener={Boolean(selectedStaff.email)}>
                    <span style={{ width: '100%' }}>
                      <Button
                        fullWidth
                        variant="outlined"
                        color="inherit"
                        startIcon={<IconMail size={16} />}
                        disabled={!selectedStaff.email || emailing}
                        onClick={() => setEmailConfirmOpen(true)}
                        sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                      >
                        Email Payslip
                      </Button>
                    </span>
                  </Tooltip>
                </Box>
              </>
            )}
          </ParentCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 3 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <ParentCard
              title={<Typography sx={{ fontWeight: 700, fontSize: 15 }}>Payslip Access</Typography>}
              sx={{ '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 }, '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } } }}
            >
              <Typography sx={{ fontSize: 12, color: 'text.secondary', mb: 1.5 }}>
                Search and view the payslip of any staff for a selected payroll period.
              </Typography>
              {[
                ['Selected Period:', periodLabel],
                ['Total Staff:', run?.staffCount ?? 0],
              ].map(([k, v]) => (
                <Box key={k} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
                  <IconUsers size={14} color="#4338CA" />
                  <Typography sx={{ fontSize: 12, color: 'text.secondary', flex: 1 }}>{k}</Typography>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>{v}</Typography>
                </Box>
              ))}
            </ParentCard>

            <InsightsCard title="Payslip Access Insights" items={insights} />
          </Box>
        </Grid>
      </Grid>

      <ConfirmationDialog
        open={emailConfirmOpen}
        onClose={() => setEmailConfirmOpen(false)}
        onConfirm={handleEmailPayslip}
        title="Email Payslip"
        message={`Email this payslip to ${selectedStaff?.name ?? 'this staff member'} at ${selectedStaff?.email ?? '—'}?`}
        severity="info"
        confirmText="Send"
      />
    </>
  );
};

export default StaffPayslipAccessTab;
