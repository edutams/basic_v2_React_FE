import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Typography,
  Grid,
  Button,
  Chip,
  TextField,
  Select,
  FormControl,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Menu,
  MenuItem,
  Pagination,
  Skeleton,
  Tooltip,
  useTheme,
} from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import {
  IconPlayerPlay,
  IconRefresh,
  IconUsers,
  IconMoneybag,
  IconCoins,
  IconWallet,
  IconReplace,
  IconUserX,
  IconUserCheck,
  IconEye,
} from '@tabler/icons';
import StatCard from '@/components/shared/StatCard';
import ActionsCard from '@/pages/tenant/finance/reports/components/ActionsCard';
import InsightsCard from '@/pages/tenant/finance/reports/components/InsightsCard';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';
import { useNotification } from 'src/hooks/useNotification';
import payrollProcessingApi from '@/api/tenant/payroll/payrollProcessingApi';
import SubTabPills from '../SubTabPills';
import PayslipBreakdownDialog from '../PayslipBreakdownDialog';
import AdjustOverrideModal from '../AdjustOverrideModal';
import { RUN_STATUS_META, formatPeriodLabel } from '../runStatusMeta';

const thCell = { fontWeight: 700, py: 0.75, px: 1 };
const tdCell = { py: 0.5, px: 1 };
const nf = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ROWS_PER_PAGE = 8;

// Replaces the old fixed 10-field shape: derives the earning/deduction
// column set from whatever components are actually present across the
// currently-loaded payslips, in first-seen order (the backend already
// orders each payslip's own `components` by display_order, so the first
// payslip's order is a reasonable canonical column order) — a union, not
// an intersection, so a payslip missing a component another one has still
// renders every column, just blank/zero for that cell.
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

const SUB_TABS = [
  { value: 'details', label: 'Payroll Details' },
  { value: 'earnings', label: 'Earnings Summary' },
  { value: 'deductions', label: 'Deductions Summary' },
  { value: 'history', label: 'Payroll History' },
];

const GeneratePayroll = ({
  periodMonth,
  payrollType,
  onChangePeriodMonth,
  onChangePayrollType,
  run,
  setRun,
  onAdvance,
}) => {
  const theme = useTheme();
  const notify = useNotification();
  const isDark = theme.palette.mode === 'dark';
  const fixedColBg = isDark ? 'rgba(255,255,255,0.04)' : '#EEF2FF';

  const [generating, setGenerating] = useState(false);
  const [generateConfirmOpen, setGenerateConfirmOpen] = useState(false);
  const [subTab, setSubTab] = useState('details');
  const [page, setPage] = useState(1);
  const [payslips, setPayslips] = useState([]);
  const [payslipsMeta, setPayslipsMeta] = useState({ total: 0, lastPage: 1 });
  const [loadingPayslips, setLoadingPayslips] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [menuRow, setMenuRow] = useState(null);
  const [viewPayslipRow, setViewPayslipRow] = useState(null);
  const [adjustPayslipRow, setAdjustPayslipRow] = useState(null);

  const [periodHistory, setPeriodHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const { earnings: earningColumns, deductions: deductionColumns } = useMemo(
    () => deriveComponentColumns(payslips),
    [payslips],
  );
  const totalColumnCount = 4 + earningColumns.length + deductionColumns.length + 2;

  useEffect(() => {
    if (!run) {
      setPayslips([]);
      return;
    }
    setLoadingPayslips(true);
    payrollProcessingApi
      .getPayslips(run.id, { page, perPage: ROWS_PER_PAGE })
      .then(({ data, meta }) => {
        setPayslips(data);
        setPayslipsMeta({ total: meta.total, lastPage: meta.last_page });
      })
      .catch(() => notify.error('Failed to load payroll staff.'))
      .finally(() => setLoadingPayslips(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run?.id, run?.staffCount, page]);

  useEffect(() => {
    if (subTab !== 'history') return;
    setLoadingHistory(true);
    payrollProcessingApi
      .getPeriodHistory()
      .then(setPeriodHistory)
      .catch(() => notify.error('Failed to load payroll history.'))
      .finally(() => setLoadingHistory(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab]);

  const runGenerate = async () => {
    setGenerating(true);
    try {
      const newRun = await payrollProcessingApi.generate({ periodMonth, payrollType });
      setRun(newRun);
      setPage(1);
      notify.success('Payroll generated.');
    } catch (error) {
      notify.error(error.response?.data?.message || 'Failed to generate payroll.');
    } finally {
      setGenerating(false);
    }
  };

  const requestGenerateConfirm = () => setGenerateConfirmOpen(true);

  const handleMenuOpen = (e, row) => {
    e.stopPropagation();
    setAnchorEl(e.currentTarget);
    setMenuRow(row);
  };
  const handleMenuClose = () => setAnchorEl(null);

  const handleToggleExclude = async (row) => {
    handleMenuClose();
    try {
      const updatedRun = await payrollProcessingApi.toggleExclude(
        run.id,
        row.id,
        !row.excludedFromRun,
      );
      setRun(updatedRun);
      setPayslips((prev) =>
        prev.map((p) => (p.id === row.id ? { ...p, excludedFromRun: !row.excludedFromRun } : p)),
      );
      notify.success(
        row.excludedFromRun
          ? `${row.name} included back in this run.`
          : `${row.name} excluded from this run.`,
      );
    } catch (error) {
      notify.error(error.response?.data?.message || 'Failed to update staff.');
    }
  };

  const statusMeta = RUN_STATUS_META[run?.status] || RUN_STATUS_META.draft;
  const periodLabel = formatPeriodLabel(periodMonth);
  // Once a run has moved past `generated` (reviewed/payment_processed/
  // published), the backend rejects a re-generate outright — disable here
  // too instead of letting the user hit that error after the fact.
  const canGenerate = !run || run.status === 'draft' || run.status === 'generated';
  const lockedReason = `This payroll run has already moved past the generation stage (${statusMeta.label}) and can no longer be regenerated.`;

  const insightItems = run
    ? [
        { text: `Payroll generated for ${run.staffCount} staff.` },
        {
          text: `Total gross: ₦${nf.format(run.totalGross)}. Total deductions: ₦${nf.format(run.totalDeductions)}.`,
        },
        ...(run.previousPeriodNetPay
          ? [
              {
                text: `Net payroll is ${(((run.totalNet - run.previousPeriodNetPay) / run.previousPeriodNetPay) * 100).toFixed(1)}% vs. the previous period (₦${nf.format(run.previousPeriodNetPay)}).`,
              },
            ]
          : []),
      ]
    : [];

  const actionItems = [
    {
      title: 'Process Payment (Bank/Integration)',
      icon: 'database',
      onClick: () => notify.info('Use the Process Payment step once approved.'),
    },
    {
      title: 'Publish Payslips',
      icon: 'chart',
      onClick: () => notify.info('Use the Publish Payslips step once payment is processed.'),
    },
    {
      title: 'Download Payroll Report',
      icon: 'calendar',
      onClick: () => notify.info('Download Payroll Report feature coming soon'),
    },
  ];

  return (
    <>
      <Grid container spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, sm: 4, md: 2.5 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12.5, mb: 0.5 }}>Payroll Month</Typography>
          <TextField
            fullWidth
            size="small"
            type="month"
            value={periodMonth}
            onChange={(e) => onChangePeriodMonth(e.target.value)}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4, md: 2.5 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12.5, mb: 0.5 }}>Payroll Type</Typography>
          <FormControl fullWidth size="small">
            <Select value={payrollType} onChange={(e) => onChangePayrollType(e.target.value)}>
              <MenuItem value="Regular Payroll">Regular Payroll</MenuItem>
              <MenuItem value="13th Month / Bonus">13th Month / Bonus</MenuItem>
              <MenuItem value="Arrears">Arrears</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 12, sm: 4, md: 2 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12.5, mb: 0.5 }}>Status</Typography>
          <Chip
            label={statusMeta.label}
            size="small"
            sx={{
              bgcolor: statusMeta.bg,
              color: statusMeta.color,
              fontWeight: 700,
              borderRadius: '8px',
            }}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4.5 }}>
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              flexWrap: 'wrap',
              justifyContent: { xs: 'flex-start', md: 'flex-end' },
            }}
          >
            <Tooltip title={!canGenerate ? lockedReason : ''} disableHoverListener={canGenerate}>
              <span>
                <Button
                  variant="contained"
                  disabled={generating || !canGenerate}
                  onClick={requestGenerateConfirm}
                  startIcon={<IconPlayerPlay size={16} />}
                  sx={{
                    borderRadius: '8px',
                    textTransform: 'none',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {run ? 'Regenerate Payroll' : 'Generate Payroll'}
                </Button>
              </span>
            </Tooltip>
            {run && (
              <Tooltip title={!canGenerate ? lockedReason : ''} disableHoverListener={canGenerate}>
                <span>
                  <Button
                    variant="outlined"
                    color="inherit"
                    disabled={generating || !canGenerate}
                    onClick={requestGenerateConfirm}
                    startIcon={<IconRefresh size={16} />}
                    sx={{
                      borderRadius: '8px',
                      textTransform: 'none',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Refresh
                  </Button>
                </span>
              </Tooltip>
            )}
          </Box>
        </Grid>
      </Grid>

      {run && (
        <>
          <Grid container spacing={1.5} sx={{ mb: 2 }}>
            {[
              {
                label: 'Payroll Staff',
                value: run.staffCount,
                icon: IconUsers,
                colorIndex: 0,
                subtitle: 'Staff included in this run (excludes anyone marked Excluded).',
              },
              {
                label: 'Total Earnings (Gross)',
                value: `₦${nf.format(run.totalGross)}`,
                icon: IconMoneybag,
                colorIndex: 1,
                subtitle: 'Sum of every earning component across all non-excluded payslips.',
              },
              {
                label: 'Total Deductions',
                value: `₦${nf.format(run.totalDeductions)}`,
                icon: IconWallet,
                colorIndex: 4,
                subtitle: 'Sum of every deduction component across all non-excluded payslips.',
              },
              {
                label: 'Total Net Pay',
                value: `₦${nf.format(run.totalNet)}`,
                icon: IconCoins,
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
                    <TableHead
                      sx={{
                        bgcolor: isDark ? 'rgba(255,255,255,0.06)' : theme.palette.action.hover,
                      }}
                    >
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
              ) : subTab === 'history' ? (
                <TableContainer>
                  <Table size="small" sx={{ minWidth: 700 }}>
                    <TableHead
                      sx={{
                        bgcolor: isDark ? 'rgba(255,255,255,0.06)' : theme.palette.action.hover,
                      }}
                    >
                      <TableRow
                        sx={{
                          '& .MuiTableCell-root': {
                            borderBottom: `2px solid ${theme.palette.divider}`,
                          },
                        }}
                      >
                        <TableCell sx={thCell}>Period</TableCell>
                        <TableCell sx={thCell}>Type</TableCell>
                        <TableCell sx={thCell}>Status</TableCell>
                        <TableCell sx={thCell}>Staff</TableCell>
                        <TableCell sx={thCell}>Total Gross (₦)</TableCell>
                        <TableCell sx={thCell}>Total Net (₦)</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {loadingHistory ? (
                        Array.from({ length: 4 }).map((_, i) => (
                          <TableRow key={i}>
                            {Array.from({ length: 6 }).map((__, j) => (
                              <TableCell key={j} sx={tdCell}>
                                <Skeleton variant="text" />
                              </TableCell>
                            ))}
                          </TableRow>
                        ))
                      ) : periodHistory.length > 0 ? (
                        periodHistory.map((h) => {
                          const meta = RUN_STATUS_META[h.status] || RUN_STATUS_META.draft;
                          return (
                            <TableRow key={h.id} hover>
                              <TableCell sx={tdCell}>{formatPeriodLabel(h.periodMonth)}</TableCell>
                              <TableCell sx={tdCell}>{h.payrollType}</TableCell>
                              <TableCell sx={tdCell}>
                                <Chip
                                  label={meta.label}
                                  size="small"
                                  sx={{
                                    bgcolor: meta.bg,
                                    color: meta.color,
                                    fontWeight: 700,
                                    borderRadius: '8px',
                                  }}
                                />
                              </TableCell>
                              <TableCell sx={tdCell}>{h.staffCount}</TableCell>
                              <TableCell sx={tdCell}>{nf.format(h.totalGross)}</TableCell>
                              <TableCell
                                sx={{
                                  ...tdCell,
                                  fontWeight: 700,
                                  color: theme.palette.primary.main,
                                }}
                              >
                                {nf.format(h.totalNet)}
                              </TableCell>
                            </TableRow>
                          );
                        })
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            align="center"
                            sx={{ py: 3, color: 'text.secondary' }}
                          >
                            No payroll runs yet.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : (
                <>
                  <TableContainer>
                    <Table size="small" sx={{ minWidth: 1250 }}>
                      <TableHead>
                        <TableRow>
                          <TableCell
                            rowSpan={2}
                            sx={{ ...thCell, bgcolor: fixedColBg, verticalAlign: 'middle' }}
                          >
                            #
                          </TableCell>
                          {/* <TableCell
                            rowSpan={2}
                            sx={{ ...thCell, bgcolor: fixedColBg, verticalAlign: 'middle' }}
                          >
                            Staff ID
                          </TableCell> */}
                          <TableCell
                            rowSpan={2}
                            sx={{ ...thCell, bgcolor: fixedColBg, verticalAlign: 'middle' }}
                          >
                            Staff Name
                          </TableCell>
                          <TableCell
                            rowSpan={2}
                            sx={{ ...thCell, bgcolor: fixedColBg, verticalAlign: 'middle' }}
                          >
                            Grade
                          </TableCell>
                          <TableCell
                            align="center"
                            colSpan={Math.max(earningColumns.length, 1) + 1}
                            sx={{ ...thCell, bgcolor: '#15803D', color: '#fff' }}
                          >
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 0.5,
                              }}
                            >
                              <IconMoneybag size={15} color="#fff" />
                              Earnings (₦)
                            </Box>
                          </TableCell>
                          <TableCell
                            align="center"
                            colSpan={Math.max(deductionColumns.length, 1) + 1}
                            sx={{ ...thCell, bgcolor: '#B91C1C', color: '#fff' }}
                          >
                            <Box
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 0.5,
                              }}
                            >
                              <IconCoins size={15} color="#fff" />
                              Deductions (₦)
                            </Box>
                          </TableCell>
                          <TableCell
                            rowSpan={2}
                            sx={{ ...thCell, bgcolor: fixedColBg, verticalAlign: 'middle' }}
                          >
                            Net Pay (₦)
                          </TableCell>
                          <TableCell
                            rowSpan={2}
                            sx={{ ...thCell, bgcolor: fixedColBg }}
                            align="center"
                          />
                        </TableRow>
                        <TableRow
                          sx={{
                            bgcolor: isDark ? 'rgba(255,255,255,0.06)' : theme.palette.action.hover,
                            '& .MuiTableCell-root': {
                              borderBottom: `2px solid ${theme.palette.divider}`,
                            },
                          }}
                        >
                          {earningColumns.map((name) => (
                            <TableCell key={name} sx={thCell}>
                              {name}
                            </TableCell>
                          ))}
                          <TableCell sx={thCell}>Total Earnings</TableCell>
                          {deductionColumns.map((name) => (
                            <TableCell key={name} sx={thCell}>
                              {name}
                            </TableCell>
                          ))}
                          <TableCell sx={thCell}>Total Deductions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {loadingPayslips
                          ? Array.from({ length: ROWS_PER_PAGE }).map((_, i) => (
                              <TableRow key={i}>
                                {Array.from({ length: totalColumnCount }).map((__, j) => (
                                  <TableCell key={j} sx={tdCell}>
                                    <Skeleton variant="text" />
                                  </TableCell>
                                ))}
                              </TableRow>
                            ))
                          : payslips.map((row, idx) => (
                              <TableRow
                                key={row.id}
                                hover
                                sx={row.excludedFromRun ? { opacity: 0.5 } : undefined}
                              >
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
                                      sx={{
                                        fontSize: 12,
                                        fontWeight: 400,
                                        color: 'text.secondary',
                                      }}
                                    >
                                      {' '}
                                      ({row.staffId})
                                    </Typography>
                                  )}
                                  {row.excludedFromRun && (
                                    <Chip
                                      label="Excluded"
                                      size="small"
                                      sx={{ ml: 0.75, height: 18, fontSize: 10 }}
                                    />
                                  )}
                                </TableCell>
                                <TableCell sx={{ ...tdCell, fontWeight: 700 }}>
                                  {row.gradeLevel}
                                </TableCell>
                                {earningColumns.map((name) => (
                                  <TableCell key={name} sx={tdCell}>
                                    {nf.format(componentAmount(row, name))}
                                  </TableCell>
                                ))}
                                <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#15803D' }}>
                                  {nf.format(row.totalEarnings)}
                                </TableCell>
                                {deductionColumns.map((name) => (
                                  <TableCell key={name} sx={tdCell}>
                                    {nf.format(componentAmount(row, name))}
                                  </TableCell>
                                ))}
                                <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#B91C1C' }}>
                                  {nf.format(row.totalDeductions)}
                                </TableCell>
                                <TableCell
                                  sx={{
                                    ...tdCell,
                                    fontWeight: 800,
                                    color: theme.palette.primary.main,
                                  }}
                                >
                                  {nf.format(row.netPay)}
                                </TableCell>
                                <TableCell sx={tdCell} align="center">
                                  <IconButton size="small" onClick={(e) => handleMenuOpen(e, row)}>
                                    <MoreVertIcon fontSize="small" />
                                  </IconButton>
                                </TableCell>
                              </TableRow>
                            ))}
                      </TableBody>
                      <TableBody>
                        <TableRow
                          sx={{
                            bgcolor: isDark ? 'rgba(255,255,255,0.06)' : theme.palette.action.hover,
                          }}
                        >
                          <TableCell sx={{ ...tdCell, fontWeight: 800 }} colSpan={4}>
                            Total ({run.staffCount} Staff)
                          </TableCell>
                          <TableCell colSpan={Math.max(earningColumns.length, 1)} />
                          <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#15803D' }}>
                            ₦{nf.format(run.totalGross)}
                          </TableCell>
                          <TableCell colSpan={Math.max(deductionColumns.length, 1)} />
                          <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#B91C1C' }}>
                            ₦{nf.format(run.totalDeductions)}
                          </TableCell>
                          <TableCell
                            sx={{ ...tdCell, fontWeight: 800, color: theme.palette.primary.main }}
                          >
                            ₦{nf.format(run.totalNet)}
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
                      {Math.min(page * ROWS_PER_PAGE, payslipsMeta.total)} of {payslipsMeta.total}{' '}
                      staff
                    </Typography>
                    <Pagination
                      count={payslipsMeta.lastPage}
                      page={page}
                      onChange={(_, val) => setPage(val)}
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
                <InsightsCard title="Payroll Insights" badge="AI" items={insightItems} />
                <ActionsCard
                  title="Actions"
                  items={actionItems}
                  onItemClick={(a) => a.onClick?.()}
                  primaryAction={{ label: 'Review & Approve Payroll', onClick: onAdvance }}
                />
              </Box>
            </Grid>
          </Grid>
        </>
      )}

      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
        <MenuItem
          onClick={() => {
            setViewPayslipRow(menuRow);
            handleMenuClose();
          }}
        >
          <IconEye size={16} style={{ marginRight: 8 }} />
          View Payslip
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAdjustPayslipRow(menuRow);
            handleMenuClose();
          }}
        >
          <IconReplace size={16} style={{ marginRight: 8 }} />
          Adjust / Override
        </MenuItem>
        <MenuItem onClick={() => handleToggleExclude(menuRow)} sx={{ color: 'error.main' }}>
          {menuRow?.excludedFromRun ? (
            <IconUserCheck size={16} style={{ marginRight: 8 }} />
          ) : (
            <IconUserX size={16} style={{ marginRight: 8 }} />
          )}
          {menuRow?.excludedFromRun ? 'Include in Payroll' : 'Exclude from Payroll'}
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
            .getRun({ periodMonth, payrollType })
            .then(setRun)
            .catch(() => {});
        }}
      />

      <ConfirmationDialog
        open={generateConfirmOpen}
        onClose={() => setGenerateConfirmOpen(false)}
        onConfirm={runGenerate}
        title={run ? 'Regenerate Payroll' : 'Generate Payroll'}
        message={
          run
            ? `Regenerate payroll for ${periodLabel}? This refreshes every non-excluded payslip from each staff member's current grade.`
            : `Generate payroll for ${periodLabel}? This creates one payslip per staff member with a current salary grade.`
        }
        severity="warning"
        confirmText={run ? 'Regenerate' : 'Generate'}
      />
    </>
  );
};

export default GeneratePayroll;
