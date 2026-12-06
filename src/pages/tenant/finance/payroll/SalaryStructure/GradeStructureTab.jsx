import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Typography,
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
  Menu,
  Skeleton,
  useTheme,
} from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import {
  IconSearch,
  IconPlus,
  IconUpload,
  IconDownload,
  IconEdit,
  IconTrash,
  IconCoinOff,
  IconMoneybag,
  IconCoins,
} from '@tabler/icons';
import { useNotification } from 'src/hooks/useNotification';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';
import AddGradeModal from './AddGradeModal';
import { CATEGORY_META, computeTotals } from './mockData';
import salaryStructureApi from '@/api/tenant/payroll/salaryStructureApi';

const thCell = { fontWeight: 700, py: 0.75, px: 1 };
const tdCell = { py: 0.5, px: 1 };
const nf = new Intl.NumberFormat('en-NG');

const CellInput = ({ value, onChange, onCommit }) => (
  <TextField
    size="small"
    variant="outlined"
    type="number"
    value={value}
    onChange={(e) => onChange(Number(e.target.value) || 0)}
    onBlur={onCommit}
    sx={{
      width: 92,
      '& .MuiOutlinedInput-input': { py: 0.6, px: 1, fontSize: 12.5 },
    }}
  />
);

const GradeStructureTab = () => {
  const theme = useTheme();
  const notify = useNotification();
  const isDark = theme.palette.mode === 'dark';

  const fixedColBg = isDark ? 'rgba(255,255,255,0.04)' : '#EEF2FF';

  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [anchorEl, setAnchorEl] = useState(null);
  const [menuRow, setMenuRow] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [gradeToEdit, setGradeToEdit] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [gradeToDelete, setGradeToDelete] = useState(null);

  const loadGrades = () => {
    setLoading(true);
    salaryStructureApi
      .getGrades()
      .then(setGrades)
      .catch(() => notify.error('Failed to load salary grades'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadGrades();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredGrades = useMemo(
    () =>
      grades.filter((g) => {
        const matchesSearch = g.gradeLevel.toLowerCase().includes(searchQuery.trim().toLowerCase());
        const matchesCategory = categoryFilter === 'All' || g.category === categoryFilter;
        return matchesSearch && matchesCategory;
      }),
    [grades, searchQuery, categoryFilter],
  );

  const totals = useMemo(
    () =>
      filteredGrades.reduce(
        (acc, g) => ({
          basicSalary: acc.basicSalary + g.basicSalary,
          housingAllowance: acc.housingAllowance + g.housingAllowance,
          transportAllowance: acc.transportAllowance + g.transportAllowance,
          responsibilityAllowance: acc.responsibilityAllowance + g.responsibilityAllowance,
          otherEarnings: acc.otherEarnings + g.otherEarnings,
          totalEarnings: acc.totalEarnings + g.totalEarnings,
          paye: acc.paye + g.paye,
          pension: acc.pension + g.pension,
          nhis: acc.nhis + g.nhis,
          unionDues: acc.unionDues + g.unionDues,
          otherDeductions: acc.otherDeductions + g.otherDeductions,
          totalDeductions: acc.totalDeductions + g.totalDeductions,
          netPay: acc.netPay + g.netPay,
        }),
        {
          basicSalary: 0,
          housingAllowance: 0,
          transportAllowance: 0,
          responsibilityAllowance: 0,
          otherEarnings: 0,
          totalEarnings: 0,
          paye: 0,
          pension: 0,
          nhis: 0,
          unionDues: 0,
          otherDeductions: 0,
          totalDeductions: 0,
          netPay: 0,
        },
      ),
    [filteredGrades],
  );

  const updateGradeField = (id, field, value) => {
    setGrades((prev) => prev.map((g) => (g.id === id ? computeTotals({ ...g, [field]: value }) : g)));
  };

  // Commits on blur, not on every keystroke — the field's already been
  // updated optimistically in local state by updateGradeField above.
  const commitGradeField = (id) => {
    const row = grades.find((g) => g.id === id);
    if (!row) return;
    salaryStructureApi.updateGrade(id, row).catch(() => notify.error(`Failed to save changes to ${row.gradeLevel}.`));
  };

  const handleMenuOpen = (event, row) => {
    event.stopPropagation();
    setAnchorEl(event.currentTarget);
    setMenuRow(row);
  };
  const handleMenuClose = () => setAnchorEl(null);

  const handleAddGrade = () => {
    setModalMode('create');
    setGradeToEdit(null);
    setModalOpen(true);
  };

  const handleEditGrade = (row) => {
    setModalMode('edit');
    setGradeToEdit(row);
    setModalOpen(true);
    handleMenuClose();
  };

  const requestDeleteGrade = (row) => {
    setGradeToDelete(row);
    setDeleteConfirmOpen(true);
    handleMenuClose();
  };

  const handleDeleteGrade = () => {
    const row = gradeToDelete;
    if (!row) return;
    salaryStructureApi
      .deleteGrade(row.id)
      .then(() => {
        setGrades((prev) => prev.filter((g) => g.id !== row.id));
        notify.success(`${row.gradeLevel} removed.`);
      })
      .catch((err) => notify.error(err.response?.data?.message || `Failed to remove ${row.gradeLevel}.`));
  };

  const handleModalSubmit = (values) => {
    const request =
      modalMode === 'edit' && gradeToEdit
        ? salaryStructureApi.updateGrade(gradeToEdit.id, values)
        : salaryStructureApi.createGrade(values);

    request
      .then((saved) => {
        setGrades((prev) =>
          modalMode === 'edit' && gradeToEdit
            ? prev.map((g) => (g.id === gradeToEdit.id ? saved : g))
            : [...prev, saved],
        );
        notify.success(`${values.gradeLevel} ${modalMode === 'edit' ? 'updated' : 'added'}.`);
        setModalOpen(false);
      })
      .catch((err) => notify.error(err.response?.data?.message || 'Failed to save grade.'));
  };

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          mb: 2,
          flexWrap: 'nowrap',
          overflowX: 'auto',
        }}
      >
        <TextField
          size="small"
          placeholder="Search grade (e.g. GL 13)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <IconSearch size={18} />
              </InputAdornment>
            ),
            sx: { borderRadius: '8px' },
          }}
          sx={{ flex: '1 1 200px', minWidth: 170 }}
        />
        <FormControl size="small" sx={{ width: 170, flexShrink: 0 }}>
          <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} sx={{ borderRadius: '8px' }}>
            <MenuItem value="All">Category: All</MenuItem>
            <MenuItem value="Teaching">Teaching</MenuItem>
            <MenuItem value="Non-Teaching">Non-Teaching</MenuItem>
          </Select>
        </FormControl>
        <Button
          size="small"
          variant="contained"
          onClick={handleAddGrade}
          startIcon={<IconPlus size={16} />}
          sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700, whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          Add Grade
        </Button>
        <Button
          size="small"
          variant="outlined"
          color="inherit"
          onClick={() => notify.info('Add Component feature coming soon')}
          startIcon={<IconPlus size={15} />}
          sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          Add Component
        </Button>
        <Button
          size="small"
          variant="outlined"
          color="inherit"
          onClick={() => notify.info('Import feature coming soon')}
          startIcon={<IconUpload size={15} />}
          sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          Import
        </Button>
        <Button
          size="small"
          variant="outlined"
          color="inherit"
          onClick={() => notify.info('Export feature coming soon')}
          startIcon={<IconDownload size={15} />}
          sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          Export
        </Button>
      </Box>

      <TableContainer>
        <Table size="small" sx={{ minWidth: 1180 }}>
          <TableHead>
            <TableRow>
              <TableCell rowSpan={2} sx={{ ...thCell, bgcolor: fixedColBg, verticalAlign: 'middle' }}>
                #
              </TableCell>
              <TableCell rowSpan={2} sx={{ ...thCell, bgcolor: fixedColBg, verticalAlign: 'middle' }}>
                Grade Level
              </TableCell>
              <TableCell rowSpan={2} sx={{ ...thCell, bgcolor: fixedColBg, verticalAlign: 'middle' }}>
                Category
              </TableCell>
              <TableCell
                align="center"
                colSpan={6}
                sx={{
                  ...thCell,
                  bgcolor: isDark ? 'rgba(22,163,74,0.14)' : '#ECFDF5',
                  color: '#15803D',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                  <IconMoneybag size={15} color="#15803D" />
                  Earnings (₦)
                </Box>
              </TableCell>
              <TableCell
                align="center"
                colSpan={6}
                sx={{
                  ...thCell,
                  bgcolor: isDark ? 'rgba(220,38,38,0.14)' : '#FEF2F2',
                  color: '#B91C1C',
                }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                  <IconCoins size={15} color="#B91C1C" />
                  Deductions (₦)
                </Box>
              </TableCell>
              <TableCell rowSpan={2} sx={{ ...thCell, bgcolor: fixedColBg, verticalAlign: 'middle' }}>
                Net Pay (₦)
              </TableCell>
              <TableCell rowSpan={2} sx={{ ...thCell, bgcolor: fixedColBg, verticalAlign: 'middle' }} align="center" />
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
            {loading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <TableRow key={idx}>
                  {Array.from({ length: 17 }).map((__, col) => (
                    <TableCell key={col} sx={tdCell}>
                      <Skeleton variant="text" height={24} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : filteredGrades.length > 0 ? (
              filteredGrades.map((row, idx) => {
                const meta = CATEGORY_META[row.category];
                return (
                  <TableRow key={row.id} hover>
                    <TableCell sx={{ ...tdCell, color: 'text.secondary' }}>{idx + 1}</TableCell>
                    <TableCell sx={{ ...tdCell, fontWeight: 700 }}>{row.gradeLevel}</TableCell>
                    <TableCell sx={tdCell}>
                      <Chip
                        label={row.category}
                        size="small"
                        sx={{ bgcolor: meta.bg, color: meta.color, fontWeight: 700, borderRadius: '8px', fontSize: 11 }}
                      />
                    </TableCell>
                    <TableCell sx={tdCell}>
                      <CellInput
                        value={row.basicSalary}
                        onChange={(v) => updateGradeField(row.id, 'basicSalary', v)}
                        onCommit={() => commitGradeField(row.id)}
                      />
                    </TableCell>
                    <TableCell sx={tdCell}>
                      <CellInput
                        value={row.housingAllowance}
                        onChange={(v) => updateGradeField(row.id, 'housingAllowance', v)}
                        onCommit={() => commitGradeField(row.id)}
                      />
                    </TableCell>
                    <TableCell sx={tdCell}>
                      <CellInput
                        value={row.transportAllowance}
                        onChange={(v) => updateGradeField(row.id, 'transportAllowance', v)}
                        onCommit={() => commitGradeField(row.id)}
                      />
                    </TableCell>
                    <TableCell sx={tdCell}>
                      <CellInput
                        value={row.responsibilityAllowance}
                        onChange={(v) => updateGradeField(row.id, 'responsibilityAllowance', v)}
                        onCommit={() => commitGradeField(row.id)}
                      />
                    </TableCell>
                    <TableCell sx={tdCell}>
                      <CellInput
                        value={row.otherEarnings}
                        onChange={(v) => updateGradeField(row.id, 'otherEarnings', v)}
                        onCommit={() => commitGradeField(row.id)}
                      />
                    </TableCell>
                    <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#15803D' }}>{nf.format(row.totalEarnings)}</TableCell>
                    <TableCell sx={tdCell}>
                      <CellInput value={row.paye} onChange={(v) => updateGradeField(row.id, 'paye', v)} onCommit={() => commitGradeField(row.id)} />
                    </TableCell>
                    <TableCell sx={tdCell}>
                      <CellInput
                        value={row.pension}
                        onChange={(v) => updateGradeField(row.id, 'pension', v)}
                        onCommit={() => commitGradeField(row.id)}
                      />
                    </TableCell>
                    <TableCell sx={tdCell}>
                      <CellInput value={row.nhis} onChange={(v) => updateGradeField(row.id, 'nhis', v)} onCommit={() => commitGradeField(row.id)} />
                    </TableCell>
                    <TableCell sx={tdCell}>
                      <CellInput
                        value={row.unionDues}
                        onChange={(v) => updateGradeField(row.id, 'unionDues', v)}
                        onCommit={() => commitGradeField(row.id)}
                      />
                    </TableCell>
                    <TableCell sx={tdCell}>
                      <CellInput
                        value={row.otherDeductions}
                        onChange={(v) => updateGradeField(row.id, 'otherDeductions', v)}
                        onCommit={() => commitGradeField(row.id)}
                      />
                    </TableCell>
                    <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#B91C1C' }}>{nf.format(row.totalDeductions)}</TableCell>
                    <TableCell sx={{ ...tdCell, fontWeight: 800, color: theme.palette.primary.main }}>
                      {nf.format(row.netPay)}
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
                <TableCell colSpan={17} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                  No grades match the current search.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
          {filteredGrades.length > 0 && (
            <TableBody>
              <TableRow sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.06)' : theme.palette.action.hover }}>
                <TableCell sx={{ ...tdCell, fontWeight: 800 }} colSpan={2}>
                  Total ({filteredGrades.length} Grades)
                </TableCell>
                <TableCell sx={tdCell} />
                <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.basicSalary)}</TableCell>
                <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.housingAllowance)}</TableCell>
                <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.transportAllowance)}</TableCell>
                <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.responsibilityAllowance)}</TableCell>
                <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.otherEarnings)}</TableCell>
                <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#15803D' }}>₦{nf.format(totals.totalEarnings)}</TableCell>
                <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.paye)}</TableCell>
                <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.pension)}</TableCell>
                <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.nhis)}</TableCell>
                <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.unionDues)}</TableCell>
                <TableCell sx={{ ...tdCell, fontWeight: 700 }}>₦{nf.format(totals.otherDeductions)}</TableCell>
                <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#B91C1C' }}>₦{nf.format(totals.totalDeductions)}</TableCell>
                <TableCell sx={{ ...tdCell, fontWeight: 800, color: theme.palette.primary.main }}>
                  ₦{nf.format(totals.netPay)}
                </TableCell>
                <TableCell sx={tdCell} />
              </TableRow>
            </TableBody>
          )}
        </Table>
      </TableContainer>

      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
        <MenuItem onClick={() => handleEditGrade(menuRow)}>
          <IconEdit size={16} style={{ marginRight: 8 }} />
          Edit Grade
        </MenuItem>
        <MenuItem onClick={() => notify.info('Add Component feature coming soon')}>
          <IconCoinOff size={16} style={{ marginRight: 8 }} />
          Add Component
        </MenuItem>
        <MenuItem onClick={() => requestDeleteGrade(menuRow)} sx={{ color: 'error.main' }}>
          <IconTrash size={16} style={{ marginRight: 8 }} />
          Delete Grade
        </MenuItem>
      </Menu>

      <AddGradeModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleModalSubmit}
        mode={modalMode}
        grade={gradeToEdit}
      />

      <ConfirmationDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={handleDeleteGrade}
        title="Delete Grade"
        message={
          gradeToDelete
            ? `Delete ${gradeToDelete.gradeLevel}? This cannot be undone.`
            : 'Delete this grade? This cannot be undone.'
        }
        severity="error"
        confirmText="Delete"
      />
    </>
  );
};

export default GradeStructureTab;
