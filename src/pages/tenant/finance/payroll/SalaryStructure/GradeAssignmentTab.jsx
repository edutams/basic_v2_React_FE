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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Checkbox,
  Menu,
  Avatar,
  Pagination,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  ToggleButtonGroup,
  ToggleButton,
  Skeleton,
  Tooltip,
  useTheme,
} from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import {
  IconSearch,
  IconUserPlus,
  IconChevronDown,
  IconEye,
  IconReplace,
  IconReportMoney,
  IconHistory,
  IconEdit,
  IconUsers,
  IconChalkboard,
  IconUserCheck,
  IconUserX,
  IconList,
  IconLayoutGrid,
} from '@tabler/icons';
import ParentCard from '@/components/shared/ParentCard';
import StatCard, { StatSubtitleParts, STAT_SUBTITLE_COLORS } from '@/components/shared/StatCard';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';
import ReusableDonutChart from '@/components/shared/charts/ReusableDonutChart';
import { LegendItem } from '@/pages/tenant/school-dashboard/AdminDashboard/common';
import InsightsCard from '@/pages/tenant/finance/reports/components/InsightsCard';
import ActionsCard from '@/pages/tenant/finance/reports/components/ActionsCard';
import { useNotification } from 'src/hooks/useNotification';
import salaryStructureApi from '@/api/tenant/payroll/salaryStructureApi';
import { CATEGORY_META } from './mockData';

const thCell = { fontWeight: 700, py: 0.75, px: 1.25 };
const tdCell = { py: 0.5, px: 1.25 };
const nf = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Avatar initial — names are now titled ("Mrs Jane Doe"), so a plain
// split(' ')[1] would grab the first name instead of the surname once the
// title shifts every word over by one. Strip a leading Mr/Mrs first.
const nameInitial = (name) => {
  const parts = (name || '').replace(/^(Mr|Mrs)\s+/, '').split(' ').filter(Boolean);
  return parts[1]?.[0] || parts[0]?.[0] || '';
};
const ROWS_PER_PAGE = 8;
const GRADE_DISTRIBUTION_PALETTE = [
  '#2563EB',
  '#16A34A',
  '#9333EA',
  '#D97706',
  '#0EA5E9',
  '#DB2777',
];

const GradeAssignmentTab = ({ onNavigateToGradeStructure }) => {
  const theme = useTheme();
  const notify = useNotification();
  const isDark = theme.palette.mode === 'dark';

  const [grades, setGrades] = useState([]);
  const [staffRows, setStaffRows] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    teaching: 0,
    nonTeaching: 0,
    assigned: 0,
    unassigned: 0,
    byGrade: [],
    estimatedMonthlyPayroll: 0,
  });
  const [staffMeta, setStaffMeta] = useState({ total: 0, lastPage: 1 });
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState('list');

  const [selectedIds, setSelectedIds] = useState(new Set());
  const [anchorEl, setAnchorEl] = useState(null);
  const [menuRow, setMenuRow] = useState(null);

  const [detailStaff, setDetailStaff] = useState(null);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [assignTargetIds, setAssignTargetIds] = useState([]);
  const [assignTargetRows, setAssignTargetRows] = useState([]);
  const [assignGradeId, setAssignGradeId] = useState('');

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);

  const [unassignedOpen, setUnassignedOpen] = useState(false);
  const [unassignedSearch, setUnassignedSearch] = useState('');
  const [unassignedDebounced, setUnassignedDebounced] = useState('');
  const [unassignedPage, setUnassignedPage] = useState(1);
  const [unassignedRows, setUnassignedRows] = useState([]);
  const [unassignedMeta, setUnassignedMeta] = useState({ total: 0, lastPage: 1 });
  const [unassignedLoading, setUnassignedLoading] = useState(false);
  const [unassignedSelectedIds, setUnassignedSelectedIds] = useState(new Set());

  const [breakdownRow, setBreakdownRow] = useState(null);

  const [historyRow, setHistoryRow] = useState(null);
  const [historyEntries, setHistoryEntries] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearchQuery(searchQuery), 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    salaryStructureApi
      .getGrades()
      .then(setGrades)
      .catch(() => notify.error('Failed to load salary grades.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchStaff = () => {
    setLoading(true);
    salaryStructureApi
      .getStaffAssignments({
        search: debouncedSearchQuery,
        category: categoryFilter,
        gradeId: gradeFilter,
        page,
        perPage: ROWS_PER_PAGE,
      })
      .then(({ data, meta: responseMeta, stats: responseStats }) => {
        setStaffRows(data);
        setStaffMeta({ total: responseMeta.total, lastPage: responseMeta.last_page });
        setStats(responseStats);
      })
      .catch(() => notify.error('Failed to load staff.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStaff();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearchQuery, categoryFilter, gradeFilter, page]);

  useEffect(() => {
    const timer = setTimeout(() => setUnassignedDebounced(unassignedSearch), 400);
    return () => clearTimeout(timer);
  }, [unassignedSearch]);

  useEffect(() => {
    if (!unassignedOpen) return;
    setUnassignedLoading(true);
    salaryStructureApi
      .getStaffAssignments({
        assigned: 'unassigned',
        search: unassignedDebounced,
        page: unassignedPage,
        perPage: ROWS_PER_PAGE,
      })
      .then(({ data, meta: responseMeta }) => {
        setUnassignedRows(data);
        setUnassignedMeta({ total: responseMeta.total, lastPage: responseMeta.last_page });
      })
      .catch(() => notify.error('Failed to load unassigned staff.'))
      .finally(() => setUnassignedLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unassignedOpen, unassignedDebounced, unassignedPage]);

  useEffect(() => {
    if (!historyRow) return;
    setHistoryLoading(true);
    salaryStructureApi
      .getStaffHistory(historyRow.id)
      .then(setHistoryEntries)
      .catch(() => notify.error('Failed to load salary history.'))
      .finally(() => setHistoryLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyRow]);

  // Radio-style preselect: default to the first visible row whenever the
  // page loads or a filter/search drops the previous selection out of view
  // — same convention as StaffManager's detailPanelStaff auto-select.
  useEffect(() => {
    if (staffRows.length === 0) return;
    const stillVisible = [...selectedIds].some((id) => staffRows.some((s) => s.id === id));
    if (!stillVisible) {
      setSelectedIds(new Set([staffRows[0].id]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staffRows]);

  const totalCount = stats.total;
  const teachingCount = stats.teaching;
  const nonTeachingCount = stats.nonTeaching;
  const assignedCount = stats.assigned;
  const unassignedCount = stats.unassigned;
  const estimatedMonthlyPayroll = stats.estimatedMonthlyPayroll;

  const gradeCounts = useMemo(
    () => Object.fromEntries(stats.byGrade.map((g) => [g.gradeId, g.staffCount])),
    [stats.byGrade],
  );

  const topGrade = useMemo(
    () =>
      grades.length
        ? grades.reduce(
            (top, g) => ((gradeCounts[g.id] || 0) > (gradeCounts[top.id] || 0) ? g : top),
            grades[0],
          )
        : null,
    [grades, gradeCounts],
  );

  const donutData = useMemo(
    () =>
      grades.map((g, index) => ({
        name: g.gradeLevel,
        value: gradeCounts[g.id] || 0,
        color: GRADE_DISTRIBUTION_PALETTE[index % GRADE_DISTRIBUTION_PALETTE.length],
      })),
    [grades, gradeCounts],
  );

  const teachingPct = totalCount ? ((teachingCount / totalCount) * 100).toFixed(1) : '0.0';
  const nonTeachingPct = totalCount ? ((nonTeachingCount / totalCount) * 100).toFixed(1) : '0.0';

  const statCards = [
    {
      label: 'Total Staff',
      value: totalCount,
      subtitle: (
        <StatSubtitleParts
          parts={[
            { count: teachingCount, label: 'Teaching', color: STAT_SUBTITLE_COLORS.blue },
            { count: nonTeachingCount, label: 'Non-Teaching', color: STAT_SUBTITLE_COLORS.muted },
          ]}
        />
      ),
      icon: IconUsers,
      colorIndex: 0,
    },
    {
      label: 'Teaching',
      value: teachingCount,
      subtitle: `${teachingPct}% of staff`,
      icon: IconChalkboard,
      colorIndex: 1,
      progress: parseFloat(teachingPct),
    },
    {
      label: 'Non-Teaching',
      value: nonTeachingCount,
      subtitle: `${nonTeachingPct}% of staff`,
      icon: IconUsers,
      colorIndex: 2,
      progress: parseFloat(nonTeachingPct),
    },
    {
      label: 'Assigned Grade',
      value: assignedCount,
      subtitle: `${totalCount ? ((assignedCount / totalCount) * 100).toFixed(1) : '0.0'}% of staff`,
      icon: IconUserCheck,
      colorIndex: 1,
      progress: totalCount ? (assignedCount / totalCount) * 100 : 0,
    },
    {
      label: 'Not Assigned',
      value: unassignedCount,
      subtitle: `${totalCount ? ((unassignedCount / totalCount) * 100).toFixed(1) : '0.0'}% of staff`,
      icon: IconUserX,
      colorIndex: 4,
      progress: totalCount ? (unassignedCount / totalCount) * 100 : 0,
    },
  ];

  const insightItems = [
    {
      text: `${totalCount ? ((assignedCount / totalCount) * 100).toFixed(1) : '0.0'}% of staff (${assignedCount}) have an assigned grade.`,
    },
    {
      text: `${unassignedCount} staff are not assigned to any grade.`,
      tone: 'warning',
      action: { label: 'View', onClick: () => openUnassignedModal() },
    },
    ...(topGrade
      ? [
          {
            text: `${topGrade.gradeLevel} has the highest staff count (${gradeCounts[topGrade.id] || 0}).`,
          },
        ]
      : []),
    { text: `Estimated monthly payroll: ₦${nf.format(estimatedMonthlyPayroll)}.` },
  ];

  const actionItems = [
    {
      title: `Assign grade to ${unassignedCount} unassigned staff`,
      icon: 'users',
      onClick: () => openUnassignedModal(),
    },
    {
      title: 'Review and update grade structure',
      icon: 'layers',
      onClick: () => onNavigateToGradeStructure?.(),
    },
  ];

  const handleMenuOpen = (event, row) => {
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
    setMenuRow(row);
  };
  const handleMenuClose = () => setAnchorEl(null);

  const toggleRow = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Accepts the actual staff ROWS (not just ids) so it can inspect each
  // one's current grade: if every selected staff member already shares the
  // exact same grade, prefill it (a small tweak shouldn't require
  // re-picking from scratch); if they're mixed (or some unassigned), leave
  // the select on its placeholder and let the mixed-grade summary below
  // inform the admin instead of guessing on their behalf.
  const openAssignDialog = (rows) => {
    setAssignTargetIds(rows.map((r) => r.id));
    setAssignTargetRows(rows);
    const gradeIds = rows.map((r) => r.gradeId);
    const uniqueGradeIds = [...new Set(gradeIds)];
    setAssignGradeId(uniqueGradeIds.length === 1 && uniqueGradeIds[0] ? uniqueGradeIds[0] : '');
    setAssignDialogOpen(true);
  };

  // Groups the dialog's target rows by their CURRENT grade (or "Unassigned")
  // so a bulk assign over staff with differing grades shows a clear summary
  // instead of leaving the admin to guess what they're about to change.
  const assignTargetGradeSummary = useMemo(() => {
    const counts = new Map();
    assignTargetRows.forEach((row) => {
      const key = row.gradeLevel || 'Unassigned';
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return [...counts.entries()].map(([label, count]) => ({ label, count }));
  }, [assignTargetRows]);

  const isMixedGradeSelection = assignTargetGradeSummary.length > 1;

  const openUnassignedModal = () => {
    setUnassignedSearch('');
    setUnassignedDebounced('');
    setUnassignedPage(1);
    setUnassignedSelectedIds(new Set());
    setUnassignedOpen(true);
  };

  const toggleUnassignedRow = (id) => {
    setUnassignedSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const requestAssignConfirm = () => {
    const grade = grades.find((g) => g.id === assignGradeId);
    if (!grade) return;

    const changingCount = assignTargetRows.filter((r) => r.gradeId !== assignGradeId).length;
    if (changingCount === 0) {
      // Every selected staff member is already on this exact grade —
      // nothing would actually change, so skip the confirmation step.
      applyGradeAssignment();
      return;
    }

    const alreadyOnGradeCount = assignTargetRows.length - changingCount;
    setConfirmTarget({
      title: assignTargetIds.length > 1 ? 'Assign Grade' : 'Change Grade',
      message:
        assignTargetIds.length > 1
          ? `Assign ${grade.gradeLevel} to ${assignTargetIds.length} staff? ${changingCount} will change grade${alreadyOnGradeCount ? `, ${alreadyOnGradeCount} already on this grade` : ''}. Each affected staff member's current grade assignment, if any, will be ended.`
          : `Change this staff member's grade to ${grade.gradeLevel}? Their current assignment will be ended.`,
      onConfirm: applyGradeAssignment,
    });
    setConfirmOpen(true);
  };

  const applyGradeAssignment = async () => {
    const grade = grades.find((g) => g.id === assignGradeId);
    if (!grade) return;
    try {
      await salaryStructureApi.assignGrade({
        staffUserIds: assignTargetIds,
        salaryGradeId: assignGradeId,
      });
      notify.success(
        assignTargetIds.length > 1
          ? `${assignTargetIds.length} staff assigned to ${grade.gradeLevel}.`
          : `Assigned to ${grade.gradeLevel}.`,
      );
      setAssignDialogOpen(false);
      fetchStaff();
    } catch (error) {
      notify.error(error.response?.data?.message || 'Failed to assign grade.');
    }
  };

  return (
    <Grid container spacing={2}>
      <Grid size={12}>
        <Grid container spacing={1.5}>
          {statCards.map(({ label, value, subtitle, icon, colorIndex, progress }) => (
            <Grid key={label} size={{ xs: 6, sm: 4, md: 2.4 }}>
              <StatCard
                align="left"
                label={label}
                count={value}
                subtitle={subtitle}
                subtitleAfterValue
                icon={icon}
                colorIndex={colorIndex}
                progress={progress}
              />
            </Grid>
          ))}
        </Grid>
      </Grid>

      <Grid size={{ xs: 12, lg: 8 }}>
        <Box
          sx={{
            border: '1px solid',
            borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0',
            borderRadius: '14px',
            p: 1.75,
          }}
        >
          <Grid container spacing={1.5} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12, sm: 6, md: 5 }}>
              <TextField
                fullWidth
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
                  sx: { borderRadius: '8px' },
                }}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 3, md: 2.25 }}>
              <FormControl fullWidth size="small">
                <Select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setPage(1);
                  }}
                  sx={{ borderRadius: '8px' }}
                >
                  <MenuItem value="All">Category: All</MenuItem>
                  <MenuItem value="Teaching">Teaching</MenuItem>
                  <MenuItem value="Non-Teaching">Non-Teaching</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 6, sm: 3, md: 2.25 }}>
              <FormControl fullWidth size="small">
                <Select
                  value={gradeFilter}
                  onChange={(e) => {
                    setGradeFilter(e.target.value);
                    setPage(1);
                  }}
                  sx={{ borderRadius: '8px' }}
                >
                  <MenuItem value="All">Grade: All</MenuItem>
                  {grades.map((g) => (
                    <MenuItem key={g.id} value={g.id}>
                      {g.gradeLevel}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, md: 2.5 }}>
              <Box
                sx={{
                  display: 'flex',
                  columnGap: 2,
                  rowGap: 1,
                  justifyContent: { xs: 'flex-start', md: 'flex-end' },
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  width: '100%',
                }}
              >
                <Tooltip
                  title={selectedIds.size === 0 ? 'Select at least one staff member to assign a grade — you can select multiple and assign them all at once.' : ''}
                  disableHoverListener={selectedIds.size > 0}
                >
                  <span>
                    <Button
                      variant="contained"
                      disabled={selectedIds.size === 0}
                      onClick={() => openAssignDialog(staffRows.filter((r) => selectedIds.has(r.id)))}
                      startIcon={<IconUserPlus size={17} />}
                      endIcon={<IconChevronDown size={15} />}
                      sx={{
                        borderRadius: '8px',
                        textTransform: 'none',
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      Assign Grade
                    </Button>
                  </span>
                </Tooltip>
                <ToggleButtonGroup
                  value={viewMode}
                  exclusive
                  size="small"
                  onChange={(_, val) => val && setViewMode(val)}
                  sx={{
                    flexShrink: 0,
                    '& .MuiToggleButton-root': {
                      borderRadius: '8px !important',
                      border: `1px solid ${theme.palette.divider}`,
                      px: 1,
                    },
                  }}
                >
                  <ToggleButton value="list" aria-label="list view">
                    <IconList size={17} />
                  </ToggleButton>
                  <ToggleButton value="grid" aria-label="grid view">
                    <IconLayoutGrid size={17} />
                  </ToggleButton>
                </ToggleButtonGroup>
              </Box>
            </Grid>
          </Grid>

          {viewMode === 'list' ? (
            <TableContainer>
              <Table size="small" sx={{ minWidth: 900 }}>
                <TableHead
                  sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.06)' : theme.palette.action.hover }}
                >
                  <TableRow
                    sx={{
                      '& .MuiTableCell-root': {
                        borderBottom: `2px solid ${theme.palette.divider}`,
                      },
                    }}
                  >
                    <TableCell sx={thCell} padding="checkbox" />
                    <TableCell sx={thCell}>#</TableCell>
                    <TableCell sx={thCell}>Staff Name</TableCell>
                    <TableCell sx={thCell}>Category</TableCell>
                    <TableCell sx={thCell}>Grade</TableCell>
                    <TableCell sx={thCell}>Gross Earnings (₦)</TableCell>
                    <TableCell sx={thCell}>Deductions (₦)</TableCell>
                    <TableCell sx={thCell}>Net Pay (₦)</TableCell>
                    <TableCell sx={thCell} align="center">
                      Action
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    Array.from({ length: ROWS_PER_PAGE }).map((_, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: 9 }).map((__, j) => (
                          <TableCell key={j} sx={tdCell}>
                            <Skeleton variant="text" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : staffRows.length > 0 ? (
                    staffRows.map((row, index) => {
                      const meta = CATEGORY_META[row.category];
                      const checked = selectedIds.has(row.id);
                      const avatarColorIndex = index % 5;
                      return (
                        <TableRow
                          key={row.id}
                          hover
                          selected={checked}
                          onClick={() => toggleRow(row.id)}
                          sx={{ cursor: 'pointer' }}
                        >
                          <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                            <Checkbox checked={checked} onChange={() => toggleRow(row.id)} />
                          </TableCell>
                          <TableCell sx={{ ...tdCell, color: 'text.secondary' }}>
                            {(page - 1) * ROWS_PER_PAGE + index + 1}
                          </TableCell>
                          <TableCell sx={tdCell}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Avatar
                                sx={{
                                  width: 28,
                                  height: 28,
                                  fontSize: 12.5,
                                  bgcolor: `${['#2563EB', '#16A34A', '#9333EA', '#D97706', '#DC2626'][avatarColorIndex]}22`,
                                  color: ['#2563EB', '#16A34A', '#9333EA', '#D97706', '#DC2626'][
                                    avatarColorIndex
                                  ],
                                }}
                              >
                                {nameInitial(row.fullName || row.name)}
                              </Avatar>
                              <Typography sx={{ fontWeight: 600, fontSize: 13 }}>
                                {row.name}
                                {row.staffId ? ` (${row.staffId})` : ''}
                              </Typography>
                            </Box>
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
                          <TableCell sx={tdCell}>
                            {row.gradeLevel || (
                              <Typography
                                sx={{ fontSize: 12, color: 'warning.main', fontWeight: 700 }}
                              >
                                Unassigned
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell sx={tdCell}>
                            {row.gradeId ? nf.format(row.grossEarnings) : '—'}
                          </TableCell>
                          <TableCell sx={tdCell}>
                            {row.gradeId ? nf.format(row.deductions) : '—'}
                          </TableCell>
                          <TableCell
                            sx={{
                              ...tdCell,
                              fontWeight: 700,
                              color: row.gradeId ? '#15803D' : 'text.secondary',
                            }}
                          >
                            {row.gradeId ? nf.format(row.netPay) : '—'}
                          </TableCell>
                          <TableCell sx={tdCell} align="center">
                            <IconButton size="small" onClick={(e) => handleMenuOpen(e, row)}>
                              <MoreVertIcon fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  ) : (
                    <TableRow>
                      <TableCell colSpan={9} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                        No staff match the current search.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Grid container spacing={1.5}>
              {staffRows.length > 0 ? (
                staffRows.map((row, index) => {
                  const meta = CATEGORY_META[row.category];
                  const checked = selectedIds.has(row.id);
                  const avatarColorIndex = index % 5;
                  return (
                    <Grid key={row.id} size={{ xs: 12, sm: 6, md: 4 }}>
                      <Box
                        onClick={() => toggleRow(row.id)}
                        sx={{
                          border: '1px solid',
                          borderColor: checked ? theme.palette.primary.main : theme.palette.divider,
                          bgcolor: checked
                            ? isDark
                              ? 'rgba(99,102,241,0.08)'
                              : 'primary.lighter'
                            : 'transparent',
                          borderRadius: '12px',
                          p: 1.5,
                          cursor: 'pointer',
                          position: 'relative',
                        }}
                      >
                        <Checkbox
                          checked={checked}
                          onChange={() => toggleRow(row.id)}
                          onClick={(e) => e.stopPropagation()}
                          size="small"
                          sx={{ position: 'absolute', top: 4, right: 4, p: 0.5 }}
                        />
                        <IconButton
                          size="small"
                          onClick={(e) => handleMenuOpen(e, row)}
                          sx={{ position: 'absolute', top: 4, right: 36 }}
                        >
                          <MoreVertIcon fontSize="small" />
                        </IconButton>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, pr: 5 }}>
                          <Avatar
                            sx={{
                              width: 34,
                              height: 34,
                              fontSize: 13.5,
                              bgcolor: `${['#2563EB', '#16A34A', '#9333EA', '#D97706', '#DC2626'][avatarColorIndex]}22`,
                              color: ['#2563EB', '#16A34A', '#9333EA', '#D97706', '#DC2626'][
                                avatarColorIndex
                              ],
                            }}
                          >
                            {nameInitial(row.fullName || row.name)}
                          </Avatar>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography
                              sx={{ fontWeight: 700, fontSize: 13, lineHeight: 1.3 }}
                              noWrap
                            >
                              {row.name}
                            </Typography>
                            <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>
                              {row.staffId}
                            </Typography>
                          </Box>
                        </Box>
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            mb: 0.75,
                          }}
                        >
                          <Chip
                            label={row.category}
                            size="small"
                            sx={{
                              bgcolor: meta.bg,
                              color: meta.color,
                              fontWeight: 700,
                              borderRadius: '8px',
                              fontSize: 10.5,
                            }}
                          />
                          {row.gradeLevel ? (
                            <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
                              {row.gradeLevel}
                            </Typography>
                          ) : (
                            <Typography
                              sx={{ fontSize: 11.5, color: 'warning.main', fontWeight: 700 }}
                            >
                              Unassigned
                            </Typography>
                          )}
                        </Box>
                        <Box
                          sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            pt: 0.75,
                            borderTop: `1px dashed ${theme.palette.divider}`,
                          }}
                        >
                          <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>
                            Net Pay
                          </Typography>
                          <Typography
                            sx={{
                              fontSize: 13,
                              fontWeight: 800,
                              color: row.gradeId ? '#15803D' : 'text.secondary',
                            }}
                          >
                            {row.gradeId ? `₦${nf.format(row.netPay)}` : '—'}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>
                  );
                })
              ) : (
                <Grid size={12}>
                  <Typography align="center" sx={{ py: 3, color: 'text.secondary' }}>
                    No staff match the current search.
                  </Typography>
                </Grid>
              )}
            </Grid>
          )}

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
              Showing {staffMeta.total === 0 ? 0 : (page - 1) * ROWS_PER_PAGE + 1} –{' '}
              {Math.min(page * ROWS_PER_PAGE, staffMeta.total)} of {staffMeta.total} staff
            </Typography>
            <Pagination
              count={staffMeta.lastPage}
              page={page}
              onChange={(_, val) => setPage(val)}
              shape="rounded"
              color="primary"
              size="small"
            />
          </Box>
        </Box>
      </Grid>

      <Grid size={{ xs: 12, lg: 4 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <InsightsCard title="Intelligent Insight" badge="AI" items={insightItems} />

          <ParentCard
            title={
              <Typography sx={{ fontWeight: 700, fontSize: 15.5 }}>
                Staff Distribution by Grades
              </Typography>
            }
            sx={{
              '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 },
              '& .MuiCardContent-root': { p: 2, '&:last-child': { pb: 2 } },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box sx={{ width: 118, flexShrink: 0 }}>
                <ReusableDonutChart
                  data={donutData}
                  height={118}
                  innerRadius={34}
                  outerRadius={54}
                  centerValue={totalCount}
                  centerTitle="Staff"
                  valueFontSize={15}
                  valueFormatter={(v) => v}
                  tooltipFormatter={(value, name) => [`${value} staff`, name]}
                />
              </Box>
              <Box
                sx={{ display: 'flex', flexDirection: 'column', gap: 0.6, flex: 1, minWidth: 0 }}
              >
                {donutData.map((d) => (
                  <LegendItem
                    key={d.name}
                    color={d.color}
                    label={d.name}
                    value={`${d.value} (${totalCount ? ((d.value / totalCount) * 100).toFixed(1) : 0}%)`}
                  />
                ))}
              </Box>
            </Box>
          </ParentCard>

          <ActionsCard
            title="Recommended Actions"
            items={actionItems}
            onItemClick={(action) => action.onClick?.()}
          />
        </Box>
      </Grid>

      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
        <MenuItem
          onClick={() => {
            setDetailStaff(menuRow);
            handleMenuClose();
          }}
        >
          <IconEye size={16} style={{ marginRight: 8 }} />
          View Details
        </MenuItem>
        <MenuItem
          onClick={() => {
            openAssignDialog([menuRow]);
            handleMenuClose();
          }}
        >
          <IconReplace size={16} style={{ marginRight: 8 }} />
          Change Grade
        </MenuItem>
        <MenuItem
          onClick={() => {
            setBreakdownRow(menuRow);
            handleMenuClose();
          }}
        >
          <IconReportMoney size={16} style={{ marginRight: 8 }} />
          Salary Breakdown
        </MenuItem>
        <MenuItem
          onClick={() => {
            setHistoryRow(menuRow);
            handleMenuClose();
          }}
        >
          <IconHistory size={16} style={{ marginRight: 8 }} />
          Salary History
        </MenuItem>
        <MenuItem
          onClick={() => {
            notify.info("Salary overrides aren't supported yet — change the staff's grade assignment instead.");
            handleMenuClose();
          }}
        >
          <IconEdit size={16} style={{ marginRight: 8 }} />
          Edit Salary (Override)
        </MenuItem>
      </Menu>

      {/* View Details */}
      <Dialog
        open={Boolean(detailStaff)}
        onClose={() => setDetailStaff(null)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: '16px' } }}
      >
        {detailStaff && (
          <>
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Avatar
                sx={{
                  width: 40,
                  height: 40,
                  bgcolor: theme.palette.primary.light,
                  color: theme.palette.primary.main,
                }}
              >
                {nameInitial(detailStaff.name)}
              </Avatar>
              <Box>
                <Typography sx={{ fontWeight: 700, fontSize: 16 }}>{detailStaff.name}</Typography>
                <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
                  {detailStaff.staffId}
                </Typography>
              </Box>
            </DialogTitle>
            <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Category</Typography>
                <Chip
                  label={detailStaff.category}
                  size="small"
                  sx={{
                    bgcolor: CATEGORY_META[detailStaff.category].bg,
                    color: CATEGORY_META[detailStaff.category].color,
                    fontWeight: 700,
                  }}
                />
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Grade</Typography>
                <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                  {detailStaff.gradeLevel || 'Unassigned'}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                  Gross Earnings
                </Typography>
                <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                  ₦{nf.format(detailStaff.grossEarnings || 0)}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Deductions</Typography>
                <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#B91C1C' }}>
                  ₦{nf.format(detailStaff.deductions || 0)}
                </Typography>
              </Box>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  pt: 1,
                  borderTop: `1px dashed ${theme.palette.divider}`,
                }}
              >
                <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>Net Pay</Typography>
                <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#15803D' }}>
                  ₦{nf.format(detailStaff.netPay || 0)}
                </Typography>
              </Box>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
              <Button
                variant="outlined"
                color="inherit"
                onClick={() => setDetailStaff(null)}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Close
              </Button>
              <Button
                variant="contained"
                onClick={() => {
                  openAssignDialog([detailStaff]);
                  setDetailStaff(null);
                }}
                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
              >
                Change Grade
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Assign / Change grade */}
      <Dialog
        open={assignDialogOpen}
        onClose={() => setAssignDialogOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: '16px' } }}
      >
        <DialogTitle>
          {assignTargetIds.length > 1
            ? `Assign Grade to ${assignTargetIds.length} Staff`
            : 'Change Grade'}
        </DialogTitle>
        <DialogContent>
          {isMixedGradeSelection && (
            <Box
              sx={{
                mb: 1.5,
                p: 1,
                borderRadius: '8px',
                bgcolor: isDark ? 'rgba(217,119,6,0.12)' : '#FFFBEB',
                border: `1px solid ${isDark ? 'rgba(217,119,6,0.3)' : '#FDE68A'}`,
              }}
            >
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#92400E', mb: 0.25 }}>
                Selected staff are on different grades:
              </Typography>
              <Typography sx={{ fontSize: 12, color: '#92400E' }}>
                {assignTargetGradeSummary.map((g) => `${g.count} on ${g.label}`).join(', ')}
              </Typography>
            </Box>
          )}
          <Typography sx={{ fontWeight: 600, fontSize: 13.5, mb: 0.75, mt: 0.5 }}>
            Grade Level
          </Typography>
          <FormControl fullWidth size="small">
            <Select
              displayEmpty
              value={assignGradeId}
              onChange={(e) => setAssignGradeId(e.target.value)}
            >
              <MenuItem value="" disabled>
                Select a grade
              </MenuItem>
              {grades.map((g) => (
                <MenuItem key={g.id} value={g.id}>
                  {g.gradeLevel} — {g.category} (₦{nf.format(g.netPay)}/mo net)
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            variant="outlined"
            color="inherit"
            onClick={() => setAssignDialogOpen(false)}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={!assignGradeId}
            onClick={requestAssignConfirm}
            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmationDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => confirmTarget?.onConfirm?.()}
        title={confirmTarget?.title}
        message={confirmTarget?.message}
        severity="warning"
        confirmText="Confirm"
      />

      {/* Unassigned staff — "View" / "Assign grade" from Insights & Actions */}
      <Dialog
        open={unassignedOpen}
        onClose={() => setUnassignedOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: '16px' } }}
      >
        <DialogTitle>Unassigned Staff</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            size="small"
            placeholder="Search staff by name or staff ID..."
            value={unassignedSearch}
            onChange={(e) => {
              setUnassignedSearch(e.target.value);
              setUnassignedPage(1);
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <IconSearch size={18} />
                </InputAdornment>
              ),
            }}
            sx={{ mb: 1.5, mt: 0.5 }}
          />
          <TableContainer sx={{ maxHeight: 340 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={thCell} padding="checkbox" />
                  <TableCell sx={thCell}>Staff ID</TableCell>
                  <TableCell sx={thCell}>Staff Name</TableCell>
                  <TableCell sx={thCell}>Category</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {unassignedLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 4 }).map((__, j) => (
                        <TableCell key={j} sx={tdCell}>
                          <Skeleton variant="text" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : unassignedRows.length > 0 ? (
                  unassignedRows.map((row) => {
                    const checked = unassignedSelectedIds.has(row.id);
                    return (
                      <TableRow
                        key={row.id}
                        hover
                        selected={checked}
                        onClick={() => toggleUnassignedRow(row.id)}
                        sx={{ cursor: 'pointer' }}
                      >
                        <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                          <Checkbox checked={checked} onChange={() => toggleUnassignedRow(row.id)} />
                        </TableCell>
                        <TableCell sx={{ ...tdCell, color: 'text.secondary' }}>
                          {row.staffId}
                        </TableCell>
                        <TableCell sx={tdCell}>{row.name}</TableCell>
                        <TableCell sx={tdCell}>
                          <Chip
                            label={row.category}
                            size="small"
                            sx={{
                              bgcolor: CATEGORY_META[row.category].bg,
                              color: CATEGORY_META[row.category].color,
                              fontWeight: 700,
                              borderRadius: '8px',
                              fontSize: 11,
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                      No unassigned staff match this search.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pt: 1.5 }}>
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
              {unassignedSelectedIds.size} selected
            </Typography>
            <Pagination
              count={unassignedMeta.lastPage}
              page={unassignedPage}
              onChange={(_, val) => setUnassignedPage(val)}
              shape="rounded"
              color="primary"
              size="small"
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            variant="outlined"
            color="inherit"
            onClick={() => setUnassignedOpen(false)}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Close
          </Button>
          <Button
            variant="contained"
            disabled={unassignedSelectedIds.size === 0}
            onClick={() => {
              const rows = unassignedRows.filter((r) => unassignedSelectedIds.has(r.id));
              setUnassignedOpen(false);
              openAssignDialog(rows);
            }}
            startIcon={<IconUserPlus size={17} />}
            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
          >
            Assign Grade
          </Button>
        </DialogActions>
      </Dialog>

      {/* Salary Breakdown — looked up from the already-fetched grades list */}
      <Dialog
        open={Boolean(breakdownRow)}
        onClose={() => setBreakdownRow(null)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: '16px' } }}
      >
        {breakdownRow && (
          <>
            <DialogTitle>Salary Breakdown — {breakdownRow.name}</DialogTitle>
            <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {(() => {
                const grade = grades.find((g) => g.id === breakdownRow.gradeId);
                if (!grade) {
                  return (
                    <Typography sx={{ fontSize: 13, color: 'text.secondary', py: 2 }} align="center">
                      This staff member has no grade assigned yet.
                    </Typography>
                  );
                }
                const earnings = (grade.components || []).filter((c) => c.category === 'earning');
                const deductions = (grade.components || []).filter((c) => c.category === 'deduction');
                const rows = [
                  ...earnings.map((c) => [c.name, c.amount]),
                  ['Total Earnings', grade.totalEarnings, true],
                  ...deductions.map((c) => [c.name, c.amount]),
                  ['Total Deductions', grade.totalDeductions, true],
                ];
                return (
                  <>
                    <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mb: 0.5 }}>
                      Grade {grade.gradeLevel}
                    </Typography>
                    {rows.map(([label, value, bold]) => (
                      <Box
                        key={label}
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          ...(bold && { pt: 0.5, borderTop: `1px dashed ${theme.palette.divider}` }),
                        }}
                      >
                        <Typography sx={{ fontSize: 13, fontWeight: bold ? 700 : 400 }}>
                          {label}
                        </Typography>
                        <Typography sx={{ fontSize: 13, fontWeight: bold ? 700 : 600 }}>
                          ₦{nf.format(value || 0)}
                        </Typography>
                      </Box>
                    ))}
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        pt: 1,
                        borderTop: `1px dashed ${theme.palette.divider}`,
                      }}
                    >
                      <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>Net Pay</Typography>
                      <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#15803D' }}>
                        ₦{nf.format(grade.netPay || 0)}
                      </Typography>
                    </Box>
                  </>
                );
              })()}
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
              <Button
                variant="outlined"
                color="inherit"
                onClick={() => setBreakdownRow(null)}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Close
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Salary History */}
      <Dialog
        open={Boolean(historyRow)}
        onClose={() => setHistoryRow(null)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: '16px' } }}
      >
        {historyRow && (
          <>
            <DialogTitle>Salary History — {historyRow.name}</DialogTitle>
            <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
              {historyLoading ? (
                Array.from({ length: 2 }).map((_, i) => (
                  <Skeleton key={i} variant="rounded" height={64} />
                ))
              ) : historyEntries.length > 0 ? (
                historyEntries.map((entry) => (
                  <Box
                    key={entry.id}
                    sx={{
                      border: '1px solid',
                      borderColor: theme.palette.divider,
                      borderRadius: '10px',
                      p: 1.25,
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                      <Typography sx={{ fontWeight: 700, fontSize: 13.5 }}>
                        {entry.gradeLevel || 'Unknown grade'}
                      </Typography>
                      <Chip
                        label={entry.isCurrent ? 'Current' : 'Ended'}
                        size="small"
                        sx={{
                          bgcolor: entry.isCurrent ? '#DCFCE7' : '#F1F5F9',
                          color: entry.isCurrent ? '#15803D' : '#64748B',
                          fontWeight: 700,
                          fontSize: 11,
                        }}
                      />
                    </Box>
                    <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>
                      Net Pay: ₦{nf.format(entry.netPay || 0)} · {entry.bankName || 'No bank on file'}
                      {entry.accountNumber ? ` (${entry.accountNumber})` : ''}
                    </Typography>
                    <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 0.25 }}>
                      Effective {entry.effectiveDate}
                      {entry.endedAt ? ` – ${entry.endedAt}` : ' – present'}
                      {entry.assignedBy ? ` · Assigned by ${entry.assignedBy}` : ''}
                    </Typography>
                  </Box>
                ))
              ) : (
                <Typography sx={{ fontSize: 13, color: 'text.secondary', py: 2 }} align="center">
                  No salary assignment history yet.
                </Typography>
              )}
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
              <Button
                variant="outlined"
                color="inherit"
                onClick={() => setHistoryRow(null)}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Close
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Grid>
  );
};

export default GradeAssignmentTab;
