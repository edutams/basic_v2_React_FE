import React, { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Button,
  Typography,
  Box,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
  Chip,
  TablePagination,
  Stack,
  Menu,
  useTheme,
} from '@mui/material';
import {
  Edit as EditIcon,
  Delete as DeleteIcon,
  Add as AddIcon,
  MoreVert as MoreVertIcon,
} from '@mui/icons-material';
import {
  getSchoolDivisions,
  storeSchoolDivision,
  updateSchoolDivision,
  deleteSchoolDivision,
} from '@/api/landlord/school/schoolApi';
import useNotification from '@/hooks/useNotification';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';

const DivisionList = () => {
  const theme = useTheme();
  const [divisions, setDivisions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  const [editingDivision, setEditingDivision] = useState(null);
  const [formData, setFormData] = useState({
    division_name: '',
    division_title: '',
    division_code: '',
    order: 0,
    status: 'active',
  });
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [divisionToDelete, setDivisionToDelete] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [anchorEl, setAnchorEl] = useState(null);
  const [activeRow, setActiveRow] = useState(null);
  const notify = useNotification();

  const fetchDivisions = async () => {
    setLoading(true);
    try {
      const data = await getSchoolDivisions();
      setDivisions(data || []);
    } catch (err) {
      notify.error('Failed to fetch divisions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDivisions();
  }, []);

  const handleOpenModal = (division = null) => {
    if (division) {
      setEditingDivision(division);
      setFormData({
        division_name: division.division_name,
        division_title: division.division_title || '',
        division_code: division.division_code || '',
        order: division.order ?? 0,
        status: division.status,
      });
    } else {
      setEditingDivision(null);
      setFormData({ division_name: '', division_title: '', division_code: '', order: 0, status: 'active' });
    }
    setOpenModal(true);
  };

  const handleCloseModal = () => setOpenModal(false);

  const handleSubmit = async () => {
    try {
      if (editingDivision) {
        await updateSchoolDivision(editingDivision.id, formData);
        notify.success('Division updated successfully');
      } else {
        await storeSchoolDivision(formData);
        notify.success('Division created successfully');
      }
      fetchDivisions();
      handleCloseModal();
    } catch (err) {
      notify.error(err.message || 'Action failed');
    }
  };

  const handleDelete = async () => {
    try {
      await deleteSchoolDivision(divisionToDelete.id);
      notify.success('Division deleted successfully');
      fetchDivisions();
      setOpenDeleteDialog(false);
      handleMenuClose();
    } catch (err) {
      notify.error(err.message || 'Delete failed');
    }
  };

  const handleMenuClick = (event, rowId) => {
    setAnchorEl(event.currentTarget);
    setActiveRow(rowId);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setActiveRow(null);
  };

  const filteredDivisions = divisions.filter((div) =>
    div.division_name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        mb={2}
        spacing={2}
      >
        <TextField
          size="small"
          placeholder="Search divisions..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          sx={{ maxWidth: { xs: '100%', sm: 300 } }}
        />
        <Button variant="contained" size="small" startIcon={<AddIcon />}
          onClick={() => handleOpenModal()}
          sx={{ minWidth: 'auto', whiteSpace: 'nowrap' }}
        >
          Add Division
        </Button>
      </Stack>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Title</TableCell>
              <TableCell>Code</TableCell>
              <TableCell>Order</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredDivisions
              .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
              .map((div) => (
                <TableRow key={div.id}>
                  <TableCell>{div.division_name}</TableCell>
                  <TableCell>{div.division_title}</TableCell>
                  <TableCell>{div.division_code}</TableCell>
                  <TableCell>{div.order}</TableCell>
                  <TableCell>
                    <Chip
                      label={div.status}
                      size="small"
                      sx={{
                        bgcolor:
                          div.status === 'active'
                            ? (theme) => theme.palette.success.light
                            : (theme) => theme.palette.error.light,
                        color:
                          div.status === 'active'
                            ? (theme) => theme.palette.success.main
                            : (theme) => theme.palette.error.main,
                        borderRadius: '8px',
                        fontWeight: 600,
                      }}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <IconButton onClick={(e) => handleMenuClick(e, div.id)}>
                      <MoreVertIcon />
                    </IconButton>
                    <Menu
                      anchorEl={anchorEl}
                      open={Boolean(anchorEl) && activeRow === div.id}
                      onClose={handleMenuClose}
                    >
                      <MenuItem
                        onClick={() => {
                          handleOpenModal(div);
                          handleMenuClose();
                        }}
                      >
                        <EditIcon fontSize="small" sx={{ mr: 1 }} />
                        Edit
                      </MenuItem>
                      <MenuItem
                        onClick={() => {
                          setDivisionToDelete(div);
                          setOpenDeleteDialog(true);
                          handleMenuClose();
                        }}
                        sx={{ color: 'error.main' }}
                      >
                        <DeleteIcon fontSize="small" sx={{ mr: 1, color: 'error.main' }} />
                        Delete
                      </MenuItem>
                    </Menu>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={filteredDivisions.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      </TableContainer>

      <Dialog open={openModal} onClose={handleCloseModal} fullWidth maxWidth="sm">
        <DialogTitle>{editingDivision ? 'Edit Division' : 'Add New Division'}</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              fullWidth
              label="Name"
              value={formData.division_name}
              onChange={(e) => setFormData({ ...formData, division_name: e.target.value })}
            />
            <TextField
              fullWidth
              label="Title"
              value={formData.division_title}
              onChange={(e) => setFormData({ ...formData, division_title: e.target.value })}
            />
            <TextField
              fullWidth
              label="Code"
              value={formData.division_code}
              onChange={(e) => setFormData({ ...formData, division_code: e.target.value })}
            />
            <TextField
              fullWidth
              type="number"
              label="Order"
              value={formData.order}
              onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) })}
            />
            <TextField
              select
              fullWidth
              label="Status"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="inactive">Inactive</MenuItem>
            </TextField>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button variant="contained" size="small" onClick={handleCloseModal}>Cancel</Button>
          <Button size="small" onClick={handleSubmit}>Save</Button>
        </DialogActions>
      </Dialog>

      <ConfirmationDialog
        open={openDeleteDialog}
        onClose={() => setOpenDeleteDialog(false)}
        onConfirm={handleDelete}
        title="Delete Division"
        message={`Are you sure you want to delete ${divisionToDelete?.division_name}? This cannot be undone if it's in use.`}
        confirmText="Delete"
        severity="error"
      />
    </Box>
  );
};

export default DivisionList;
