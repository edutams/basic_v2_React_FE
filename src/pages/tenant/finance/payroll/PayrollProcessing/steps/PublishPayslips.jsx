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
} from '@tabler/icons';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import StatCard from '@/components/shared/StatCard';
import ParentCard from '@/components/shared/ParentCard';
import { useNotification } from 'src/hooks/useNotification';
import SubTabPills from '../SubTabPills';
import PayrollInfoBar from '../PayrollInfoBar';
import { PAYROLL_STAFF, CATEGORY_META } from '../mockData';

const TABLE_HEAD_BG = (isDark) => (isDark ? 'rgba(99,102,241,0.16)' : '#E0E7FF');

const thCell = { fontWeight: 700, py: 0.75, px: 1.25 };
const tdCell = { py: 0.5, px: 1.25 };
const nf = new Intl.NumberFormat('en-NG');
const ROWS_PER_PAGE = 8;

const SUB_TABS = [
  { value: 'payslips', label: `Staff Payslips (${PAYROLL_STAFF.length})` },
  { value: 'history', label: 'Publication History' },
  { value: 'notifications', label: 'Notification Log' },
];

const PublishPayslips = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const notify = useNotification();

  const [published, setPublished] = useState(false);
  const [subTab, setSubTab] = useState('payslips');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState(new Set(PAYROLL_STAFF.map((s) => s.id)));
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifyInApp, setNotifyInApp] = useState(true);

  const previewStaff = PAYROLL_STAFF[0];

  const filteredStaff = useMemo(
    () =>
      PAYROLL_STAFF.filter(
        (s) =>
          s.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
          s.staffId.toLowerCase().includes(searchQuery.trim().toLowerCase()),
      ),
    [searchQuery],
  );
  const pageCount = Math.max(1, Math.ceil(filteredStaff.length / ROWS_PER_PAGE));
  const pagedStaff = filteredStaff.slice((page - 1) * ROWS_PER_PAGE, page * ROWS_PER_PAGE);

  const toggleRow = (id) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const handlePublish = () => {
    setPublished(true);
    notify.success(`Published payslips to ${selectedIds.size} staff.`);
  };

  return (
    <>
      <PayrollInfoBar
        items={[
          { label: 'Payroll Period', value: 'November 2026', icon: IconCalendar },
          { label: 'Payroll Type', value: 'Regular Payroll', icon: IconStack2 },
          { label: 'Total Staff', value: PAYROLL_STAFF.length, icon: IconUsers },
          { label: 'Payment Status', value: 'Completed', icon: IconClipboardCheck, isStatus: true, statusBg: '#DCFCE7', statusColor: '#15803D' },
          { label: 'Payment Date', value: 'Nov 14, 2026', icon: IconCalendar },
        ]}
      />

      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        {[
          { label: 'Payslips to Publish', value: PAYROLL_STAFF.length, icon: IconFileText, colorIndex: 0 },
          { label: 'Payment Successful', value: PAYROLL_STAFF.length, icon: IconCircleCheck, colorIndex: 1 },
          { label: 'Payment Date', value: 'Nov 14, 2026', icon: IconFileText, colorIndex: 2 },
          { label: 'Published', value: published ? 'Published' : 'Not Yet Published', icon: IconEye, colorIndex: published ? 1 : 3 },
        ].map((c) => (
          <Grid key={c.label} size={{ xs: 12, sm: 6, md: 3 }}>
            <StatCard align="left" accent label={c.label} count={c.value} icon={c.icon} colorIndex={c.colorIndex} />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <SubTabPills tabs={SUB_TABS} value={subTab} onChange={setSubTab} />

          {subTab !== 'payslips' ? (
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
                <FormControl size="small" sx={{ width: 140 }}>
                  <Select defaultValue="All">
                    <MenuItem value="All">Category: All</MenuItem>
                  </Select>
                </FormControl>
                <FormControl size="small" sx={{ width: 130 }}>
                  <Select defaultValue="All">
                    <MenuItem value="All">Grade: All</MenuItem>
                  </Select>
                </FormControl>
                <FormControl size="small" sx={{ width: 160 }}>
                  <Select defaultValue="All">
                    <MenuItem value="All">Publish Status: All</MenuItem>
                  </Select>
                </FormControl>
                <Button
                  variant="outlined"
                  color="inherit"
                  startIcon={<IconDownload size={16} />}
                  onClick={() => notify.info('Download All Payslips coming soon')}
                  sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}
                >
                  Download All Payslips
                </Button>
              </Box>

              <TableContainer>
                <Table size="small" sx={{ minWidth: 950 }}>
                  <TableHead sx={{ bgcolor: TABLE_HEAD_BG(isDark) }}>
                    <TableRow sx={{ '& .MuiTableCell-root': { borderBottom: `2px solid ${theme.palette.divider}` } }}>
                      <TableCell sx={thCell} padding="checkbox" />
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
                    {pagedStaff.map((row) => {
                      const meta = CATEGORY_META[row.category];
                      const checked = selectedIds.has(row.id);
                      return (
                        <TableRow key={row.id} hover selected={checked}>
                          <TableCell padding="checkbox">
                            <Checkbox checked={checked} onChange={() => toggleRow(row.id)} size="small" />
                          </TableCell>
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
                              label="Paid"
                              size="small"
                              sx={{ bgcolor: '#DCFCE7', color: '#15803D', fontWeight: 700, fontSize: 11 }}
                            />
                          </TableCell>
                          <TableCell sx={tdCell}>
                            <Chip
                              label={published ? 'Published' : 'Not Published'}
                              size="small"
                              sx={{
                                bgcolor: published ? '#DCFCE7' : theme.palette.action.hover,
                                color: published ? '#15803D' : 'text.secondary',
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
                              <IconButton size="small" onClick={() => notify.info('Row actions coming soon')}>
                                <MoreVertIcon fontSize="small" />
                              </IconButton>
                            </Box>
                          </TableCell>
                        </TableRow>
                      );
                    })}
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
              title={<Typography sx={{ fontWeight: 700, fontSize: 15.5 }}>Publish Payslips</Typography>}
              sx={{ '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 }, '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } } }}
            >
              <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 1.5 }}>
                Make payslips available to staff on their portal for November 2026 payroll.
              </Typography>
              <Button
                fullWidth
                variant="contained"
                color="success"
                startIcon={<IconSend size={16} />}
                onClick={handlePublish}
                sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700, py: 1, mb: 1 }}
              >
                Publish to Staff ({selectedIds.size})
              </Button>
              <Button
                fullWidth
                variant="outlined"
                color="inherit"
                startIcon={<IconBell size={16} />}
                onClick={() => notify.info('Notification sent.')}
                sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, mb: 1 }}
              >
                Send Notification
              </Button>
              <FormControlLabel
                control={<Checkbox size="small" checked={notifyEmail} onChange={(e) => setNotifyEmail(e.target.checked)} />}
                label={<Typography sx={{ fontSize: 12.5 }}>Notify staff by email</Typography>}
              />
              <FormControlLabel
                control={<Checkbox size="small" checked={notifyInApp} onChange={(e) => setNotifyInApp(e.target.checked)} />}
                label={<Typography sx={{ fontSize: 12.5 }}>Notify staff by in-app notification</Typography>}
              />
            </ParentCard>

            <ParentCard
              title={<Typography sx={{ fontWeight: 700, fontSize: 15.5 }}>Payslip Preview</Typography>}
              sx={{ '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 }, '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } } }}
            >
              <Typography sx={{ fontSize: 11.5, color: 'text.secondary', mb: 1 }}>
                View sample payslip for the selected period.
              </Typography>
              <Box sx={{ border: `1px solid ${theme.palette.divider}`, borderRadius: '10px', p: 1.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography sx={{ fontWeight: 700, fontSize: 12 }}>Metropolitan College Secondary School</Typography>
                  <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>Staff Payslip — November</Typography>
                </Box>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25, mb: 1 }}>
                  <Typography sx={{ fontSize: 11.5 }}>Name: {previewStaff.name}</Typography>
                  <Typography sx={{ fontSize: 11.5 }}>Staff ID: {previewStaff.staffId}</Typography>
                  <Typography sx={{ fontSize: 11.5 }}>Grade: {previewStaff.gradeLevel}</Typography>
                  <Typography sx={{ fontSize: 11.5 }}>Category: {previewStaff.category}</Typography>
                </Box>
                <Grid container spacing={1}>
                  <Grid size={6}>
                    <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#15803D' }}>Earnings (₦)</Typography>
                    {[
                      ['Basic Salary', previewStaff.basicSalary],
                      ['Housing Allowance', previewStaff.housingAllowance],
                      ['Transport Allowance', previewStaff.transportAllowance],
                      ['Responsibility Allow.', previewStaff.responsibilityAllowance],
                      ['Other Earnings', previewStaff.otherEarnings],
                    ].map(([k, v]) => (
                      <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>{k}</Typography>
                        <Typography sx={{ fontSize: 10.5 }}>{nf.format(v)}</Typography>
                      </Box>
                    ))}
                  </Grid>
                  <Grid size={6}>
                    <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#B91C1C' }}>Deductions (₦)</Typography>
                    {[
                      ['PAYE (10%)', previewStaff.paye],
                      ['Pension (8%)', previewStaff.pension],
                      ['NHIS (Fixed)', previewStaff.nhis],
                      ['Union Dues', previewStaff.unionDues],
                      ['Other Deductions', previewStaff.otherDeductions],
                    ].map(([k, v]) => (
                      <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>{k}</Typography>
                        <Typography sx={{ fontSize: 10.5 }}>{nf.format(v)}</Typography>
                      </Box>
                    ))}
                  </Grid>
                </Grid>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1, pt: 0.75, borderTop: `1px dashed ${theme.palette.divider}` }}>
                  <Typography sx={{ fontSize: 11, fontWeight: 700 }}>Total Earnings</Typography>
                  <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#15803D' }}>{nf.format(previewStaff.totalEarnings)}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography sx={{ fontSize: 11, fontWeight: 700 }}>Total Deductions</Typography>
                  <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#B91C1C' }}>{nf.format(previewStaff.totalDeductions)}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', bgcolor: '#ECFDF5', borderRadius: '6px', px: 1, py: 0.75, mt: 1 }}>
                  <Typography sx={{ fontSize: 12, fontWeight: 800, color: '#15803D' }}>Net Pay:</Typography>
                  <Typography sx={{ fontSize: 12, fontWeight: 800, color: '#15803D' }}>₦{nf.format(previewStaff.netPay)}</Typography>
                </Box>
              </Box>
            </ParentCard>
          </Box>
        </Grid>
      </Grid>
    </>
  );
};

export default PublishPayslips;
