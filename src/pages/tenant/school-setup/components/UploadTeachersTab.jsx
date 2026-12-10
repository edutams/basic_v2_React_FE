import { useState, useMemo, useEffect, useRef } from 'react';
import {
  Box,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  IconButton,
  Button,
  Menu,
  MenuItem,
  Typography,
  CircularProgress,
  Skeleton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  Alert,
  useTheme,
} from '@mui/material';
import {
  Search as SearchIcon,
  MoreVert as MoreVertIcon,
  CloudUpload as UploadIcon,
  Download as DownloadIcon,
  Add as AddIcon,
} from '@mui/icons-material';
import { IconEdit, IconTrash, IconUsers, IconChalkboard, IconBriefcase, IconUserCheck } from '@tabler/icons-react';
import ArrowHint from '@/components/shared/ArrowHint';
import AddTeacherModal from './AddTeacherModal';
import UploadTeacherModal from '@/components/tenant/staff/UploadTeacherModal';
import StatCard from '@/components/shared/StatCard';
import {
  getAllStaff,
  createStaff,
  updateStaff,
  deleteStaff,
  downloadTeacherTemplate,
  uploadTeachers,
} from '@/api/tenant/set-up/tenant-setup';

// Hints fire in sequence: download → upload → add, 5s each
const HINTS = ['download', 'upload', 'add'];

const UploadTeachersTab = ({ onTeacherAdded, onReadyChange }) => {
  const theme = useTheme();

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage] = useState(10);
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [isLoading, setIsLoading] = useState(false);
  const [teachers, setTeachers] = useState([]);
  const [teachersLoading, setTeachersLoading] = useState(false);
  // Distinct from teachersLoading, which also fires on every search
  // keystroke — the stat cards shouldn't skeleton-flash while typing, only
  // while the very first fetch is in flight.
  const [initialLoading, setInitialLoading] = useState(true);
  // Distinct from the shared `isLoading` below (also used by delete and the
  // add/edit modal's save) so the Download button doesn't show
  // "Downloading..." while some unrelated action is actually in flight.
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [error, setError] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, teacher: null });
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [notification, setNotification] = useState({
    open: false,
    message: '',
    severity: 'success',
  });

  const [activeHint, setActiveHint] = useState(null);
  const hintTimerRef = useRef(null);

  useEffect(() => {
    if (teachers.length > 0) {
      clearTimeout(hintTimerRef.current);
      setActiveHint(null);
      return;
    }
    let step = 0;
    const next = () => {
      if (step >= HINTS.length) {
        setActiveHint(null);
        return;
      }
      setActiveHint(HINTS[step]);
      step += 1;
      hintTimerRef.current = setTimeout(next, 5000);
    };
    hintTimerRef.current = setTimeout(next, 800);
    return () => clearTimeout(hintTimerRef.current);
  }, [teachers.length]);

  // Notify parent when at least one teacher exists
  useEffect(() => {
    onReadyChange?.(teachers.length > 0);
  }, [teachers.length, onReadyChange]);

  const handleDownloadTemplate = async () => {
    try {
      setDownloadingTemplate(true);
      await downloadTeacherTemplate();
      setNotification({
        open: true,
        message: 'Template downloaded. Fill and upload to continue.',
        severity: 'success',
      });
    } catch (err) {
      setNotification({
        open: true,
        message: err.response?.data?.message || 'Failed to download template',
        severity: 'error',
      });
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const handleUploadTeachers = async (file) => {
    const result = await uploadTeachers(file);
    const logs = result.data?.logs || [];
    const failedCount = logs.filter((l) => l.status === 'failed').length;
    let message = result.message || 'Upload complete';
    if (failedCount > 0) message += ` (${failedCount} failed)`;
    fetchTeachers(page, rowsPerPage, searchTerm);
    onTeacherAdded?.();
    return message;
  };

  const fetchTeachers = async (search = '') => {
    setTeachersLoading(true);
    setError(null);
    try {
      const response = await getAllStaff({
        search,
        onboarding: true,
      });
      const transformedTeachers = (response.data || []).map((teacher) => {
        // The staff record's primary key IS `user_id` — there is no separate
        // top-level `id` field in the API response. Using teacher.id here
        // (undefined for every row) broke React's per-row identity: every
        // row's key and every row's menu-open check collapsed to the same
        // `undefined === undefined`, so clicking Edit on one row could act
        // on a different row's data.
        //
        // Relation keys come back snake_case (class_teachers, class_arm,
        // programme_class), matching the JSON column names, not the PHP
        // relation method names (classTeachers, classArm, programmeClass).
        const classAssignment = teacher.class_teachers?.[0] || null;
        const classArm = classAssignment?.class_arm || null;
        const armLabel = classArm?.class_arm_names
          ? typeof classArm.class_arm_names === 'string'
            ? classArm.class_arm_names
            : classArm.class_arm_names[0]
          : null;

        return {
          id: teacher.user_id,
          staff_id: teacher.user?.user_id || '',
          surname: teacher.user?.lname || '',
          first_name: teacher.user?.fname || '',
          middle_name: teacher.user?.mname || '',
          phone: teacher.user?.phone || '',
          gender: teacher.user?.sex || '',
          email: teacher.user?.email || '',
          arm: armLabel || teacher.staff_type || 'General',
          user_id: teacher.user_id,
          class_arm_id: classAssignment?.class_arm_id || '',
          class_id:
            classArm?.programme_class?.class_id || classArm?.programme_class?.class?.id || '',
          staff_type: teacher.staff_type || 'teaching',
        };
      });
      setTeachers(transformedTeachers);
      onTeacherAdded?.();
    } catch (err) {
      setError(err.message || 'Failed to fetch teachers');
    } finally {
      setTeachersLoading(false);
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    fetchTeachers(page, rowsPerPage, searchTerm);
  }, []);

  const handleMenuOpen = (event, teacher) => {
    setAnchorEl(event.currentTarget);
    setSelectedTeacher(teacher);
  };
  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedTeacher(null);
  };
  const handleAddNewTeacher = () => {
    setModalMode('create');
    setSelectedTeacher(null);
    setModalOpen(true);
  };

  const handleEditTeacher = (teacher) => {
    handleMenuClose();
    const initialValues = {
      id: teacher.id,
      staff_id: teacher.staff_id || '',
      surname: teacher.surname || '',
      first_name: teacher.first_name || '',
      phone_number: teacher.phone || '',
      gender: teacher.gender
        ? teacher.gender.charAt(0).toUpperCase() + teacher.gender.slice(1)
        : '',
      email: teacher.email || '',
      is_class_teacher: !!teacher.class_arm_id,
      class_id: teacher.class_id || '',
      class_arm_id: teacher.class_arm_id || '',
      staff_type:
        teacher.staff_type === 'non-teaching'
          ? 'Non-Teaching'
          : teacher.staff_type === 'teaching'
            ? 'Teaching'
            : teacher.staff_type,
      middle_name: teacher.middle_name || '',
    };
    setSelectedTeacher({ ...teacher, initialValues });
    setModalMode('edit');
    setModalOpen(true);
  };

  const handleDeleteClick = (teacher) => setConfirmDialog({ open: true, teacher });
  const handleConfirmClose = () => setConfirmDialog({ open: false, teacher: null });

  const handleDeleteTeacher = async () => {
    const teacher = confirmDialog.teacher;
    setConfirmDialog({ open: false, teacher: null });
    handleMenuClose();
    try {
      setIsLoading(true);
      await deleteStaff(teacher.id);
      setNotification({ open: true, message: 'Staff deleted successfully', severity: 'success' });
      fetchTeachers(page, rowsPerPage, searchTerm);
      onTeacherAdded?.();
    } catch (err) {
      setNotification({
        open: true,
        message: err.response?.data?.message || 'Failed to delete teacher',
        severity: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (event) => {
    const value = event.target.value;
    setSearchTerm(value);
    setPage(0);
    fetchTeachers(0, rowsPerPage, value);
  };

  // Stat-card row — at-a-glance intelligence for this stage, same reusable
  // StatCard used elsewhere (handles its own skeleton via `loading`).
  const stats = useMemo(() => {
    const teaching = teachers.filter((t) => t.staff_type === 'teaching').length;
    const nonTeaching = teachers.filter((t) => t.staff_type === 'non-teaching').length;
    const classTeachers = teachers.filter((t) => !!t.class_arm_id).length;
    return { total: teachers.length, teaching, nonTeaching, classTeachers };
  }, [teachers]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <Box
        sx={{
          px: 2,
          pt: 2,
          pb: 1,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
          flexShrink: 0,
          position: 'relative',
        }}
      >
        <TextField
          placeholder="Search teachers..."
          value={searchTerm}
          onChange={handleSearch}
          size="small"
          sx={{ width: 260 }}
          slotProps={{
            input: {
              startAdornment: (
                <SearchIcon style={{ marginRight: 8, color: theme.palette.text.disabled }} />
              ),
            },
          }}
        />

        <Box sx={{ display: 'flex', gap: 1.5, position: 'relative' }}>
          <Button
            variant="contained"
            size="small"
            startIcon={
              downloadingTemplate ? (
                <CircularProgress size={14} color="inherit" />
              ) : (
                <DownloadIcon />
              )
            }
            disabled={downloadingTemplate}
            onClick={handleDownloadTemplate}
          >
            {downloadingTemplate ? 'Downloading...' : 'Download Template'}
          </Button>
          <Button
            variant="contained"
            size="small"
            startIcon={<UploadIcon />}
            onClick={() => setUploadModalOpen(true)}
          >
            Upload
          </Button>
          <Button
            variant="contained"
            size="small"
            startIcon={<AddIcon />}
            onClick={handleAddNewTeacher}
          >
            Add New Teacher
          </Button>

          {/* Sequential hints — one at a time, 5s each, arrow points UP to the button */}
          <ArrowHint
            show={activeHint === 'download'}
            label="📥 Download the template first"
            direction="up-left"
            mode="persistent"
            delay="0s"
            position={{ position: 'absolute', top: '100%', left: 0, zIndex: 20, mt: 1 }}
          />
          <ArrowHint
            show={activeHint === 'upload'}
            label="📤 Upload your filled template"
            direction="up-right"
            mode="persistent"
            delay="0s"
            position={{ position: 'absolute', top: '100%', left: '33%', zIndex: 20, mt: 1 }}
          />
          <ArrowHint
            show={activeHint === 'add'}
            label="👆 Or add a teacher manually"
            direction="up-right"
            mode="persistent"
            delay="0s"
            position={{ position: 'absolute', top: '100%', right: 0, zIndex: 20, mt: 1 }}
          />
        </Box>
      </Box>

      <Grid container spacing={1.5} sx={{ px: 2, pb: 2, flexShrink: 0 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            count={stats.total}
            label="Total Staff"
            icon={IconUsers}
            colorIndex={0}
            loading={initialLoading}
            tooltip="Every staff member added so far."
            reserveProgressRow={false}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            count={stats.teaching}
            label="Teaching Staff"
            icon={IconChalkboard}
            colorIndex={1}
            loading={initialLoading}
            tooltip="Staff marked as teaching."
            reserveProgressRow={false}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            count={stats.nonTeaching}
            label="Non-Teaching Staff"
            icon={IconBriefcase}
            colorIndex={2}
            loading={initialLoading}
            tooltip="Staff marked as non-teaching."
            reserveProgressRow={false}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            count={stats.classTeachers}
            label="Class Teachers Assigned"
            icon={IconUserCheck}
            colorIndex={3}
            loading={initialLoading}
            tooltip="Teachers already assigned as a class arm's class teacher."
            reserveProgressRow={false}
          />
        </Grid>
      </Grid>

      <TableContainer sx={{ flex: 1, overflow: 'auto' }}>
        <Table stickyHeader sx={{ tableLayout: 'fixed', width: '100%' }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ bgcolor: 'background.paper', width: '5%' }}>S/N</TableCell>
              <TableCell sx={{ fontWeight: 600, width: '12%', bgcolor: 'background.paper' }}>
                Staff ID
              </TableCell>
              <TableCell sx={{ fontWeight: 600, width: '12%', bgcolor: 'background.paper' }}>Surname</TableCell>
              <TableCell sx={{ fontWeight: 600, width: '15%', bgcolor: 'background.paper' }}>
                First Name
              </TableCell>
              <TableCell sx={{ fontWeight: 600, width: '15%', bgcolor: 'background.paper' }}>Phone</TableCell>
              <TableCell sx={{ fontWeight: 600, width: '10%', bgcolor: 'background.paper' }}>Gender</TableCell>
              <TableCell sx={{ fontWeight: 600, width: '18%', bgcolor: 'background.paper' }}>Email</TableCell>
              <TableCell sx={{ fontWeight: 600, width: '10%', bgcolor: 'background.paper' }}>
                Staff Type/Class Arm
              </TableCell>
              <TableCell align="center" sx={{ width: '5%', bgcolor: 'background.paper' }}>
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {teachersLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 9 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton variant="text" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : teachers.length > 0 ? (
              teachers.map((teacher, index) => (
                <TableRow key={teacher.id} hover>
                  <TableCell>{page * rowsPerPage + index + 1}</TableCell>
                  <TableCell>{teacher.staff_id}</TableCell>
                  <TableCell>{teacher.surname}</TableCell>
                  <TableCell>{teacher.first_name}</TableCell>
                  <TableCell>{teacher.phone}</TableCell>
                  <TableCell>{teacher.gender}</TableCell>
                  <TableCell
                    title={teacher.email}
                    sx={{
                      color: 'primary.main',
                      whiteSpace: 'normal',
                      wordBreak: 'break-word',
                    }}
                  >
                    {teacher.email}
                  </TableCell>
                  <TableCell>{teacher.arm}</TableCell>
                  <TableCell align="center">
                    <IconButton onClick={(e) => handleMenuOpen(e, teacher)}>
                      <MoreVertIcon />
                    </IconButton>
                    <Menu
                      anchorEl={anchorEl}
                      open={Boolean(anchorEl) && selectedTeacher?.id === teacher.id}
                      onClose={handleMenuClose}
                    >
                      <MenuItem onClick={() => handleEditTeacher(teacher)}>
                        <IconEdit size={16} style={{ marginRight: 8 }} /> Edit
                      </MenuItem>
                      <MenuItem
                        onClick={() => handleDeleteClick(teacher)}
                        sx={{ color: 'error.main' }}
                      >
                        <IconTrash size={16} style={{ marginRight: 8 }} /> Delete
                      </MenuItem>
                    </Menu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={9} sx={{ py: 3, border: 0 }}>
                  <Alert
                    severity="info"
                    sx={{
                      borderRadius: '8px !important',
                      justifyContent: 'center',
                      '& .MuiAlert-message': { textAlign: 'center' },
                    }}
                  >
                    {error ||
                      'No teachers added yet. Use the buttons above to add or upload teachers.'}
                  </Alert>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <AddTeacherModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        mode={modalMode}
        initialValues={modalMode === 'edit' ? selectedTeacher?.initialValues : undefined}
        onSave={async (data) => {
          try {
            setIsLoading(true);
            if (modalMode === 'edit' && selectedTeacher) {
              await updateStaff(selectedTeacher.user_id, {
                first_name: data.first_name,
                last_name: data.surname,
                email: data.email,
                phone: data.phone_number,
                gender: data.gender,
                staff_type: data.staff_type || 'teaching',
                class_arm_id: data.is_class_teacher ? data.class_arm_id : null,
                userId: data.staff_id,
              });
              setNotification({
                open: true,
                message: 'Staff updated successfully',
                severity: 'success',
              });
            } else {
              await createStaff({
                first_name: data.first_name,
                last_name: data.surname,
                middle_name: data.middle_name || '',
                email: data.email,
                phone: data.phone_number,
                gender: data.gender,
                staff_type: data.staff_type || 'teaching',
                is_class_teacher: data.is_class_teacher || false,
                class_arm_id: data.class_arm_id || null,
                userId: data.staff_id,
              });
              setNotification({
                open: true,
                message: 'Staff created successfully',
                severity: 'success',
              });
            }
            fetchTeachers(page, rowsPerPage, searchTerm);
            setModalOpen(false);
          } catch (err) {
            setNotification({
              open: true,
              message: err.response?.data?.message || 'Failed to save teacher',
              severity: 'error',
            });
            throw err;
          } finally {
            setIsLoading(false);
          }
        }}
        className="General"
        isLoading={isLoading}
      />

      <UploadTeacherModal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onUpload={handleUploadTeachers}
      />

      <Dialog open={confirmDialog.open} onClose={handleConfirmClose} maxWidth="xs" fullWidth>
        <DialogTitle>Delete Teacher</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete "{confirmDialog.teacher?.surname}{' '}
            {confirmDialog.teacher?.first_name}"? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button variant="contained" size="small" onClick={handleConfirmClose}>
            Cancel
          </Button>
          <Button size="small" color="error" onClick={handleDeleteTeacher}>
            Yes, Delete
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={notification.open}
        autoHideDuration={4000}
        onClose={() => setNotification({ ...notification, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setNotification({ ...notification, open: false })}
          severity={notification.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default UploadTeachersTab;
