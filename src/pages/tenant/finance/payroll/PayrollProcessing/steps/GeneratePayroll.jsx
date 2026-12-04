import React, { useMemo, useState } from 'react';
import {
  Box,
  Typography,
  Grid,
  Button,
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
  Menu,
  Pagination,
  useTheme,
} from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import {
  IconPlayerPlay,
  IconRefresh,
  IconChevronDown,
  IconUsers,
  IconMoneybag,
  IconCoins,
  IconWallet,
  IconEye,
  IconReplace,
  IconUserX,
} from '@tabler/icons';
import StatCard from '@/components/shared/StatCard';
import ActionsCard from '@/pages/tenant/finance/reports/components/ActionsCard';
import InsightsCard from '@/pages/tenant/finance/reports/components/InsightsCard';
import { useNotification } from 'src/hooks/useNotification';
import SubTabPills from '../SubTabPills';
import { PAYROLL_STAFF, UNASSIGNED_STAFF_COUNT, computePayrollTotals } from '../mockData';

const thCell = { fontWeight: 700, py: 0.75, px: 1 };
const tdCell = { py: 0.5, px: 1 };
const nf = new Intl.NumberFormat('en-NG');
const ROWS_PER_PAGE = 8;

const SUB_TABS = [
  { value: 'details', label: 'Payroll Details' },
  { value: 'earnings', label: 'Earnings Summary' },
  { value: 'deductions', label: 'Deductions Summary' },
  { value: 'history', label: 'Payroll History' },
];

const GeneratePayroll = ({ onAdvance }) => {
  const theme = useTheme();
  const notify = useNotification();
  const isDark = theme.palette.mode === 'dark';
  const fixedColBg = isDark ? 'rgba(255,255,255,0.04)' : '#EEF2FF';

  const [generated, setGenerated] = useState(true);
  const [subTab, setSubTab] = useState('details');
  const [page, setPage] = useState(1);
  const [anchorEl, setAnchorEl] = useState(null);
  const [menuRow, setMenuRow] = useState(null);

  const totals = useMemo(() => computePayrollTotals(PAYROLL_STAFF), []);

  const pageCount = Math.max(1, Math.ceil(PAYROLL_STAFF.length / ROWS_PER_PAGE));
  const pagedStaff = PAYROLL_STAFF.slice((page - 1) * ROWS_PER_PAGE, page * ROWS_PER_PAGE);

  const handleMenuOpen = (e, row) => {
    e.stopPropagation();
    setAnchorEl(e.currentTarget);
    setMenuRow(row);
  };
  const handleMenuClose = () => setAnchorEl(null);

  const insightItems = [
    { text: `Payroll generated for ${PAYROLL_STAFF.length} staff (${((PAYROLL_STAFF.length / (PAYROLL_STAFF.length + UNASSIGNED_STAFF_COUNT)) * 100).toFixed(1)}% of total staff).` },
    {
      text: `${UNASSIGNED_STAFF_COUNT} staff are not included (no grade or inactive).`,
      tone: 'warning',
      action: { label: 'View', onClick: () => notify.info('Unassigned staff list coming soon') },
    },
    { text: 'Net payroll is 2.8% higher than the previous term (₦2,603,200).' },
  ];

  const actionItems = [
    { title: 'Process Payment (Bank/Integration)', icon: 'database', onClick: () => notify.info('Process Payment feature coming soon') },
    { title: 'Publish Payslips', icon: 'chart', onClick: () => notify.info('Publish Payslips feature coming soon') },
    { title: 'Download Payroll Report', icon: 'calendar', onClick: () => notify.info('Download Payroll Report feature coming soon') },
  ];

  return (
    <>
      <Grid container spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, sm: 4, md: 2.5 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12.5, mb: 0.5 }}>Payroll Month *</Typography>
          <FormControl fullWidth size="small">
            <Select defaultValue="nov2026" sx={{ borderRadius: '8px' }}>
              <MenuItem value="nov2026">November 2026</MenuItem>
              <MenuItem value="oct2026">October 2026</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 12, sm: 4, md: 2.5 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12.5, mb: 0.5 }}>Payroll Type</Typography>
          <FormControl fullWidth size="small">
            <Select defaultValue="regular" sx={{ borderRadius: '8px' }}>
              <MenuItem value="regular">Regular Payroll</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 12, sm: 4, md: 2 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 12.5, mb: 0.5 }}>Status</Typography>
          <Chip
            label="Draft"
            size="small"
            sx={{ bgcolor: '#FEF3C7', color: '#92400E', fontWeight: 700, borderRadius: '8px' }}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4.5 }}>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
            <Button
              variant="contained"
              onClick={() => {
                setGenerated(true);
                notify.success('Payroll generated.');
              }}
              startIcon={<IconPlayerPlay size={16} />}
              sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700, whiteSpace: 'nowrap' }}
            >
              Generate Payroll
            </Button>
            <Button
              variant="outlined"
              color="inherit"
              onClick={() => notify.info('Payroll refreshed.')}
              startIcon={<IconRefresh size={16} />}
              sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}
            >
              Refresh
            </Button>
            <Button
              variant="outlined"
              color="inherit"
              onClick={() => notify.info('More actions coming soon')}
              endIcon={<IconChevronDown size={15} />}
              sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}
            >
              More Actions
            </Button>
          </Box>
        </Grid>
      </Grid>

      {generated && (
        <>
          <Grid container spacing={1.5} sx={{ mb: 2 }}>
            {[
              { label: 'Payroll Staff', value: PAYROLL_STAFF.length, icon: IconUsers, colorIndex: 0 },
              { label: 'Total Earnings (Gross)', value: `₦${nf.format(totals.totalEarnings)}`, icon: IconMoneybag, colorIndex: 1 },
              { label: 'Total Deductions', value: `₦${nf.format(totals.totalDeductions)}`, icon: IconWallet, colorIndex: 4 },
              { label: 'Total Net Pay', value: `₦${nf.format(totals.netPay)}`, icon: IconCoins, colorIndex: 1 },
            ].map((c) => (
              <Grid key={c.label} size={{ xs: 12, sm: 6, md: 3 }}>
                <StatCard align="left" accent label={c.label} count={c.value} icon={c.icon} colorIndex={c.colorIndex} />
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
                  <TableContainer>
                    <Table size="small" sx={{ minWidth: 1250 }}>
                      <TableHead>
                        <TableRow>
                          <TableCell rowSpan={2} sx={{ ...thCell, bgcolor: fixedColBg, verticalAlign: 'middle' }}>
                            #
                          </TableCell>
                          <TableCell rowSpan={2} sx={{ ...thCell, bgcolor: fixedColBg, verticalAlign: 'middle' }}>
                            Staff ID
                          </TableCell>
                          <TableCell rowSpan={2} sx={{ ...thCell, bgcolor: fixedColBg, verticalAlign: 'middle' }}>
                            Staff Name
                          </TableCell>
                          <TableCell rowSpan={2} sx={{ ...thCell, bgcolor: fixedColBg, verticalAlign: 'middle' }}>
                            Grade
                          </TableCell>
                          <TableCell
                            align="center"
                            colSpan={6}
                            sx={{ ...thCell, bgcolor: isDark ? 'rgba(22,163,74,0.14)' : '#ECFDF5', color: '#15803D' }}
                          >
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                              <IconMoneybag size={15} color="#15803D" />
                              Earnings (₦)
                            </Box>
                          </TableCell>
                          <TableCell
                            align="center"
                            colSpan={6}
                            sx={{ ...thCell, bgcolor: isDark ? 'rgba(220,38,38,0.14)' : '#FEF2F2', color: '#B91C1C' }}
                          >
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                              <IconCoins size={15} color="#B91C1C" />
                              Deductions (₦)
                            </Box>
                          </TableCell>
                          <TableCell rowSpan={2} sx={{ ...thCell, bgcolor: fixedColBg, verticalAlign: 'middle' }}>
                            Net Pay (₦)
                          </TableCell>
                          <TableCell rowSpan={2} sx={{ ...thCell, bgcolor: fixedColBg }} align="center" />
                        </TableRow>
                        <TableRow
                          sx={{
                            bgcolor: isDark ? 'rgba(255,255,255,0.06)' : theme.palette.action.hover,
                            '& .MuiTableCell-root': { borderBottom: `2px solid ${theme.palette.divider}` },
                          }}
                        >
                          <TableCell sx={thCell}>Basic Salary</TableCell>
                          <TableCell sx={thCell}>Housing Allowance</TableCell>
                          <TableCell sx={thCell}>Transport Allowance</TableCell>
                          <TableCell sx={thCell}>Responsibility Allowance</TableCell>
                          <TableCell sx={thCell}>Other Earnings</TableCell>
                          <TableCell sx={thCell}>Total Earnings</TableCell>
                          <TableCell sx={thCell}>PAYE (10%)</TableCell>
                          <TableCell sx={thCell}>Pension (8%)</TableCell>
                          <TableCell sx={thCell}>NHIS (Fixed)</TableCell>
                          <TableCell sx={thCell}>Union Dues</TableCell>
                          <TableCell sx={thCell}>Other Deductions</TableCell>
                          <TableCell sx={thCell}>Total Deductions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {pagedStaff.map((row, idx) => (
                          <TableRow key={row.id} hover>
                            <TableCell sx={{ ...tdCell, color: 'text.secondary' }}>
                              {(page - 1) * ROWS_PER_PAGE + idx + 1}
                            </TableCell>
                            <TableCell sx={{ ...tdCell, color: 'text.secondary' }}>{row.staffId}</TableCell>
                            <TableCell sx={{ ...tdCell, fontWeight: 600 }}>{row.name}</TableCell>
                            <TableCell sx={{ ...tdCell, fontWeight: 700 }}>{row.gradeLevel}</TableCell>
                            <TableCell sx={tdCell}>{nf.format(row.basicSalary)}</TableCell>
                            <TableCell sx={tdCell}>{nf.format(row.housingAllowance)}</TableCell>
                            <TableCell sx={tdCell}>{nf.format(row.transportAllowance)}</TableCell>
                            <TableCell sx={tdCell}>{nf.format(row.responsibilityAllowance)}</TableCell>
                            <TableCell sx={tdCell}>{nf.format(row.otherEarnings)}</TableCell>
                            <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#15803D' }}>
                              {nf.format(row.totalEarnings)}
                            </TableCell>
                            <TableCell sx={tdCell}>{nf.format(row.paye)}</TableCell>
                            <TableCell sx={tdCell}>{nf.format(row.pension)}</TableCell>
                            <TableCell sx={tdCell}>{nf.format(row.nhis)}</TableCell>
                            <TableCell sx={tdCell}>{nf.format(row.unionDues)}</TableCell>
                            <TableCell sx={tdCell}>{nf.format(row.otherDeductions)}</TableCell>
                            <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#B91C1C' }}>
                              {nf.format(row.totalDeductions)}
                            </TableCell>
                            <TableCell sx={{ ...tdCell, fontWeight: 800, color: theme.palette.primary.main }}>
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
                        <TableRow sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.06)' : theme.palette.action.hover }}>
                          <TableCell sx={{ ...tdCell, fontWeight: 800 }} colSpan={4}>
                            Total ({PAYROLL_STAFF.length} Staff)
                          </TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.basicSalary)}</TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.housingAllowance)}</TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.transportAllowance)}</TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 700 }}>
                            ₦{nf.format(totals.responsibilityAllowance)}
                          </TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.otherEarnings)}</TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#15803D' }}>
                            ₦{nf.format(totals.totalEarnings)}
                          </TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.paye)}</TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.pension)}</TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.nhis)}</TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.unionDues)}</TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.otherDeductions)}</TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#B91C1C' }}>
                            ₦{nf.format(totals.totalDeductions)}
                          </TableCell>
                          <TableCell sx={{ ...tdCell, fontWeight: 800, color: theme.palette.primary.main }}>
                            ₦{nf.format(totals.netPay)}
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
                      Showing {(page - 1) * ROWS_PER_PAGE + 1} –{' '}
                      {Math.min(page * ROWS_PER_PAGE, PAYROLL_STAFF.length)} of {PAYROLL_STAFF.length} staff
                    </Typography>
                    <Pagination
                      count={pageCount}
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
                <Button
                  fullWidth
                  variant="contained"
                  onClick={onAdvance}
                  sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700, py: 1.1 }}
                >
                  Review & Approve Payroll
                </Button>
                <ActionsCard title="Actions" items={actionItems} onItemClick={(a) => a.onClick?.()} />
              </Box>
            </Grid>
          </Grid>
        </>
      )}

      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
        <MenuItem onClick={() => notify.info('View Payslip coming soon')}>
          <IconEye size={16} style={{ marginRight: 8 }} />
          View Payslip
        </MenuItem>
        <MenuItem onClick={() => notify.info('Adjust / Override coming soon')}>
          <IconReplace size={16} style={{ marginRight: 8 }} />
          Adjust / Override
        </MenuItem>
        <MenuItem onClick={() => notify.info('Exclude from Payroll coming soon')} sx={{ color: 'error.main' }}>
          <IconUserX size={16} style={{ marginRight: 8 }} />
          Exclude from Payroll
        </MenuItem>
      </Menu>
    </>
  );
};

export default GeneratePayroll;
