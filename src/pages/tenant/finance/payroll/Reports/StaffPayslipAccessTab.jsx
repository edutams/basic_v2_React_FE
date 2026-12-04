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
  useTheme,
} from '@mui/material';
import {
  IconSearch,
  IconEye,
  IconPrinter,
  IconFileDownload,
  IconMail,
  IconUsers,
  IconFileText,
} from '@tabler/icons';
import ParentCard from '@/components/shared/ParentCard';
import InsightsCard from '@/pages/tenant/finance/reports/components/InsightsCard';
import { useNotification } from 'src/hooks/useNotification';
import { PAYROLL_STAFF, CATEGORY_META, REPORT_TOTALS, PAYSLIP_ACCESS_INSIGHTS } from './mockData';

const thCell = { fontWeight: 700, py: 0.6, px: 1, fontSize: 12 };
const tdCell = { py: 0.5, px: 1, fontSize: 12.5 };
const nf = new Intl.NumberFormat('en-NG');
const ROWS_PER_PAGE = 5;

const DEPARTMENTS_TEACHING = ['Mathematics', 'English Language', 'Basic Science', 'Social Studies'];
const DEPARTMENTS_NON_TEACHING = ['Administration', 'Accounts', 'Facilities'];
const departmentFor = (staff) =>
  staff.category === 'Teaching'
    ? DEPARTMENTS_TEACHING[staff.id % DEPARTMENTS_TEACHING.length]
    : DEPARTMENTS_NON_TEACHING[staff.id % DEPARTMENTS_NON_TEACHING.length];

const StaffPayslipAccessTab = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const notify = useNotification();

  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selectedStaff, setSelectedStaff] = useState(null);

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

  // Radio-style preselect: default to the first visible row, same
  // convention as Salary Structure's Grade Assignment staff table.
  useEffect(() => {
    if (pagedStaff.length === 0) return;
    const stillVisible = selectedStaff && pagedStaff.some((s) => s.id === selectedStaff.id);
    if (!stillVisible) setSelectedStaff(pagedStaff[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagedStaff]);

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
            startIcon={<IconSearch size={16} />}
            onClick={() => notify.success('Search applied.')}
            sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700, whiteSpace: 'nowrap' }}
          >
            Search
          </Button>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <ParentCard
            title={<Typography sx={{ fontWeight: 700, fontSize: 15 }}>Staff List ({filteredStaff.length})</Typography>}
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
                  {pagedStaff.map((row, idx) => {
                    const meta = CATEGORY_META[row.category];
                    const active = selectedStaff?.id === row.id;
                    return (
                      <TableRow
                        key={row.id}
                        hover
                        selected={active}
                        onClick={() => setSelectedStaff(row)}
                        sx={{ cursor: 'pointer' }}
                      >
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
                  })}
                </TableBody>
              </Table>
            </TableContainer>
            <Box sx={{ display: 'flex', justifyContent: 'center', pt: 1.5 }}>
              <Pagination count={pageCount} page={page} onChange={(_, v) => setPage(v)} shape="rounded" color="primary" size="small" />
            </Box>
          </ParentCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }}>
          <ParentCard
            title={<Typography sx={{ fontWeight: 700, fontSize: 15 }}>Staff Payslip</Typography>}
            codeModel={
              <Chip label="Published" size="small" icon={<IconFileText size={13} />} sx={{ bgcolor: '#DCFCE7', color: '#15803D', fontWeight: 700 }} />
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
                        bgcolor: `${['#2563EB', '#16A34A', '#9333EA', '#D97706', '#DC2626'][selectedStaff.avatarColorIndex]}22`,
                        color: ['#2563EB', '#16A34A', '#9333EA', '#D97706', '#DC2626'][selectedStaff.avatarColorIndex],
                      }}
                    >
                      {selectedStaff.name.split(' ')[1]?.[0]}
                    </Avatar>
                    <Box>
                      <Typography sx={{ fontWeight: 700, fontSize: 14.5 }}>{selectedStaff.name}</Typography>
                      <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>
                        Staff ID: {selectedStaff.staffId} &nbsp;|&nbsp; Grade: {selectedStaff.gradeLevel} &nbsp;|&nbsp; Category:{' '}
                        {selectedStaff.category} &nbsp;|&nbsp; Department: {departmentFor(selectedStaff)}
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ textAlign: 'right' }}>
                    <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>Payslip for</Typography>
                    <Typography sx={{ fontWeight: 700, fontSize: 12.5 }}>November 2026</Typography>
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
                          ['Other Allowance', selectedStaff.otherEarnings],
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
                  <Button fullWidth variant="contained" startIcon={<IconPrinter size={16} />} onClick={() => window.print()} sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700 }}>
                    Print Payslip
                  </Button>
                  <Button fullWidth variant="outlined" color="inherit" startIcon={<IconFileDownload size={16} />} onClick={() => notify.info('Download PDF coming soon')} sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}>
                    Download PDF
                  </Button>
                  <Button fullWidth variant="outlined" color="inherit" startIcon={<IconMail size={16} />} onClick={() => notify.info('Email Payslip coming soon')} sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}>
                    Email Payslip
                  </Button>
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
                ['Selected Period:', 'November 2026'],
                ['Total Staff:', REPORT_TOTALS.totalStaff],
                ['Published Payslips:', `${REPORT_TOTALS.totalStaff} (100%)`],
              ].map(([k, v]) => (
                <Box key={k} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
                  <IconUsers size={14} color="#4338CA" />
                  <Typography sx={{ fontSize: 12, color: 'text.secondary', flex: 1 }}>{k}</Typography>
                  <Typography sx={{ fontSize: 12.5, fontWeight: 700 }}>{v}</Typography>
                </Box>
              ))}
            </ParentCard>

            <InsightsCard title="Intelligent Insight" badge="AI" items={PAYSLIP_ACCESS_INSIGHTS} />
          </Box>
        </Grid>
      </Grid>
    </>
  );
};

export default StaffPayslipAccessTab;
