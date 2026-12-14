import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import ManageComponentsModal from './ManageComponentsModal';
import { CATEGORY_META } from './mockData';
import salaryStructureApi from '@/api/tenant/payroll/salaryStructureApi';

const thCell = { fontWeight: 700, py: 0.75, px: 1 };
const tdCell = { py: 0.5, px: 1 };
const nf = new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// Shows a comma-formatted value at rest, a plain editable number while
// focused — a native number input can't show "12,000", so this swaps
// representations on focus/blur rather than fighting the input type.
export const CellInput = ({ value, onCommit }) => {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(String(value ?? 0));

  useEffect(() => {
    if (!focused) setDraft(String(value ?? 0));
  }, [value, focused]);

  return (
    <TextField
      size="small"
      variant="outlined"
      type={focused ? 'number' : 'text'}
      value={focused ? draft : nf.format(Number(value) || 0)}
      onFocus={() => {
        setFocused(true);
        setDraft(String(value ?? 0));
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        setFocused(false);
        const parsed = Number(draft) || 0;
        if (parsed !== Number(value)) onCommit(parsed);
      }}
      onKeyDown={(e) => {
        // Enter commits immediately instead of requiring the user to
        // click/tab away first — blurring reuses the exact same commit
        // logic above rather than duplicating it.
        if (e.key === 'Enter') {
          e.preventDefault();
          e.target.blur();
        }
      }}
      sx={{
        width: 100,
        '& .MuiOutlinedInput-input': { py: 0.6, px: 1, fontSize: 12.5, textAlign: 'right' },
      }}
    />
  );
};

const GradeStructureTab = () => {
  const theme = useTheme();
  const notify = useNotification();
  const isDark = theme.palette.mode === 'dark';

  const fixedColBg = isDark ? 'rgba(255,255,255,0.04)' : '#EEF2FF';
  // Solid, deep backgrounds — the earlier pale tint (#ECFDF5/#FEF2F2) read as
  // washed-out/not obvious that this is a two-column Earnings/Deductions
  // grouping; white-on-solid-color is unambiguous at a glance.
  const earningHeadBg = '#15803D';
  const deductionHeadBg = '#B91C1C';

  const [grades, setGrades] = useState([]);
  const [components, setComponents] = useState([]);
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
  const [manageComponentsOpen, setManageComponentsOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const fileInputRef = useRef(null);

  const loadGrades = () =>
    salaryStructureApi
      .getGrades()
      .then(setGrades)
      .catch(() => notify.error('Failed to load salary grades'));

  const loadComponents = () =>
    salaryStructureApi
      .getComponents()
      .then(setComponents)
      .catch(() => notify.error('Failed to load salary components'));

  useEffect(() => {
    setLoading(true);
    Promise.all([loadGrades(), loadComponents()]).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const earningComponents = useMemo(
    () => components.filter((c) => c.category === 'earning' && c.isActive).sort((a, b) => a.displayOrder - b.displayOrder),
    [components],
  );
  const deductionComponents = useMemo(
    () => components.filter((c) => c.category === 'deduction' && c.isActive).sort((a, b) => a.displayOrder - b.displayOrder),
    [components],
  );
  const orderedComponents = useMemo(
    () => [...earningComponents, ...deductionComponents],
    [earningComponents, deductionComponents],
  );

  const filteredGrades = useMemo(
    () =>
      grades.filter((g) => {
        const matchesSearch = g.gradeLevel.toLowerCase().includes(searchQuery.trim().toLowerCase());
        const matchesCategory = categoryFilter === 'All' || g.category === categoryFilter;
        return matchesSearch && matchesCategory;
      }),
    [grades, searchQuery, categoryFilter],
  );

  const amountFor = (grade, componentId) => grade.components?.find((c) => c.componentId === componentId)?.amount ?? 0;

  const commitCellAmount = (grade, componentId, amount) => {
    const componentName = components.find((c) => c.id === componentId)?.name || 'Component';
    salaryStructureApi
      .updateGradeComponentAmount(grade.id, componentId, amount)
      .then((updated) => {
        setGrades((prev) => prev.map((g) => (g.id === grade.id ? updated : g)));
        notify.success(`${grade.gradeLevel} — ${componentName} updated.`);
      })
      .catch((err) => notify.error(err.response?.data?.message || `Failed to update ${grade.gradeLevel} — ${componentName}.`));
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

  const handleCreateComponent = (data) =>
    salaryStructureApi
      .createComponent(data)
      .then((created) => {
        setComponents((prev) => [...prev, created]);
        notify.success(`${data.name} added.`);
      })
      .catch((err) => notify.error(err.response?.data?.message || 'Failed to add component.'));

  const handleUpdateComponent = (id, data) =>
    salaryStructureApi
      .updateComponent(id, data)
      .then((updated) => {
        setComponents((prev) => prev.map((c) => (c.id === id ? updated : c)));
        loadGrades();
        notify.success(`${data.name} updated.`);
      })
      .catch((err) => notify.error(err.response?.data?.message || 'Failed to update component.'));

  const handleDeleteComponent = (component) =>
    salaryStructureApi
      .deleteComponent(component.id)
      .then(() => {
        setComponents((prev) => prev.filter((c) => c.id !== component.id));
        notify.success(`${component.name} removed.`);
      })
      .catch((err) => notify.error(err.response?.data?.message || `"${component.name}" is in use and cannot be deleted.`));

  const handleExport = () => {
    setExporting(true);
    salaryStructureApi
      .exportGrades()
      .then((blob) => downloadBlob(blob, 'salary-grades.xlsx'))
      .catch(() => notify.error('Failed to export salary grades.'))
      .finally(() => setExporting(false));
  };

  const handleImportFileSelected = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImporting(true);
    salaryStructureApi
      .importGrades(file)
      .then((res) => {
        notify.success(res.message || 'Import complete.');
        if (res.data?.unknown_columns?.length) {
          notify.error(`Ignored unrecognized column(s): ${res.data.unknown_columns.join(', ')}`);
        }
        if (res.data?.skipped_rows?.length) {
          res.data.skipped_rows.forEach((row) => notify.error(row));
        }
        Promise.all([loadGrades(), loadComponents()]);
      })
      .catch((err) => notify.error(err.response?.data?.message || 'Failed to import file.'))
      .finally(() => setImporting(false));
  };

  const colCount = 3 + orderedComponents.length + 2;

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
          Add Salary Grade
        </Button>
        <Button
          size="small"
          variant="outlined"
          color="inherit"
          onClick={() => setManageComponentsOpen(true)}
          startIcon={<IconPlus size={15} />}
          sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          Add Salary Component
        </Button>
        <Button
          size="small"
          variant="outlined"
          color="inherit"
          disabled={importing}
          onClick={() => fileInputRef.current?.click()}
          startIcon={<IconUpload size={15} />}
          sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          Import
        </Button>
        <input ref={fileInputRef} type="file" accept=".xlsx,.xls" hidden onChange={handleImportFileSelected} />
        <Button
          size="small"
          variant="outlined"
          color="inherit"
          disabled={exporting}
          onClick={handleExport}
          startIcon={<IconDownload size={15} />}
          sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          Export
        </Button>
      </Box>

      <TableContainer>
        <Table size="small" sx={{ minWidth: 900 + orderedComponents.length * 100 }}>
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
              {earningComponents.length > 0 && (
                <TableCell
                  align="center"
                  colSpan={earningComponents.length + 1}
                  sx={{ ...thCell, bgcolor: earningHeadBg, color: '#fff' }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                    <IconMoneybag size={15} color="#fff" />
                    Earnings (₦)
                  </Box>
                </TableCell>
              )}
              {deductionComponents.length > 0 && (
                <TableCell
                  align="center"
                  colSpan={deductionComponents.length + 1}
                  sx={{ ...thCell, bgcolor: deductionHeadBg, color: '#fff' }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                    <IconCoins size={15} color="#fff" />
                    Deductions (₦)
                  </Box>
                </TableCell>
              )}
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
              {earningComponents.map((component) => (
                <TableCell key={component.id} sx={thCell}>
                  {component.name}
                </TableCell>
              ))}
              {earningComponents.length > 0 && (
                <TableCell sx={{ ...thCell, color: '#15803D' }}>Total Earnings</TableCell>
              )}
              {deductionComponents.map((component) => (
                <TableCell key={component.id} sx={thCell}>
                  {component.name}
                </TableCell>
              ))}
              {deductionComponents.length > 0 && (
                <TableCell sx={{ ...thCell, color: '#B91C1C' }}>Total Deductions</TableCell>
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              Array.from({ length: 4 }).map((_, idx) => (
                <TableRow key={idx}>
                  {Array.from({ length: colCount }).map((__, col) => (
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
                    {earningComponents.map((component) => (
                      <TableCell key={component.id} sx={tdCell}>
                        <CellInput
                          value={amountFor(row, component.id)}
                          onCommit={(amount) => commitCellAmount(row, component.id, amount)}
                        />
                      </TableCell>
                    ))}
                    {earningComponents.length > 0 && (
                      <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#15803D' }}>
                        {nf.format(row.totalEarnings)}
                      </TableCell>
                    )}
                    {deductionComponents.map((component) => (
                      <TableCell key={component.id} sx={tdCell}>
                        <CellInput
                          value={amountFor(row, component.id)}
                          onCommit={(amount) => commitCellAmount(row, component.id, amount)}
                        />
                      </TableCell>
                    ))}
                    {deductionComponents.length > 0 && (
                      <TableCell sx={{ ...tdCell, fontWeight: 800, color: '#B91C1C' }}>
                        {nf.format(row.totalDeductions)}
                      </TableCell>
                    )}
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
                <TableCell colSpan={colCount} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                  No grades match the current search.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose}>
        <MenuItem onClick={() => handleEditGrade(menuRow)}>
          <IconEdit size={16} style={{ marginRight: 8 }} />
          Edit Grade
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleMenuClose();
            setManageComponentsOpen(true);
          }}
        >
          <IconCoinOff size={16} style={{ marginRight: 8 }} />
          Manage Components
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
        components={components}
      />

      <ManageComponentsModal
        open={manageComponentsOpen}
        onClose={() => setManageComponentsOpen(false)}
        components={[...earningComponents, ...deductionComponents].concat(
          components.filter((c) => !c.isActive),
        )}
        onCreate={handleCreateComponent}
        onUpdate={handleUpdateComponent}
        onDelete={handleDeleteComponent}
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
