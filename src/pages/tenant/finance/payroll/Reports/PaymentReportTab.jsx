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
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Pagination,
  useTheme,
} from '@mui/material';
import {
  IconPlayerPlay,
  IconSearch,
  IconFileDownload,
  IconBuildingBank,
  IconEye,
  IconCircleCheck,
} from '@tabler/icons';
import ParentCard from '@/components/shared/ParentCard';
import StatCard from '@/components/shared/StatCard';
import InsightsCard from '@/pages/tenant/finance/reports/components/InsightsCard';
import { useNotification } from 'src/hooks/useNotification';
import { PAYROLL_STAFF, CATEGORY_META, REPORT_TOTALS, PAYMENT_ADVICE_INSIGHTS } from './mockData';

const thCell = { fontWeight: 700, py: 0.75, px: 1.25 };
const tdCell = { py: 0.5, px: 1.25 };
const nf = new Intl.NumberFormat('en-NG');

const TABLE_HEAD_BG = (isDark) => (isDark ? 'rgba(99,102,241,0.16)' : '#E0E7FF');

const PaymentReportTab = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const notify = useNotification();

  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [selectedIds, setSelectedIds] = useState(new Set(PAYROLL_STAFF.map((s) => s.id)));

  const filteredStaff = useMemo(
    () =>
      PAYROLL_STAFF.filter(
        (s) =>
          s.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
          s.staffId.toLowerCase().includes(searchQuery.trim().toLowerCase()),
      ),
    [searchQuery],
  );
  const pageCount = Math.max(1, Math.ceil(filteredStaff.length / rowsPerPage));
  const pagedStaff = filteredStaff.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  const toggleRow = (id) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  return (
    <>
      <Grid container spacing={1.5} alignItems="flex-end" sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Report Period</Typography>
          <FormControl fullWidth size="small">
            <Select defaultValue="nov2026">
              <MenuItem value="nov2026">Nov 2026</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3.5 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>or Custom Range</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <TextField size="small" type="month" defaultValue="2026-10" sx={{ flex: 1 }} />
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>To</Typography>
            <TextField size="small" type="month" defaultValue="2026-11" sx={{ flex: 1 }} />
          </Box>
        </Grid>
        <Grid size={{ xs: 6, sm: 3, md: 2 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Staff Category</Typography>
          <FormControl fullWidth size="small">
            <Select defaultValue="All">
              <MenuItem value="All">All Staff</MenuItem>
              <MenuItem value="Teaching">Teaching</MenuItem>
              <MenuItem value="Non-Teaching">Non-Teaching</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 6, sm: 3, md: 2 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12, mb: 0.5 }}>Payment Status</Typography>
          <FormControl fullWidth size="small">
            <Select defaultValue="All">
              <MenuItem value="All">All Status</MenuItem>
              <MenuItem value="Paid">Paid</MenuItem>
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
          { label: 'Staff in Payroll', value: REPORT_TOTALS.totalStaff, colorIndex: 0 },
          { label: 'Total Earnings (Gross)', value: `₦${nf.format(REPORT_TOTALS.totalEarnings)}`, colorIndex: 1 },
          { label: 'Total Deductions', value: `₦${nf.format(REPORT_TOTALS.totalDeductions)}`, colorIndex: 4 },
          { label: 'Total Payment (Net Pay)', value: `₦${nf.format(REPORT_TOTALS.netPay)}`, colorIndex: 1 },
        ].map((c) => (
          <Grid key={c.label} size={{ xs: 12, sm: 6, md: 3 }}>
            <StatCard align="left" accent hideIcon label={c.label} count={c.value} icon={IconBuildingBank} colorIndex={c.colorIndex} />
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
            <FormControl size="small" sx={{ width: 120 }}>
              <Select defaultValue="All">
                <MenuItem value="All">Grade: All</MenuItem>
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ width: 140 }}>
              <Select defaultValue="All">
                <MenuItem value="All">Category: All</MenuItem>
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ width: 120 }}>
              <Select defaultValue="All">
                <MenuItem value="All">Status: All</MenuItem>
              </Select>
            </FormControl>
            <Button
              variant="outlined"
              color="inherit"
              startIcon={<IconFileDownload size={16} />}
              onClick={() => notify.info('Export coming soon')}
              sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
            >
              Export
            </Button>
          </Box>

          <TableContainer>
            <Table size="small" sx={{ minWidth: 900 }}>
              <TableHead sx={{ bgcolor: TABLE_HEAD_BG(isDark) }}>
                <TableRow sx={{ '& .MuiTableCell-root': { borderBottom: `2px solid ${theme.palette.divider}` } }}>
                  <TableCell sx={thCell} padding="checkbox" />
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
                {pagedStaff.map((row, idx) => {
                  const meta = CATEGORY_META[row.category];
                  return (
                    <TableRow key={row.id} hover>
                      <TableCell padding="checkbox">
                        <Checkbox size="small" checked={selectedIds.has(row.id)} onChange={() => toggleRow(row.id)} />
                      </TableCell>
                      <TableCell sx={{ ...tdCell, color: 'text.secondary' }}>{(page - 1) * rowsPerPage + idx + 1}</TableCell>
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
                          label="Paid"
                          size="small"
                          sx={{ bgcolor: '#DCFCE7', color: '#15803D', fontWeight: 700, fontSize: 11 }}
                        />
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
              Showing {(page - 1) * rowsPerPage + 1} – {Math.min(page * rowsPerPage, filteredStaff.length)} of{' '}
              {filteredStaff.length} staff
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Pagination count={pageCount} page={page} onChange={(_, v) => setPage(v)} shape="rounded" color="primary" size="small" />
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>Rows per page</Typography>
                <FormControl size="small">
                  <Select
                    value={rowsPerPage}
                    onChange={(e) => {
                      setRowsPerPage(e.target.value);
                      setPage(1);
                    }}
                    sx={{ minWidth: 64 }}
                  >
                    {[5, 10, 25].map((n) => (
                      <MenuItem key={n} value={n}>
                        {n}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
            </Box>
          </Box>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <ParentCard
              title={<Typography sx={{ fontWeight: 700, fontSize: 15 }}>Payment Advice (Bank Mandate)</Typography>}
              sx={{ '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 }, '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } } }}
            >
              <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 1.5 }}>
                Generate an official payment advice (mandate letter) to the bank for the selected payroll period.
              </Typography>
              {[
                ['Payroll Period:', 'November 2026'],
                ['No. of Staff:', REPORT_TOTALS.totalStaff],
                ['Total Payment (Net Pay):', `₦${nf.format(REPORT_TOTALS.netPay)}`],
              ].map(([k, v]) => (
                <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>{k}</Typography>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>{v}</Typography>
                </Box>
              ))}
              <Button
                fullWidth
                variant="contained"
                color="success"
                startIcon={<IconBuildingBank size={16} />}
                onClick={() => notify.success('Payment advice generated.')}
                sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700, py: 1, mt: 1.5, mb: 1 }}
              >
                Generate Payment Advice
              </Button>
              <Button
                fullWidth
                variant="outlined"
                color="inherit"
                startIcon={<IconEye size={16} />}
                onClick={() => notify.info('Preview Advice coming soon')}
                sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, mb: 1 }}
              >
                Preview Advice
              </Button>
              <Button
                fullWidth
                variant="outlined"
                color="inherit"
                startIcon={<IconFileDownload size={16} />}
                onClick={() => notify.info('Download PDF coming soon')}
                sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
              >
                Download PDF
              </Button>
            </ParentCard>

            <InsightsCard title="Intelligent Insight" badge="AI" items={PAYMENT_ADVICE_INSIGHTS} />
          </Box>
        </Grid>
      </Grid>
    </>
  );
};

export default PaymentReportTab;
