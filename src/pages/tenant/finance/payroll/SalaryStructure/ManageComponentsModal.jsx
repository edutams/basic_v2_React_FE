import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogActions,
  Box,
  Typography,
  IconButton,
  Button,
  TextField,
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
  useTheme,
} from '@mui/material';
import { IconX, IconPlus, IconEdit, IconTrash, IconCheck, IconCoinOff } from '@tabler/icons';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';

const CATEGORY_COLORS = {
  earning: { bg: '#15803D', color: '#fff' },
  deduction: { bg: '#B91C1C', color: '#fff' },
};

const CategoryChip = ({ category }) => {
  const meta = CATEGORY_COLORS[category] ?? CATEGORY_COLORS.earning;
  return (
    <Chip
      label={category === 'earning' ? 'Earning' : 'Deduction'}
      size="small"
      sx={{ bgcolor: meta.bg, color: meta.color, fontWeight: 800, borderRadius: '8px', fontSize: 11 }}
    />
  );
};

// A full management hub, not just an "add" form — lists every existing
// component with inline edit/delete, plus a form to add a new one. A
// component in use by a live grade can't be deleted (the backend 422s);
// that message is surfaced as a toast rather than failing silently.
const ManageComponentsModal = ({ open, onClose, components, onCreate, onUpdate, onDelete }) => {
  const theme = useTheme();
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('earning');
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('earning');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const resetAddForm = () => {
    setNewName('');
    setNewCategory('earning');
  };

  const handleAdd = async () => {
    if (!newName.trim()) return;
    setAdding(true);
    try {
      await onCreate({ name: newName.trim(), category: newCategory });
      resetAddForm();
    } finally {
      setAdding(false);
    }
  };

  const startEdit = (component) => {
    setEditingId(component.id);
    setEditName(component.name);
    setEditCategory(component.category);
  };

  const cancelEdit = () => setEditingId(null);

  const saveEdit = async (component) => {
    await onUpdate(component.id, { name: editName.trim(), category: editCategory, displayOrder: component.displayOrder });
    setEditingId(null);
  };

  return (
    <>
      <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: '16px' } }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', px: 3, pt: 3, pb: 2 }}>
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: '12px',
                bgcolor: theme.palette.primary.main,
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <IconCoinOff size={22} />
            </Box>
            <Box>
              <Typography sx={{ fontSize: 20, fontWeight: 700 }}>Salary Components</Typography>
              <Typography sx={{ fontSize: 13.5, color: 'text.secondary', mt: 0.25 }}>
                Define every earning and deduction that can be used to build a salary grade.
              </Typography>
            </Box>
          </Box>
          <IconButton onClick={onClose} size="small">
            <IconX size={20} />
          </IconButton>
        </Box>

        <DialogContent sx={{ pt: 1 }}>
          <Box sx={{ display: 'flex', gap: 1, mb: 2, alignItems: 'flex-start' }}>
            <TextField
              size="small"
              placeholder="New component name (e.g. Hazard Allowance)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              sx={{ flex: 1 }}
            />
            <FormControl size="small" sx={{ width: 150 }}>
              <Select value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                <MenuItem value="earning">Earning</MenuItem>
                <MenuItem value="deduction">Deduction</MenuItem>
              </Select>
            </FormControl>
            <Button
              variant="contained"
              disabled={adding || !newName.trim()}
              onClick={handleAdd}
              startIcon={<IconPlus size={16} />}
              sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700, whiteSpace: 'nowrap' }}
            >
              Add
            </Button>
          </Box>

          <TableContainer sx={{ maxHeight: 360 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Category</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {components.map((component) => (
                  <TableRow key={component.id} hover>
                    {editingId === component.id ? (
                      <>
                        <TableCell>
                          <TextField
                            size="small"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            fullWidth
                          />
                        </TableCell>
                        <TableCell>
                          <FormControl size="small" fullWidth>
                            <Select value={editCategory} onChange={(e) => setEditCategory(e.target.value)}>
                              <MenuItem value="earning">Earning</MenuItem>
                              <MenuItem value="deduction">Deduction</MenuItem>
                            </Select>
                          </FormControl>
                        </TableCell>
                        <TableCell align="center">
                          <IconButton size="small" color="primary" onClick={() => saveEdit(component)}>
                            <IconCheck size={16} />
                          </IconButton>
                          <IconButton size="small" onClick={cancelEdit}>
                            <IconX size={16} />
                          </IconButton>
                        </TableCell>
                      </>
                    ) : (
                      <>
                        <TableCell sx={{ fontWeight: 600 }}>{component.name}</TableCell>
                        <TableCell>
                          <CategoryChip category={component.category} />
                        </TableCell>
                        <TableCell align="center">
                          <IconButton size="small" onClick={() => startEdit(component)}>
                            <IconEdit size={16} />
                          </IconButton>
                          <IconButton size="small" color="error" onClick={() => setDeleteTarget(component)}>
                            <IconTrash size={16} />
                          </IconButton>
                        </TableCell>
                      </>
                    )}
                  </TableRow>
                ))}
                {components.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={3} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                      No components defined yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button variant="contained" onClick={onClose} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}>
            Done
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => onDelete(deleteTarget)}
        title="Delete Component"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.name}"? This cannot be undone.`
            : 'Delete this component? This cannot be undone.'
        }
        severity="error"
        confirmText="Delete"
      />
    </>
  );
};

export default ManageComponentsModal;
