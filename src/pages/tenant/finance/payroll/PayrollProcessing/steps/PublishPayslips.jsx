import React, { useEffect, useState } from 'react';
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
  FormControlLabel,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Pagination,
  Skeleton,
  Tooltip,
  useTheme,
} from '@mui/material';
import {
  IconSearch,
  IconDownload,
  IconSend,
  IconBell,
  IconEye,
  IconFileText,
  IconCircleCheck,
  IconCalendar,
  IconStack2,
  IconUsers,
  IconClipboardCheck,
  IconBuildingBank,
} from '@tabler/icons';
import StatCard from '@/components/shared/StatCard';
import ParentCard from '@/components/shared/ParentCard';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';
import { useNotification } from 'src/hooks/useNotification';
import salaryStructureApi from '@/api/tenant/payroll/salaryStructureApi';
import payrollProcessingApi from '@/api/tenant/payroll/payrollProcessingApi';
import SubTabPills from '../SubTabPills';
import PayrollInfoBar from '../PayrollInfoBar';
import { RUN_STATUS_META, formatPeriodLabel, formatDateLabel } from '../runStatusMeta';
import { CATEGORY_META } from '../../SalaryStructure/mockData';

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
  { value: 'payslips', label: 'Staff Payslips' },
  { value: 'history', label: 'Publication History' },
  { value: 'notifications', label: 'Notification Log' },
];

const PublishPayslips = ({ run, setRun, onBack }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const notify = useNotification();

  const [subTab, setSubTab] = useState('payslips');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [grades, setGrades] = useState([]);
  const [page, setPage] = useState(1);
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifyInApp, setNotifyInApp] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);

  const [payslips, setPayslips] = useState([]);
  const [payslipsMeta, setPayslipsMeta] = useState({ total: 0, lastPage: 1 });
  const [loadingPayslips, setLoadingPayslips] = useState(false);

  const [periodHistory, setPeriodHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [notifying, setNotifying] = useState(false);
  const [notifyConfirmOpen, setNotifyConfirmOpen] = useState(false);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [confirmingDebit, setConfirmingDebit] = useState(false);
  const [debitConfirmOpen, setDebitConfirmOpen] = useState(false);

  useEffect(() => {
    salaryStructureApi.getGrades().then(setGrades).catch(() => setGrades([]));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearchQuery(searchQuery), 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const refetchPayslips = () => {
    if (!run) return;
    setLoadingPayslips(true);
    payrollProcessingApi
      .getPayslips(run.id, { search: debouncedSearchQuery, category: categoryFilter, gradeId: gradeFilter, page, perPage: ROWS_PER_PAGE })
      .then(({ data, meta }) => {
        setPayslips(data);
        setPayslipsMeta({ total: meta.total, lastPage: meta.last_page });
      })
      .catch(() => notify.error('Failed to load payroll staff.'))
      .finally(() => setLoadingPayslips(false));
  };

  useEffect(() => {
    refetchPayslips();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run?.id, debouncedSearchQuery, categoryFilter, gradeFilter, page]);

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

  if (!run) {
    return (
      <Box sx={{ py: 6, textAlign: 'center' }}>
        <Typography sx={{ color: 'text.secondary' }}>Process payment for this period first.</Typography>
      </Box>
    );
  }

  const statusMeta = RUN_STATUS_META[run.status] || RUN_STATUS_META.draft;
  const periodLabel = formatPeriodLabel(run.periodMonth);
  const published = run.status === 'published';
  // Notifying/downloading payslips only makes sense once payment has
  // actually gone out — matches the same guard the backend enforces, so
  // the UI never lets the user hit that 422 after the fact.
  const canNotifyOrDownload = run.status === 'payment_processed' || run.status === 'published';
  const noChannelSelected = !notifyEmail && !notifyInApp;
  const bankDebitConfirmed = Boolean(run.bankDebitConfirmedAt);
  const canSendNotification = canNotifyOrDownload && bankDebitConfirmed;

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const updatedRun = await payrollProcessingApi.publish(run.id);
      setRun(updatedRun);
      notify.success(`Published payslips to ${run.staffCount} staff.`);
    } catch (error) {
      notify.error(error.response?.data?.message || 'Failed to publish payslips.');
    } finally {
      setPublishing(false);
    }
  };

  const handleConfirmBankDebit = async () => {
    setConfirmingDebit(true);
    try {
      const updatedRun = await payrollProcessingApi.confirmBankDebit(run.id);
      setRun(updatedRun);
      notify.success('Bank debit confirmed. Staff can now be notified.');
    } catch (error) {
      notify.error(error.response?.data?.message || 'Failed to confirm bank debit.');
    } finally {
      setConfirmingDebit(false);
    }
  };

  const handleNotify = async () => {
    setNotifying(true);
    try {
      const { message, data: updatedRun } = await payrollProcessingApi.notifyStaff(run.id, { notifyEmail, notifyInApp });
      setRun(updatedRun);
      notify.success(message || 'Staff notified.');
      refetchPayslips();
    } catch (error) {
      notify.error(error.response?.data?.message || 'Failed to send notification.');
    } finally {
      setNotifying(false);
    }
  };

  const handleDownloadAll = async () => {
    setDownloadingAll(true);
    try {
      const blob = await payrollProcessingApi.downloadAllPayslips(run.id);
      downloadBlob(blob, `all-payslips-${run.periodMonth}-${run.payrollType}.pdf`.replace(/\s+/g, '-').toLowerCase());
    } catch (error) {
      notify.error(error.response?.data?.message || 'Failed to download payslips.');
    } finally {
      setDownloadingAll(false);
    }
  };

  return (
    <>
      <PayrollInfoBar
        items={[
          { label: 'Payroll Period', value: periodLabel, icon: IconCalendar },
          { label: 'Payroll Type', value: run.payrollType, icon: IconStack2 },
          { label: 'Total Staff', value: run.staffCount, icon: IconUsers },
          { label: 'Status', value: statusMeta.label, icon: IconClipboardCheck, isStatus: true, statusBg: statusMeta.bg, statusColor: statusMeta.color },
          { label: 'Payment Date', value: formatDateLabel(run.paymentProcessedAt), icon: IconCalendar },
        ]}
      />

      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        {[
          {
            label: 'Payslips to Publish',
            value: run.staffCount,
            icon: IconFileText,
            colorIndex: 0,
            subtitle: 'Non-excluded staff in this payroll run.',
          },
          {
            label: 'Payment Successful',
            value: run.staffCount,
            icon: IconCircleCheck,
            colorIndex: 1,
            subtitle: 'Staff marked paid after payment was processed.',
          },
          {
            label: 'Payment Date',
            value: formatDateLabel(run.paymentProcessedAt),
            icon: IconFileText,
            colorIndex: 2,
            subtitle: 'When this run moved to payment processed.',
          },
          {
            label: 'Published',
            value: published ? 'Published' : 'Not Yet Published',
            icon: IconEye,
            colorIndex: published ? 1 : 3,
            subtitle: 'Whether payslips are visible on the staff portal.',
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

          {subTab === 'history' ? (
            <TableContainer>
              <Table size="small" sx={{ minWidth: 700 }}>
                <TableHead sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.06)' : theme.palette.action.hover }}>
                  <TableRow sx={{ '& .MuiTableCell-root': { borderBottom: `2px solid ${theme.palette.divider}` } }}>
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
                              sx={{ bgcolor: meta.bg, color: meta.color, fontWeight: 700, borderRadius: '8px' }}
                            />
                          </TableCell>
                          <TableCell sx={tdCell}>{h.staffCount}</TableCell>
                          <TableCell sx={tdCell}>{nf.format(h.totalGross)}</TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 700, color: theme.palette.primary.main }}>
                            {nf.format(h.totalNet)}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                        No payroll runs yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          ) : subTab === 'notifications' ? (
            <TableContainer>
              <Table size="small" sx={{ minWidth: 700 }}>
                <TableHead sx={{ bgcolor: TABLE_HEAD_BG(isDark) }}>
                  <TableRow sx={{ '& .MuiTableCell-root': { borderBottom: `2px solid ${theme.palette.divider}` } }}>
                    <TableCell sx={thCell}>Staff ID</TableCell>
                    <TableCell sx={thCell}>Staff Name</TableCell>
                    <TableCell sx={thCell}>Category</TableCell>
                    <TableCell sx={thCell}>Grade</TableCell>
                    <TableCell sx={thCell}>Notified</TableCell>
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
                    payslips.map((row) => (
                      <TableRow key={row.id} hover>
                        <TableCell sx={{ ...tdCell, color: 'text.secondary' }}>{row.staffId}</TableCell>
                        <TableCell sx={{ ...tdCell, fontWeight: 600 }}>{row.name}</TableCell>
                        <TableCell sx={tdCell}>{row.category}</TableCell>
                        <TableCell sx={{ ...tdCell, fontWeight: 700 }}>{row.gradeLevel}</TableCell>
                        <TableCell sx={tdCell}>
                          {row.notifiedAt ? (
                            formatDateLabel(row.notifiedAt)
                          ) : (
                            <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>Not yet notified</Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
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
                <Tooltip title={!canNotifyOrDownload ? 'Payslips are available to download once payment has been processed.' : ''} disableHoverListener={canNotifyOrDownload}>
                  <span>
                    <Button
                      variant="outlined"
                      color="inherit"
                      startIcon={<IconDownload size={16} />}
                      disabled={downloadingAll || !canNotifyOrDownload}
                      onClick={handleDownloadAll}
                      sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}
                    >
                      {downloadingAll ? 'Downloading...' : 'Download All Payslips'}
                    </Button>
                  </span>
                </Tooltip>
              </Box>

              <TableContainer>
                <Table size="small" sx={{ minWidth: 950 }}>
                  <TableHead sx={{ bgcolor: TABLE_HEAD_BG(isDark) }}>
                    <TableRow sx={{ '& .MuiTableCell-root': { borderBottom: `2px solid ${theme.palette.divider}` } }}>
                      <TableCell sx={thCell}>Staff ID</TableCell>
                      <TableCell sx={thCell}>Staff Name</TableCell>
                      <TableCell sx={thCell}>Category</TableCell>
                      <TableCell sx={thCell}>Grade</TableCell>
                      <TableCell sx={thCell}>Net Pay (₦)</TableCell>
                      <TableCell sx={thCell}>Payment Status</TableCell>
                      <TableCell sx={thCell}>Payslip Status</TableCell>
                      <TableCell sx={thCell} align="center">
                        Action
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {loadingPayslips ? (
                      Array.from({ length: ROWS_PER_PAGE }).map((_, i) => (
                        <TableRow key={i}>
                          {Array.from({ length: 8 }).map((__, j) => (
                            <TableCell key={j} sx={tdCell}>
                              <Skeleton variant="text" />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))
                    ) : (
                      payslips.map((row) => {
                        const meta = CATEGORY_META[row.category];
                        return (
                          <TableRow key={row.id} hover>
                            <TableCell sx={{ ...tdCell, color: 'text.secondary' }}>{row.staffId}</TableCell>
                            <TableCell sx={{ ...tdCell, fontWeight: 600 }}>{row.name}</TableCell>
                            <TableCell sx={tdCell}>
                              <Chip label={row.category} size="small" sx={{ bgcolor: meta.bg, color: meta.color, fontWeight: 700, borderRadius: '8px', fontSize: 11 }} />
                            </TableCell>
                            <TableCell sx={{ ...tdCell, fontWeight: 700 }}>{row.gradeLevel}</TableCell>
                            <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#15803D' }}>{nf.format(row.netPay)}</TableCell>
                            <TableCell sx={tdCell}>
                              <Chip
                                icon={<IconCircleCheck size={13} />}
                                label={row.paymentStatus === 'paid' ? 'Paid' : 'Pending'}
                                size="small"
                                sx={{ bgcolor: '#DCFCE7', color: '#15803D', fontWeight: 700, fontSize: 11 }}
                              />
                            </TableCell>
                            <TableCell sx={tdCell}>
                              <Chip
                                label={row.publishedAt ? 'Published' : 'Not Published'}
                                size="small"
                                sx={{
                                  bgcolor: row.publishedAt ? '#DCFCE7' : theme.palette.action.hover,
                                  color: row.publishedAt ? '#15803D' : 'text.secondary',
                                  fontWeight: 700,
                                  fontSize: 11,
                                }}
                              />
                            </TableCell>
                            <TableCell sx={tdCell} align="center">
                              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                                <IconButton size="small" onClick={() => notify.info('Payslip preview coming soon')}>
                                  <IconEye size={16} />
                                </IconButton>
                              </Box>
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
            </>
          )}
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <ParentCard
              title={<Typography sx={{ fontWeight: 700, fontSize: 15.5 }}>Publish Payslips</Typography>}
              sx={{ '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 }, '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } } }}
            >
              <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 1.5 }}>
                Make payslips available to all {run.staffCount} staff on their portal for {periodLabel} payroll.
              </Typography>
              <Button
                fullWidth
                variant="contained"
                color="success"
                startIcon={<IconSend size={16} />}
                disabled={publishing || published || run.status !== 'payment_processed'}
                onClick={() => setPublishConfirmOpen(true)}
                sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700, py: 1, mb: 1 }}
              >
                {publishing ? 'Publishing...' : published ? 'Already Published' : `Publish to Staff (${run.staffCount})`}
              </Button>

              <Box
                sx={{
                  borderRadius: '8px',
                  border: `1px solid ${bankDebitConfirmed ? (isDark ? 'rgba(21,128,61,0.4)' : '#BBF7D0') : theme.palette.divider}`,
                  bgcolor: bankDebitConfirmed ? (isDark ? 'rgba(21,128,61,0.12)' : '#F0FDF4') : theme.palette.action.hover,
                  p: 1.25,
                  mb: 1,
                }}
              >
                <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: bankDebitConfirmed ? 0 : 1 }}>
                  This app has no live bank integration yet — confirm here once you&apos;ve verified in your banking
                  platform that the payroll amount was actually debited. Staff won&apos;t be notified until this is
                  confirmed.
                </Typography>
                {bankDebitConfirmed ? (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 1 }}>
                    <IconCircleCheck size={16} color="#15803D" />
                    <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#15803D' }}>
                      Bank debit confirmed — {formatDateLabel(run.bankDebitConfirmedAt)}
                    </Typography>
                  </Box>
                ) : (
                  <Tooltip title={!canNotifyOrDownload ? 'Payment must be processed first.' : ''} disableHoverListener={canNotifyOrDownload}>
                    <span style={{ display: 'block' }}>
                      <Button
                        fullWidth
                        size="small"
                        variant="outlined"
                        color="success"
                        startIcon={<IconBuildingBank size={15} />}
                        disabled={confirmingDebit || !canNotifyOrDownload}
                        onClick={() => setDebitConfirmOpen(true)}
                        sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                      >
                        {confirmingDebit ? 'Confirming...' : 'Confirm Bank Account Debited'}
                      </Button>
                    </span>
                  </Tooltip>
                )}
              </Box>

              <Tooltip
                title={
                  !canNotifyOrDownload
                    ? 'Staff can only be notified once payment has been processed.'
                    : !bankDebitConfirmed
                      ? 'Confirm the bank account has been debited first.'
                      : noChannelSelected
                        ? 'Check at least one notification channel below.'
                        : ''
                }
                disableHoverListener={canSendNotification && !noChannelSelected}
              >
                <span style={{ display: 'block' }}>
                  <Button
                    fullWidth
                    variant="outlined"
                    color="inherit"
                    startIcon={<IconBell size={16} />}
                    disabled={notifying || !canSendNotification || noChannelSelected}
                    onClick={() => setNotifyConfirmOpen(true)}
                    sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, mb: 1 }}
                  >
                    {notifying ? 'Sending...' : 'Send Notification'}
                  </Button>
                </span>
              </Tooltip>
              <FormControlLabel
                control={
                  <Checkbox
                    size="small"
                    checked={notifyEmail}
                    onChange={(e) => setNotifyEmail(e.target.checked)}
                    disabled={!canSendNotification}
                  />
                }
                label={<Typography sx={{ fontSize: 12.5 }}>Notify staff by email</Typography>}
              />
              <FormControlLabel
                control={
                  <Checkbox
                    size="small"
                    checked={notifyInApp}
                    onChange={(e) => setNotifyInApp(e.target.checked)}
                    disabled={!canSendNotification}
                  />
                }
                label={<Typography sx={{ fontSize: 12.5 }}>Notify staff by in-app notification</Typography>}
              />
              <Button
                fullWidth
                variant="text"
                color="inherit"
                onClick={onBack}
                sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, mt: 1 }}
              >
                Back to Payment
              </Button>
            </ParentCard>
          </Box>
        </Grid>
      </Grid>

      <ConfirmationDialog
        open={publishConfirmOpen}
        onClose={() => setPublishConfirmOpen(false)}
        onConfirm={handlePublish}
        title="Publish Payslips"
        message={`Publish payslips to all ${run.staffCount} staff for ${periodLabel}? They'll be able to view them on their portal immediately.`}
        severity="warning"
        confirmText="Publish"
      />

      <ConfirmationDialog
        open={debitConfirmOpen}
        onClose={() => setDebitConfirmOpen(false)}
        onConfirm={handleConfirmBankDebit}
        title="Confirm Bank Account Debited"
        message="Confirm that the school's bank account was actually debited for this payroll run's payout. This unlocks notifying staff — only do this once you've verified it in your banking platform."
        severity="warning"
        confirmText="Confirm"
      />

      <ConfirmationDialog
        open={notifyConfirmOpen}
        onClose={() => setNotifyConfirmOpen(false)}
        onConfirm={handleNotify}
        title="Send Notification"
        message={`Notify all ${run.staffCount} staff about their published payslip for ${periodLabel}?`}
        severity="info"
        confirmText="Send"
      />
    </>
  );
};

export default PublishPayslips;
