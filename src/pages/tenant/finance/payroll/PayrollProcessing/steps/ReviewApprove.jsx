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
  Checkbox,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Pagination,
  Skeleton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Menu,
  useTheme,
} from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import {
  IconSearch,
  IconFileDownload,
  IconPrinter,
  IconCircleCheck,
  IconTrendingUp,
  IconCalendar,
  IconStack2,
  IconUsers,
  IconClipboardCheck,
  IconDownload,
  IconEye,
  IconReplace,
} from '@tabler/icons';
import StatCard from '@/components/shared/StatCard';
import ParentCard from '@/components/shared/ParentCard';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';
import { useNotification } from 'src/hooks/useNotification';
import salaryStructureApi from '@/api/tenant/payroll/salaryStructureApi';
import payrollProcessingApi from '@/api/tenant/payroll/payrollProcessingApi';
import SubTabPills from '../SubTabPills';
import PayrollInfoBar from '../PayrollInfoBar';
import PayslipBreakdownDialog from '../PayslipBreakdownDialog';
import AdjustOverrideModal from '../AdjustOverrideModal';
import { RUN_STATUS_META, formatPeriodLabel } from '../runStatusMeta';
import { CATEGORY_META } from '../../SalaryStructure/mockData';

// Replaces the old fixed 10-field shape — derives the earning/deduction
// column set from whatever components are actually present across the
// currently-loaded payslips (a union, not an intersection, in first-seen
// order — the backend already orders each payslip's own `components` by
// display_order).
const deriveComponentColumns = (rows) => {
  const earnings = [];
  const deductions = [];
  const seen = new Set();
  rows.forEach((row) => {
    (row.components || []).forEach((c) => {
      if (seen.has(c.name)) return;
      seen.add(c.name);
      (c.category === 'earning' ? earnings : deductions).push(c.name);
    });
  });
  return { earnings, deductions };
};

const componentAmount = (row, name) => row.components?.find((c) => c.name === name)?.amount ?? 0;

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

const TABLE_HEAD_BG = (isDark) => (isDark ? 'rgba(99,102,241,0.16)' : '#E0E7FF');

const thCell = { fontWeight: 700, py: 0.75, px: 1.25 };
const tdCell = { py: 0.5, px: 1.25 };
const nf = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ROWS_PER_PAGE = 8;

const SUB_TABS = [
  { value: 'details', label: 'Payroll Details' },
  { value: 'deductions', label: 'Deductions Summary' },
  { value: 'earnings', label: 'Earnings Summary' },
];

const ReviewApprove = ({ run, setRun, onAdvance }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const fixedColBg = isDark ? 'rgba(255,255,255,0.04)' : '#EEF2FF';

  const notify = useNotification();

  const [subTab, setSubTab] = useState('details');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [grades, setGrades] = useState([]);
  const [page, setPage] = useState(1);
  const [remarks, setRemarks] = useState(run?.remarks || '');
  const [managementApproved, setManagementApproved] = useState(Boolean(run?.managementApproved));
  const [approving, setApproving] = useState(false);

  const [payslips, setPayslips] = useState([]);
  const [payslipsMeta, setPayslipsMeta] = useState({ total: 0, lastPage: 1 });
  const [payslipsTotals, setPayslipsTotals] = useState({
    totalEarnings: 0,
    totalDeductions: 0,
    netPay: 0,
  });
  const [loadingPayslips, setLoadingPayslips] = useState(false);

  const { earnings: earningColumns, deductions: deductionColumns } = useMemo(
    () => deriveComponentColumns(payslips),
    [payslips],
  );

  const [approveConfirmOpen, setApproveConfirmOpen] = useState(false);

  const [exportPreviewOpen, setExportPreviewOpen] = useState(false);
  const [exportRows, setExportRows] = useState([]);
  const [exportLoading, setExportLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [anchorEl, setAnchorEl] = useState(null);
  const [menuRow, setMenuRow] = useState(null);
  const [viewPayslipRow, setViewPayslipRow] = useState(null);
  const [adjustPayslipRow, setAdjustPayslipRow] = useState(null);

  const handleMenuOpen = (e, row) => {
    e.stopPropagation();
    setAnchorEl(e.currentTarget);
    setMenuRow(row);
  };
  const handleMenuClose = () => setAnchorEl(null);

  useEffect(() => {
    salaryStructureApi
      .getGrades()
      .then(setGrades)
      .catch(() => setGrades([]));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearchQuery(searchQuery), 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (!run) return;
    setLoadingPayslips(true);
    payrollProcessingApi
      .getPayslips(run.id, {
        search: debouncedSearchQuery,
        category: categoryFilter,
        gradeId: gradeFilter,
        page,
        perPage: ROWS_PER_PAGE,
      })
      .then(({ data, meta, totals }) => {
        setPayslips(data);
        setPayslipsMeta({ total: meta.total, lastPage: meta.last_page });
        setPayslipsTotals(totals);
      })
      .catch(() => notify.error('Failed to load payroll staff.'))
      .finally(() => setLoadingPayslips(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run?.id, debouncedSearchQuery, categoryFilter, gradeFilter, page]);

  if (!run) {
    return (
      <Box sx={{ py: 6, textAlign: 'center' }}>
        <Typography sx={{ color: 'text.secondary' }}>
          Generate payroll for this period first.
        </Typography>
      </Box>
    );
  }

  const statusMeta = RUN_STATUS_META[run.status] || RUN_STATUS_META.draft;
  const periodLabel = formatPeriodLabel(run.periodMonth);
  const hasPrevious = run.previousPeriodNetPay != null;
  const variance = hasPrevious ? run.totalNet - run.previousPeriodNetPay : 0;
  const variancePct = hasPrevious
    ? ((variance / run.previousPeriodNetPay) * 100).toFixed(1)
    : '0.0';

  const checklist = [
    `Payroll period is valid (${periodLabel})`,
    `Payroll generated for ${run.staffCount} staff`,
    'Earnings and deductions recorded',
  ];

  const handleApprove = async () => {
    setApproving(true);
    try {
      const updatedRun = await payrollProcessingApi.approve(run.id, {
        remarks,
        managementApproved,
      });
      setRun(updatedRun);
      onAdvance();
    } catch (error) {
      notify.error(error.response?.data?.message || 'Failed to approve payroll.');
    } finally {
      setApproving(false);
    }
  };

  const currentFilters = {
    search: debouncedSearchQuery,
    category: categoryFilter,
    gradeId: gradeFilter,
  };

  const openExportPreview = () => {
    setExportPreviewOpen(true);
    setExportLoading(true);
    payrollProcessingApi
      .getPayslips(run.id, { ...currentFilters, page: 1, perPage: ROWS_PER_PAGE })
      .then(({ data }) => setExportRows(data))
      .catch(() => notify.error('Failed to load export preview.'))
      .finally(() => setExportLoading(false));
  };

  const handleExportDownload = async (format) => {
    setExporting(true);
    try {
      const blob = await payrollProcessingApi.exportPayslips(run.id, { ...currentFilters, format });
      downloadBlob(
        blob,
        `payroll-${run.periodMonth}-${run.payrollType}.${format}`
          .replace(/\s+/g, '-')
          .toLowerCase(),
      );
    } catch (error) {
      notify.error('Failed to export payslips.');
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = async () => {
    let rows = exportRows;
    try {
      const result = await payrollProcessingApi.getPayslips(run.id, {
        ...currentFilters,
        page: 1,
        perPage: ROWS_PER_PAGE,
      });
      rows = result.data;
    } catch (error) {
      notify.error('Failed to load data to print.');
      return;
    }

    const tableRows = rows
      .map(
        (row) =>
          `<tr><td>${row.staffId ?? '—'}</td><td>${row.name ?? '—'}</td><td>${row.category ?? '—'}</td><td>${row.gradeLevel ?? '—'}</td><td>${nf.format(row.totalEarnings)}</td><td>${nf.format(row.totalDeductions)}</td><td>${nf.format(row.netPay)}</td></tr>`,
      )
      .join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>Payroll Report - ${periodLabel}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: Arial, sans-serif; font-size: 13px; color: #111; padding: 24px; }
    h2, h3, p { text-align: center; margin-bottom: 4px; }
    h2 { font-size: 16px; text-transform: uppercase; }
    h3 { font-size: 14px; }
    p  { font-size: 12px; color: #444; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    th { background: #1a1a2e; color: #fff; padding: 8px 10px; text-align: left; font-size: 12px; }
    td { padding: 7px 10px; border-bottom: 1px solid #e5e7eb; font-size: 12px; }
    tr:nth-child(even) td { background: #f9fafb; }
    .footer { margin-top: 24px; font-size: 11px; color: #888; text-align: center; }
    @media print {
      body { padding: 8px; }
      .no-print { display: none !important; }
      @page { margin: 1cm; }
    }
  </style>
</head>
<body>
  <h3>Payroll Report — Review &amp; Approve</h3>
  <p>${periodLabel} — ${run.payrollType}</p>

  <div class="no-print" style="text-align:right; margin-bottom:12px;">
    <button onclick="window.print()"
      style="padding:8px 18px; background:#1a1a2e; color:#fff; border:none; border-radius:6px; cursor:pointer; font-size:13px;">
      🖨️ Print
    </button>
  </div>

  <table>
    <thead><tr><th>Staff ID</th><th>Staff Name</th><th>Category</th><th>Grade</th><th>Total Earnings (₦)</th><th>Total Deductions (₦)</th><th>Net Pay (₦)</th></tr></thead>
    <tbody>${tableRows}</tbody>
  </table>

  <div class="footer">Generated on ${new Date().toLocaleString()}</div>
  <script>window.onload = () => window.print();<\/script>
</body>
</html>`;

    const printWindow = window.open('', '_blank');
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  return (
    <>
      <PayrollInfoBar
        items={[
          { label: 'Payroll Period', value: periodLabel, icon: IconCalendar },
          { label: 'Payroll Type', value: run.payrollType, icon: IconStack2 },
          { label: 'Payroll Staff', value: run.staffCount, icon: IconUsers },
          {
            label: 'Status',
            value: statusMeta.label,
            icon: IconClipboardCheck,
            isStatus: true,
            statusBg: statusMeta.bg,
            statusColor: statusMeta.color,
          },
        ]}
      />

      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        {[
          {
            label: 'Total Earnings (Gross)',
            value: `₦${nf.format(run.totalGross)}`,
            icon: IconTrendingUp,
            colorIndex: 1,
            subtitle: 'Sum of every earning component across all non-excluded payslips.',
          },
          {
            label: 'Total Deductions',
            value: `₦${nf.format(run.totalDeductions)}`,
            icon: IconTrendingUp,
            colorIndex: 4,
            subtitle: 'Sum of every deduction component across all non-excluded payslips.',
          },
          {
            label: 'Staff in Payroll',
            value: run.staffCount,
            icon: IconTrendingUp,
            colorIndex: 0,
            subtitle: 'Staff included in this run (excludes anyone marked Excluded).',
          },
          {
            label: 'Total Net Pay',
            value: `₦${nf.format(run.totalNet)}`,
            icon: IconTrendingUp,
            colorIndex: 1,
            subtitle: 'Gross earnings minus deductions — what staff actually take home.',
          },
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
            />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <SubTabPills tabs={SUB_TABS} value={subTab} onChange={setSubTab} />

          {subTab === 'earnings' || subTab === 'deductions' ? (
            <TableContainer>
              <Table size="small" sx={{ minWidth: 700 }}>
                <TableHead sx={{ bgcolor: TABLE_HEAD_BG(isDark) }}>
                  <TableRow
                    sx={{
                      '& .MuiTableCell-root': {
                        borderBottom: `2px solid ${theme.palette.divider}`,
                      },
                    }}
                  >
                    <TableCell sx={thCell}>Staff ID</TableCell>
                    <TableCell sx={thCell}>Staff Name</TableCell>
                    {(subTab === 'earnings' ? earningColumns : deductionColumns).map((name) => (
                      <TableCell key={name} sx={thCell}>
                        {name}
                      </TableCell>
                    ))}
                    <TableCell sx={thCell}>
                      {subTab === 'earnings' ? 'Total Earnings' : 'Total Deductions'}
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loadingPayslips
                    ? Array.from({ length: ROWS_PER_PAGE }).map((_, i) => (
                        <TableRow key={i}>
                          {Array.from({
                            length:
                              2 +
                              (subTab === 'earnings'
                                ? earningColumns.length
                                : deductionColumns.length) +
                              1,
                          }).map((__, j) => (
                            <TableCell key={j} sx={tdCell}>
                              <Skeleton variant="text" />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))
                    : payslips.map((row) => (
                        <TableRow key={row.id} hover>
                          <TableCell sx={{ ...tdCell, color: 'text.secondary' }}>
                            {row.staffId}
                          </TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 600 }}>{row.name}</TableCell>
                          {(subTab === 'earnings' ? earningColumns : deductionColumns).map(
                            (name) => (
                              <TableCell key={name} sx={tdCell}>
                                {nf.format(componentAmount(row, name))}
                              </TableCell>
                            ),
                          )}
                          <TableCell
                            sx={{
                              ...tdCell,
                              fontWeight: 800,
                              color: subTab === 'earnings' ? '#15803D' : '#B91C1C',
                            }}
                          >
                            {nf.format(
                              subTab === 'earnings' ? row.totalEarnings : row.totalDeductions,
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <>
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
                  sx={{ flex: '1 1 220px', minWidth: 180 }}
                />
                <FormControl size="small" sx={{ width: 150 }}>
                  <Select
                    value={categoryFilter}
                    onChange={(e) => {
                      setCategoryFilter(e.target.value);
                      setPage(1);
                    }}
                  >
                    <MenuItem value="All">Category: All</MenuItem>
                    <MenuItem value="Teaching">Teaching</MenuItem>
                    <MenuItem value="Non-Teaching">Non-Teaching</MenuItem>
                  </Select>
                </FormControl>
                <FormControl size="small" sx={{ width: 130 }}>
                  <Select
                    value={gradeFilter}
                    onChange={(e) => {
                      setGradeFilter(e.target.value);
                      setPage(1);
                    }}
                  >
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
                  onClick={openExportPreview}
                  sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                >
                  Export Preview
                </Button>
                <Button
                  variant="outlined"
                  color="inherit"
                  startIcon={<IconPrinter size={16} />}
                  onClick={handlePrint}
                  sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                >
                  Print
                </Button>
              </Box>

              <TableContainer>
                <Table size="small" sx={{ minWidth: 900 }}>
                  <TableHead sx={{ bgcolor: TABLE_HEAD_BG(isDark) }}>
                    <TableRow
                      sx={{
                        '& .MuiTableCell-root': {
                          borderBottom: `2px solid ${theme.palette.divider}`,
                        },
                      }}
                    >
                      <TableCell
                        rowSpan={2}
                        sx={{ ...thCell, bgcolor: fixedColBg, verticalAlign: 'middle' }}
                      >
                        #
                      </TableCell>
                      {/* <TableCell sx={thCell}>Staff ID</TableCell> */}
                      <TableCell sx={thCell}>Staff Name</TableCell>
                      <TableCell sx={thCell}>Category</TableCell>
                      <TableCell sx={thCell}>Grade</TableCell>
                      <TableCell sx={thCell}>Total Earnings (₦)</TableCell>
                      <TableCell sx={thCell}>Total Deductions (₦)</TableCell>
                      <TableCell sx={thCell}>Net Pay (₦)</TableCell>
                      <TableCell sx={thCell} align="center" />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {loadingPayslips
                      ? Array.from({ length: ROWS_PER_PAGE }).map((_, i) => (
                          <TableRow key={i}>
                            {Array.from({ length: 8 }).map((__, j) => (
                              <TableCell key={j} sx={tdCell}>
                                <Skeleton variant="text" />
                              </TableCell>
                            ))}
                          </TableRow>
                        ))
                      : payslips.map((row, idx) => {
                          const meta = CATEGORY_META[row.category];
                          return (
                            <TableRow key={row.id} hover>
                              <TableCell sx={{ ...tdCell, color: 'text.secondary' }}>
                                {(page - 1) * ROWS_PER_PAGE + idx + 1}
                              </TableCell>
                              {/* <TableCell sx={{ ...tdCell, color: 'text.secondary' }}>
                                {row.staffId}
                              </TableCell> */}
                              <TableCell sx={{ ...tdCell, fontWeight: 600 }}>
                                {row.name}
                                {row.staffId && (
                                  <Typography
                                    component="span"
                                    sx={{ fontSize: 12, fontWeight: 400, color: 'text.secondary' }}
                                  >
                                    {' '}
                                    ({row.staffId})
                                  </Typography>
                                )}
                              </TableCell>
                              <TableCell sx={tdCell}>
                                <Chip
                                  label={row.category}
                                  size="small"
                                  sx={{
                                    bgcolor: meta.bg,
                                    color: meta.color,
                                    fontWeight: 700,
                                    borderRadius: '8px',
                                    fontSize: 11,
                                  }}
                                />
                              </TableCell>
                              <TableCell sx={{ ...tdCell, fontWeight: 700 }}>
                                {row.gradeLevel}
                              </TableCell>
                              <TableCell sx={tdCell}>{nf.format(row.totalEarnings)}</TableCell>
                              <TableCell sx={tdCell}>{nf.format(row.totalDeductions)}</TableCell>
                              <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#15803D' }}>
                                {nf.format(row.netPay)}
                              </TableCell>
                              <TableCell sx={tdCell} align="center">
                                <IconButton size="small" onClick={(e) => handleMenuOpen(e, row)}>
                                  <MoreVertIcon fontSize="small" />
                                </IconButton>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                  </TableBody>
                  <TableBody>
                    <TableRow sx={{ bgcolor: TABLE_HEAD_BG(isDark) }}>
                      <TableCell sx={{ ...tdCell, fontWeight: 800 }} colSpan={4}>
                        Total ({payslipsMeta.total} Staff)
                      </TableCell>
                      <TableCell sx={{ ...tdCell, fontWeight: 700 }}>
                        ₦{nf.format(payslipsTotals.totalEarnings)}
                      </TableCell>
                      <TableCell sx={{ ...tdCell, fontWeight: 700 }}>
                        ₦{nf.format(payslipsTotals.totalDeductions)}
                      </TableCell>
                      <TableCell
                        sx={{ ...tdCell, fontWeight: 800, color: theme.palette.primary.main }}
                      >
                        ₦{nf.format(payslipsTotals.netPay)}
                      </TableCell>
                      <TableCell sx={tdCell} />
                    </TableRow>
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
                <Pagination
                  count={payslipsMeta.lastPage}
                  page={page}
                  onChange={(_, v) => setPage(v)}
                  shape="rounded"
                  color="primary"
                  size="small"
                />
              </Box>
            </>
          )}
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <ParentCard
              title={
                <Typography sx={{ fontWeight: 700, fontSize: 15.5 }}>Approval Checklist</Typography>
              }
              sx={{
                '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 },
                '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } },
              }}
            >
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {checklist.map((item) => (
                  <Box key={item} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <IconCircleCheck size={16} color="#16A34A" />
                    <Typography sx={{ fontSize: 12.5 }}>{item}</Typography>
                  </Box>
                ))}
                <Tooltip title="Check this box to confirm management has reviewed this payroll, then click Approve Payroll below.">
                  <Box
                    onClick={() => setManagementApproved((v) => !v)}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.25,
                      cursor: 'pointer',
                      borderRadius: '8px',
                      px: 0.75,
                      py: 0.5,
                      ...(!managementApproved && {
                        outline: '2px dashed #F59E0B',
                        outlineOffset: '-2px',
                        animation: 'reviewChecklistPulse 2.5s linear infinite',
                        '@keyframes reviewChecklistPulse': {
                          '0%': { outlineColor: '#F59E0B' },
                          '50%': { outlineColor: '#FDBA74' },
                          '100%': { outlineColor: '#F59E0B' },
                        },
                      }),
                    }}
                  >
                    <Checkbox
                      size="small"
                      checked={managementApproved}
                      onChange={(e) => setManagementApproved(e.target.checked)}
                      onClick={(e) => e.stopPropagation()}
                      sx={{ p: 0.5 }}
                    />
                    <Typography sx={{ fontSize: 12.5, fontWeight: managementApproved ? 400 : 700 }}>
                      Management approval required
                    </Typography>
                  </Box>
                </Tooltip>
              </Box>
            </ParentCard>

            {hasPrevious && (
              <ParentCard
                title={
                  <Typography sx={{ fontWeight: 700, fontSize: 15.5 }}>
                    Payroll Comparison
                  </Typography>
                }
                sx={{
                  '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 },
                  '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } },
                }}
              >
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
                      Previous Period ({formatPeriodLabel(run.previousPeriodMonth)})
                    </Typography>
                    <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>
                      ₦{nf.format(run.previousPeriodNetPay)}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
                      Current Period ({periodLabel})
                    </Typography>
                    <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>
                      ₦{nf.format(run.totalNet)}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      pt: 0.75,
                      borderTop: `1px dashed ${theme.palette.divider}`,
                    }}
                  >
                    <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>Variance</Typography>
                    <Typography
                      sx={{
                        fontSize: 12.5,
                        fontWeight: 800,
                        color: variance >= 0 ? '#16A34A' : '#DC2626',
                      }}
                    >
                      {variance >= 0 ? '+' : ''}₦{nf.format(variance)} ({variance >= 0 ? '+' : ''}
                      {variancePct}%)
                    </Typography>
                  </Box>
                </Box>
              </ParentCard>
            )}

            <ParentCard sx={{ '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } } }}>
              <Typography sx={{ fontWeight: 700, fontSize: 13.5, mb: 1 }}>
                Remarks (Optional)
              </Typography>
              <TextField
                fullWidth
                multiline
                minRows={3}
                placeholder="Enter approval remarks..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                sx={{ mb: 1.5 }}
              />
              <Tooltip
                title={
                  run.status !== 'generated'
                    ? `This run is already ${(RUN_STATUS_META[run.status] || RUN_STATUS_META.draft).label} and can't be approved again.`
                    : !managementApproved
                      ? 'Check "Management approval required" above before approving.'
                      : ''
                }
                disableHoverListener={run.status === 'generated' && managementApproved}
              >
                <span style={{ display: 'block' }}>
                  <Button
                    fullWidth
                    variant="contained"
                    color="success"
                    disabled={!managementApproved || approving || run.status !== 'generated'}
                    onClick={() => setApproveConfirmOpen(true)}
                    sx={{
                      borderRadius: '8px',
                      textTransform: 'none',
                      fontWeight: 700,
                      py: 1,
                      mb: 1,
                    }}
                  >
                    {approving ? 'Approving...' : 'Approve Payroll'}
                  </Button>
                </span>
              </Tooltip>
              <Button
                fullWidth
                variant="outlined"
                color="inherit"
                onClick={() => notify.info('Sent back for review.')}
                sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
              >
                Send Back for Review
              </Button>
            </ParentCard>
          </Box>
        </Grid>
      </Grid>

      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
        <MenuItem
          onClick={() => {
            setViewPayslipRow(menuRow);
            handleMenuClose();
          }}
        >
          <IconEye size={16} style={{ marginRight: 8 }} />
          View Breakdown
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAdjustPayslipRow(menuRow);
            handleMenuClose();
          }}
        >
          <IconReplace size={16} style={{ marginRight: 8 }} />
          Edit
        </MenuItem>
      </Menu>

      <PayslipBreakdownDialog payslip={viewPayslipRow} onClose={() => setViewPayslipRow(null)} />

      <AdjustOverrideModal
        payslip={adjustPayslipRow}
        run={run}
        onClose={() => setAdjustPayslipRow(null)}
        onSaved={(updatedPayslip) => {
          setPayslips((prev) => prev.map((p) => (p.id === updatedPayslip.id ? updatedPayslip : p)));
          payrollProcessingApi
            .getRun({ periodMonth: run.periodMonth, payrollType: run.payrollType })
            .then(setRun)
            .catch(() => {});
        }}
      />

      <ConfirmationDialog
        open={approveConfirmOpen}
        onClose={() => setApproveConfirmOpen(false)}
        onConfirm={handleApprove}
        title="Approve Payroll"
        message={`Approve payroll for ${periodLabel}? This moves the run to Process Payment and can't be undone from here.`}
        severity="warning"
        confirmText="Approve"
      />

      <Dialog
        open={exportPreviewOpen}
        onClose={() => setExportPreviewOpen(false)}
        maxWidth="md"
        fullWidth
      >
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
                  <TableCell sx={thCell}>Total Earnings (₦)</TableCell>
                  <TableCell sx={thCell}>Total Deductions (₦)</TableCell>
                  <TableCell sx={thCell}>Net Pay (₦)</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {exportLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 7 }).map((__, j) => (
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
                      <TableCell sx={tdCell}>{nf.format(row.totalEarnings)}</TableCell>
                      <TableCell sx={tdCell}>{nf.format(row.totalDeductions)}</TableCell>
                      <TableCell sx={{ ...tdCell, fontWeight: 700 }}>
                        {nf.format(row.netPay)}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                      No staff match the current filters.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setExportPreviewOpen(false)}
            color="inherit"
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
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

export default ReviewApprove;
