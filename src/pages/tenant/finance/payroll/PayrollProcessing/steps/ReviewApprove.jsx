import React, { useMemo, useState } from 'react';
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
  IconButton,
  Pagination,
  useTheme,
} from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import {
  IconSearch,
  IconFileDownload,
  IconPrinter,
  IconCircleCheck,
  IconSquare,
  IconTrendingUp,
  IconCalendar,
  IconStack2,
  IconUsers,
  IconClipboardCheck,
} from '@tabler/icons';
import StatCard from '@/components/shared/StatCard';
import ParentCard from '@/components/shared/ParentCard';
import { useNotification } from 'src/hooks/useNotification';
import SubTabPills from '../SubTabPills';
import PayrollInfoBar from '../PayrollInfoBar';
import { PAYROLL_STAFF, computePayrollTotals, CATEGORY_META, PREVIOUS_MONTH_NET_PAY } from '../mockData';

const TABLE_HEAD_BG = (isDark) => (isDark ? 'rgba(99,102,241,0.16)' : '#E0E7FF');

const thCell = { fontWeight: 700, py: 0.75, px: 1.25 };
const tdCell = { py: 0.5, px: 1.25 };
const nf = new Intl.NumberFormat('en-NG');
const ROWS_PER_PAGE = 8;

const SUB_TABS = [
  { value: 'details', label: `Payroll Details (${PAYROLL_STAFF.length})` },
  { value: 'adjustments', label: `Adjustments/Overrides (${PAYROLL_STAFF.filter((s) => s.hasOverride).length})` },
  { value: 'deductions', label: 'Deductions Summary' },
  { value: 'earnings', label: 'Earnings Summary' },
];

const CHECKLIST = [
  'Payroll period is valid (November 2026)',
  `Payroll generated for ${PAYROLL_STAFF.length} staff`,
  'Salary overrides reviewed (4)',
  'Earnings and deductions balanced',
];

const ReviewApprove = ({ onAdvance }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const notify = useNotification();

  const [subTab, setSubTab] = useState('details');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [remarks, setRemarks] = useState('');
  const [managementApproved, setManagementApproved] = useState(false);

  const totals = useMemo(() => computePayrollTotals(PAYROLL_STAFF), []);
  const variance = totals.netPay - PREVIOUS_MONTH_NET_PAY;
  const variancePct = ((variance / PREVIOUS_MONTH_NET_PAY) * 100).toFixed(1);

  const filteredStaff = useMemo(
    () =>
      PAYROLL_STAFF.filter((s) => {
        const matchesSearch =
          s.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
          s.staffId.toLowerCase().includes(searchQuery.trim().toLowerCase());
        const matchesCategory = categoryFilter === 'All' || s.category === categoryFilter;
        return matchesSearch && matchesCategory;
      }),
    [searchQuery, categoryFilter],
  );

  const pageCount = Math.max(1, Math.ceil(filteredStaff.length / ROWS_PER_PAGE));
  const pagedStaff = filteredStaff.slice((page - 1) * ROWS_PER_PAGE, page * ROWS_PER_PAGE);

  return (
    <>
      <PayrollInfoBar
        items={[
          { label: 'Payroll Period', value: 'November 2026', icon: IconCalendar },
          { label: 'Payroll Type', value: 'Regular Payroll', icon: IconStack2 },
          { label: 'Payroll Staff', value: PAYROLL_STAFF.length, icon: IconUsers },
          { label: 'Status', value: 'Pending Approval', icon: IconClipboardCheck, isStatus: true },
        ]}
      />

      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        {[
          { label: 'Total Earnings (Gross)', value: `₦${nf.format(totals.totalEarnings)}`, icon: IconTrendingUp, colorIndex: 1 },
          { label: 'Total Deductions', value: `₦${nf.format(totals.totalDeductions)}`, icon: IconTrendingUp, colorIndex: 4 },
          { label: 'Staff in Payroll', value: PAYROLL_STAFF.length, icon: IconTrendingUp, colorIndex: 0 },
          { label: 'Total Net Pay', value: `₦${nf.format(totals.netPay)}`, icon: IconTrendingUp, colorIndex: 1 },
        ].map((c) => (
          <Grid key={c.label} size={{ xs: 12, sm: 6, md: 3 }}>
            <StatCard align="left" accent hideIcon label={c.label} count={c.value} icon={c.icon} colorIndex={c.colorIndex} />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <SubTabPills tabs={SUB_TABS} value={subTab} onChange={setSubTab} />

          {subTab !== 'details' ? (
            <Box sx={{ minHeight: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                {SUB_TABS.find((t) => t.value === subTab)?.label} view coming soon.
              </Typography>
            </Box>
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
                  <Select defaultValue="All">
                    <MenuItem value="All">Grade: All</MenuItem>
                  </Select>
                </FormControl>
                <Button
                  variant="outlined"
                  color="inherit"
                  startIcon={<IconFileDownload size={16} />}
                  onClick={() => notify.info('Export Preview coming soon')}
                  sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                >
                  Export Preview
                </Button>
                <Button
                  variant="outlined"
                  color="inherit"
                  startIcon={<IconPrinter size={16} />}
                  onClick={() => window.print()}
                  sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                >
                  Print
                </Button>
              </Box>

              <TableContainer>
                <Table size="small" sx={{ minWidth: 900 }}>
                  <TableHead sx={{ bgcolor: TABLE_HEAD_BG(isDark) }}>
                    <TableRow sx={{ '& .MuiTableCell-root': { borderBottom: `2px solid ${theme.palette.divider}` } }}>
                      <TableCell sx={thCell}>Staff ID</TableCell>
                      <TableCell sx={thCell}>Staff Name</TableCell>
                      <TableCell sx={thCell}>Category</TableCell>
                      <TableCell sx={thCell}>Grade</TableCell>
                      <TableCell sx={thCell}>Total Earnings (₦)</TableCell>
                      <TableCell sx={thCell}>Total Deductions (₦)</TableCell>
                      <TableCell sx={thCell}>Net Pay (₦)</TableCell>
                      <TableCell sx={thCell}>Changes</TableCell>
                      <TableCell sx={thCell} align="center">
                        Action
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pagedStaff.map((row) => {
                      const meta = CATEGORY_META[row.category];
                      return (
                        <TableRow key={row.id} hover>
                          <TableCell sx={{ ...tdCell, color: 'text.secondary' }}>{row.staffId}</TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 600 }}>{row.name}</TableCell>
                          <TableCell sx={tdCell}>
                            <Chip
                              label={row.category}
                              size="small"
                              sx={{ bgcolor: meta.bg, color: meta.color, fontWeight: 700, borderRadius: '8px', fontSize: 11 }}
                            />
                          </TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 700 }}>{row.gradeLevel}</TableCell>
                          <TableCell sx={tdCell}>{nf.format(row.totalEarnings)}</TableCell>
                          <TableCell sx={tdCell}>{nf.format(row.totalDeductions)}</TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#15803D' }}>
                            {nf.format(row.netPay)}
                          </TableCell>
                          <TableCell sx={tdCell}>
                            {row.hasOverride ? (
                              <Chip label="Override" size="small" sx={{ bgcolor: '#FEF3C7', color: '#92400E', fontWeight: 700, fontSize: 11 }} />
                            ) : (
                              <Typography sx={{ color: 'text.disabled' }}>—</Typography>
                            )}
                          </TableCell>
                          <TableCell sx={tdCell} align="center">
                            <IconButton size="small" onClick={() => notify.info('Row actions coming soon')}>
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
                        Total ({filteredStaff.length} Staff)
                      </TableCell>
                      <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.totalEarnings)}</TableCell>
                      <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.totalDeductions)}</TableCell>
                      <TableCell sx={{ ...tdCell, fontWeight: 800, color: theme.palette.primary.main }}>
                        ₦{nf.format(totals.netPay)}
                      </TableCell>
                      <TableCell sx={tdCell} colSpan={2} />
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
                  Showing {(page - 1) * ROWS_PER_PAGE + 1} – {Math.min(page * ROWS_PER_PAGE, filteredStaff.length)} of{' '}
                  {filteredStaff.length} staff
                </Typography>
                <Pagination count={pageCount} page={page} onChange={(_, v) => setPage(v)} shape="rounded" color="primary" size="small" />
              </Box>
            </>
          )}
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <ParentCard
              title={<Typography sx={{ fontWeight: 700, fontSize: 15.5 }}>Approval Checklist</Typography>}
              sx={{ '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 }, '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } } }}
            >
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {CHECKLIST.map((item) => (
                  <Box key={item} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <IconCircleCheck size={16} color="#16A34A" />
                    <Typography sx={{ fontSize: 12.5 }}>{item}</Typography>
                  </Box>
                ))}
                <Box
                  onClick={() => setManagementApproved((v) => !v)}
                  sx={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer' }}
                >
                  {managementApproved ? (
                    <IconCircleCheck size={16} color="#16A34A" />
                  ) : (
                    <IconSquare size={16} color={theme.palette.text.disabled} />
                  )}
                  <Typography sx={{ fontSize: 12.5 }}>Management approval required</Typography>
                </Box>
              </Box>
            </ParentCard>

            <ParentCard
              title={<Typography sx={{ fontWeight: 700, fontSize: 15.5 }}>Payroll Comparison</Typography>}
              sx={{ '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 }, '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } } }}
            >
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>Previous Month (Oct 2026)</Typography>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>₦{nf.format(PREVIOUS_MONTH_NET_PAY)}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>Current Month (Nov 2026)</Typography>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>₦{nf.format(totals.netPay)}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', pt: 0.75, borderTop: `1px dashed ${theme.palette.divider}` }}>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>Variance</Typography>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 800, color: variance >= 0 ? '#16A34A' : '#DC2626' }}>
                    {variance >= 0 ? '+' : ''}₦{nf.format(variance)} ({variance >= 0 ? '+' : ''}
                    {variancePct}%)
                  </Typography>
                </Box>
              </Box>
            </ParentCard>

            <ParentCard sx={{ '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } } }}>
              <Typography sx={{ fontWeight: 700, fontSize: 13.5, mb: 1 }}>Remarks (Optional)</Typography>
              <TextField
                fullWidth
                multiline
                minRows={3}
                placeholder="Enter approval remarks..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                sx={{ mb: 1.5 }}
              />
              <Button
                fullWidth
                variant="contained"
                color="success"
                onClick={onAdvance}
                sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700, py: 1, mb: 1 }}
              >
                Approve Payroll
              </Button>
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
    </>
  );
};

export default ReviewApprove;
