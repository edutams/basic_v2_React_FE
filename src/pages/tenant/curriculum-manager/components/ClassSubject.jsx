import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  FormControl,
  InputLabel,
  RadioGroup,
  FormControlLabel,
  Radio,
  CircularProgress,
  Snackbar,
  Alert,
  Grid,
  FormHelperText,
  Skeleton,
} from '@mui/material';
import { CURRICULUM_TOUR_KEYS } from '../constants/tourKeys';
import {
  IconEdit,
  IconTrash,
  IconListCheck,
  IconSchool,
  IconStack2,
  IconChecklist,
  IconDotsVertical,
  IconPlayerPlay,
  IconPlayerPause,
} from '@tabler/icons-react';
import ParentCard from '@/components/shared/ParentCard';
import StatCard from '@/components/shared/StatCard';
import {
  fetchProgrammes,
  fetchClassesByProgramme,
  fetchClassSubjects,
  addOrUpdateClassSubject,
  updateClassSubjectFields,
  toggleClassSubjectStatus,
  fetchAvailableSubjectsForClass as fetchAvailableSubjectsForClassApi,
  fetchCurriculumSetupStats,
} from '@/api/tenant/curriculum/tenantCurriculumApi';
import DeleteClassSubjectModal from './DeleteClassSubjectModal';

const ClassSubject = () => {
  // ── Completeness stats (this tab's own header cards) ─────────────────
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const response = await fetchCurriculumSetupStats();
      if (response.status) {
        setStats(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch curriculum setup stats:', error);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Internal state
  const [programmesList, setProgrammesList] = useState([]);
  const [loadingProgrammes, setLoadingProgrammes] = useState(false);
  const [program, setProgram] = useState('');
  const [classesForProgram, setClassesForProgram] = useState([]);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);
  const [classSubjects, setClassSubjects] = useState([]);
  const [loadingClassSubjects, setLoadingClassSubjects] = useState(false);

  // State for available subjects
  const [availableSubjectsForClass, setAvailableSubjectsForClass] = useState([]);
  const [loadingAvailableSubjects, setLoadingAvailableSubjects] = useState(false);

  // Modal states for Class Subjects
  const [openAddSubjectToClassModal, setOpenAddSubjectToClassModal] = useState(false);
  const [openDeleteClassSubjectModal, setOpenDeleteClassSubjectModal] = useState(false);
  const [selectedClassSubject, setSelectedClassSubject] = useState(null);
  const [classSubjectMenuAnchorEl, setClassSubjectMenuAnchorEl] = useState(null);
  const [togglingClassSubjectId, setTogglingClassSubjectId] = useState(null);
  const [toggleConfirmSubject, setToggleConfirmSubject] = useState(null);
  const [classSubjectFormData, setClassSubjectFormData] = useState({
    subject_id: '',
    pass_mark: '',
    unit: '',
    status: 'compulsory',
  });

  // Modal states for Subject Groups
  const [openCreateSubjectGroupModal, setOpenCreateSubjectGroupModal] = useState(false);
  const [openEditSubjectGroupModal, setOpenEditSubjectGroupModal] = useState(false);
  const [openDeleteSubjectGroupModal, setOpenDeleteSubjectGroupModal] = useState(false);
  const [selectedSubjectGroup, setSelectedSubjectGroup] = useState(null);
  const [subjectGroupAnchorEl, setSubjectGroupAnchorEl] = useState(null);
  const [openSubjectGroupMenu, setOpenSubjectGroupMenu] = useState(false);
  const [subjectGroupFormData, setSubjectGroupFormData] = useState({
    group_name: '',
    unit: '',
    pass_mark: '',
    status: 'active',
  });

  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [fieldErrors, setFieldErrors] = useState({});

  // Loading states for buttons
  const [loadingAddSubject, setLoadingAddSubject] = useState(false);

  // Methods
  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const fetchProgrammesData = async () => {
    setLoadingProgrammes(true);
    try {
      const response = await fetchProgrammes();
      if (response.status) {
        setProgrammesList(response.data);
      }
    } catch (error) {
      showSnackbar('Failed to fetch programmes', 'error');
    } finally {
      setLoadingProgrammes(false);
    }
  };

  const fetchClassesData = async (programmeId) => {
    setLoadingClasses(true);
    try {
      const response = await fetchClassesByProgramme(programmeId);
      if (response.status) {
        setClassesForProgram(response.data);
      }
    } catch (error) {
      showSnackbar('Failed to fetch classes', 'error');
    } finally {
      setLoadingClasses(false);
    }
  };

  const fetchClassSubjectsData = async (classId, programmeId) => {
    setLoadingClassSubjects(true);
    try {
      const response = await fetchClassSubjects(classId, programmeId);
      if (response.status) {
        setClassSubjects(response.data);
      }
    } catch (error) {
      showSnackbar('Failed to fetch class subjects', 'error');
    } finally {
      setLoadingClassSubjects(false);
    }
  };

  // Subjects offered for "Add Subject to Class" — sourced from the class's
  // own assigned curriculum and already excludes subjects already attached
  // to it (backend: CurriculumController::getAvailableSubjectsForClass).
  // Previously this fetched by programme (or, with no programme selected,
  // ALL subjects school-wide) instead, which could offer subjects from the
  // wrong curriculum and re-offer ones already on the class.
  const fetchAvailableSubjectsForClass = async () => {
    if (!selectedClass) return;
    setLoadingAvailableSubjects(true);
    try {
      const response = await fetchAvailableSubjectsForClassApi(selectedClass, program);
      if (response.status) {
        setAvailableSubjectsForClass(response.data);
      }
    } catch (error) {
      showSnackbar('Failed to fetch available subjects', 'error');
    } finally {
      setLoadingAvailableSubjects(false);
    }
  };

  const handleOpenAddSubjectToClass = () => {
    setClassSubjectFormData({
      subject_id: '',
      pass_mark: '',
      unit: '',
      status: 'compulsory',
    });
    fetchAvailableSubjectsForClass();
    setOpenAddSubjectToClassModal(true);
  };

  const handleCloseAddSubjectToClassModal = () => {
    setOpenAddSubjectToClassModal(false);
  };

  const handleAddSubjectToClass = async () => {
    setFieldErrors({});
    setLoadingAddSubject(true);

    // Validate required fields before submission
    const validationErrors = {};
    if (!selectedClass) validationErrors.class_id = ['Please select a class'];
    if (!program) validationErrors.programme_id = ['Please select a programme'];
    if (!classSubjectFormData.subject_id) validationErrors.subject_id = ['Please select a subject'];
    if (!classSubjectFormData.pass_mark) validationErrors.pass_mark = ['Pass mark is required'];
    if (!classSubjectFormData.unit) validationErrors.unit = ['Unit is required'];
    if (!classSubjectFormData.status) validationErrors.status = ['Status is required'];

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setLoadingAddSubject(false);
      return;
    }

    try {
      // Prepare payload with all required fields
      const payload = {
        class_id: selectedClass,
        programme_id: program,
        subject_id: classSubjectFormData.subject_id,
        pass_mark: classSubjectFormData.pass_mark,
        unit: classSubjectFormData.unit,
        status: classSubjectFormData.status,
      };

      const response = await addOrUpdateClassSubject(payload);

      if (response.status) {
        showSnackbar('Subject added to class successfully', 'success');
        handleCloseAddSubjectToClassModal();
        fetchClassSubjectsData(selectedClass, program);
        fetchStats();
      } else {
        // Display the detailed error message from the backend
        const errorMessage = response.error || response.message || 'Failed to add subject to class';
        showSnackbar(errorMessage, 'error');
      }
    } catch (error) {
      if (error.response?.status === 422) {
        const errors = error.response.data?.errors;

        if (errors) {
          setFieldErrors(errors);
        }

        showSnackbar(error.response.data?.message || 'Validation failed', 'error');

        return;
      }

      // Handle other API error responses
      if (error.response?.data) {
        const errorData = error.response.data;
        const errorMessage =
          errorData.error || errorData.message || 'Failed to add subject to class';
        showSnackbar(errorMessage, 'error');
      } else {
        showSnackbar('Failed to add subject to class', 'error');
      }
    } finally {
      setLoadingAddSubject(false);
    }
  };

  const handleOpenClassSubjectMenu = (event, subject) => {
    setSelectedClassSubject(subject);
    setClassSubjectMenuAnchorEl(event.currentTarget);
  };

  const handleCloseClassSubjectMenu = () => {
    setClassSubjectMenuAnchorEl(null);
  };

  const handleOpenDeleteModal = (subject) => {
    setSelectedClassSubject(subject);
    setOpenDeleteClassSubjectModal(true);
  };

  const handleOpenToggleConfirm = (subject) => {
    setToggleConfirmSubject(subject);
    handleCloseClassSubjectMenu();
  };

  const handleCloseToggleConfirm = () => {
    setToggleConfirmSubject(null);
  };

  const handleToggleClassSubjectStatus = async (subject) => {
    setToggleConfirmSubject(null);
    setTogglingClassSubjectId(subject.class_subject_id);
    try {
      const response = await toggleClassSubjectStatus(subject.class_subject_id);
      if (response.status) {
        showSnackbar(
          `${subject.subject_name} ${response.data.is_active ? 'activated' : 'deactivated'} for this class`,
          'success',
        );
        setClassSubjects((prev) =>
          prev.map((s) =>
            s.class_subject_id === subject.class_subject_id
              ? { ...s, is_active: response.data.is_active }
              : s,
          ),
        );
        fetchStats();
      } else {
        showSnackbar(response.error || response.message || 'Failed to toggle subject status', 'error');
      }
    } catch (error) {
      showSnackbar(
        error.response?.data?.error || error.response?.data?.message || 'Failed to toggle subject status',
        'error',
      );
    } finally {
      setTogglingClassSubjectId(null);
    }
  };

  const handleOpenSubjectGroupMenu = (event, group) => {
    setSelectedSubjectGroup(group);
    setSubjectGroupAnchorEl(event.currentTarget);
    setOpenSubjectGroupMenu(true);
  };

  const handleCloseSubjectGroupMenu = () => {
    setSubjectGroupAnchorEl(null);
    setOpenSubjectGroupMenu(false);
  };

  // Inline pass mark / unit editing directly in the table — updates local
  // state as the admin types, persists on blur via the same upsert the Add/
  // Edit modals use.
  const handleInlineClassSubjectChange = (classSubjectId, field, value) => {
    setClassSubjects((prev) =>
      prev.map((s) => (s.class_subject_id === classSubjectId ? { ...s, [field]: value } : s)),
    );
  };

  const handleInlineClassSubjectSave = async (subject) => {
    try {
      const response = await updateClassSubjectFields(subject.class_subject_id, {
        pass_mark: subject.pass_mark,
        unit: subject.unit,
        status: subject.status,
      });
      if (response.status) {
        fetchStats();
      } else {
        showSnackbar(response.message || 'Failed to update class subject', 'error');
        fetchClassSubjectsData(selectedClass, program);
      }
    } catch (error) {
      showSnackbar(error.response?.data?.message || 'Failed to update class subject', 'error');
      fetchClassSubjectsData(selectedClass, program);
    }
  };

  // Placeholder methods for modals that aren't fully implemented
  const handleCloseDeleteClassSubjectModal = () => {
    setOpenDeleteClassSubjectModal(false);
    setSelectedClassSubject(null);
  };

  const handleCloseCreateSubjectGroupModal = () => {
    setOpenCreateSubjectGroupModal(false);
  };

  const handleCloseEditSubjectGroupModal = () => {
    setOpenEditSubjectGroupModal(false);
    setSelectedSubjectGroup(null);
  };

  const handleCloseDeleteSubjectGroupModal = () => {
    setOpenDeleteSubjectGroupModal(false);
    setSelectedSubjectGroup(null);
  };

  // Effects
  useEffect(() => {
    fetchProgrammesData();
  }, []);

  useEffect(() => {
    if (program) {
      fetchAvailableSubjectsForClass();
    }
  }, [program]);

  useEffect(() => {
    if (program) {
      // The same physical class (class_id) can be shared by several
      // programmes via the programme_class pivot — e.g. "SSS2" under both
      // Science and Humanity — so a class selected before the switch can
      // still be a valid entry in the new programme's list with the exact
      // same numeric id. Clearing it forces a real re-pick instead of
      // silently keeping stale Class Subjects data on screen under a
      // class_id that now means a different (class, programme) pair.
      setSelectedClass(null);
      setClassSubjects([]);
      fetchClassesData(program);
    }
  }, [program]);

  useEffect(() => {
    if (selectedClass && program) {
      fetchClassSubjectsData(selectedClass, program);
    }
  }, [selectedClass, program]);
  return (
    <>
      <Grid container spacing={2} sx={{ mb: 2 }} alignItems="stretch">
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            icon={IconStack2}
            count={stats?.total_classes ?? 0}
            label="Total Classes"
            subtitle="Across all programmes"
            colorIndex={1}
            loading={statsLoading}
            reserveProgressRow={false}
            sx={{ height: '100%' }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            icon={IconSchool}
            count={`${stats?.classes_with_subjects ?? 0}/${stats?.total_classes ?? 0}`}
            label="Classes With Subjects"
            subtitle={
              stats && stats.total_classes - stats.classes_with_subjects > 0
                ? `${stats.total_classes - stats.classes_with_subjects} still need subjects`
                : 'All classes covered'
            }
            colorIndex={2}
            loading={statsLoading}
            reserveProgressRow={false}
            sx={{ height: '100%' }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            icon={IconChecklist}
            count={stats?.class_subjects_compulsory ?? 0}
            label="Compulsory Mappings"
            subtitle="Class–subject assignments"
            colorIndex={0}
            loading={statsLoading}
            reserveProgressRow={false}
            sx={{ height: '100%' }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            icon={IconListCheck}
            count={(stats?.class_subjects_optional ?? 0) + (stats?.class_subjects_trade ?? 0)}
            label="Elective Mappings"
            subtitle="Optional + Trade"
            colorIndex={3}
            loading={statsLoading}
            reserveProgressRow={false}
            sx={{ height: '100%' }}
          />
        </Grid>
      </Grid>

      <Box
        sx={{
          display: 'flex',
          gap: 3,
          flexDirection: { xs: 'column', md: 'row' },
          width: '100%',
        }}
      >
        {/* LEFT: Program and Classes */}
      <Box sx={{ flex: { md: 4 }, width: '100%' }}>
        <ParentCard
          sx={{
            '& .MuiCardHeader-root': { pb: 0.5, pt: 2 },
            '& .MuiCardContent-root': { pt: 1, px: 1.5, pb: '12px !important' },
          }}
          title={
            <Select
              data-tour={CURRICULUM_TOUR_KEYS.PROGRAMME_SELECT}
              size="small"
              value={program}
              onChange={(e) => setProgram(e.target.value)}
              displayEmpty
              fullWidth
              disabled={loadingProgrammes}
            >
              <MenuItem value="" disabled>
                {loadingProgrammes ? 'Loading programmes...' : 'Select Program'}
              </MenuItem>
              {programmesList.map((prog) => (
                <MenuItem key={prog.id} value={prog.id}>
                  {prog.programme_name}
                </MenuItem>
              ))}
            </Select>
          }
        >
          <Box mt={1}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Classes
            </Typography>
            {loadingClasses ? (
              <Box display="flex" justifyContent="center" py={3}>
                <CircularProgress size={24} />
              </Box>
            ) : (
              <RadioGroup
                data-tour={CURRICULUM_TOUR_KEYS.CLASS_LIST}
                value={selectedClass}
                onChange={(e) => setSelectedClass(Number(e.target.value))}
              >
                {classesForProgram.length > 0 ? (
                  classesForProgram.map((cls) => (
                    <Box
                      key={cls.id}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        px: 1,
                        py: 0.25,
                        borderRadius: 2,
                        bgcolor: selectedClass === cls.id ? '#eef2ff' : 'transparent',
                      }}
                    >
                      <FormControlLabel
                        value={cls.id}
                        control={<Radio size="small" sx={{ p: 0.5 }} />}
                        label={cls.class_code || cls.class_name}
                        sx={{ width: '100%' }}
                      />
                    </Box>
                  ))
                ) : program ? (
                  <Alert severity="info" sx={{ justifyContent: 'center', my: 1 }}>
                    No classes found for this programme
                  </Alert>
                ) : (
                  <Alert severity="info" sx={{ justifyContent: 'center', my: 1 }}>
                    Select a programme to view classes
                  </Alert>
                )}
              </RadioGroup>
            )}
          </Box>
        </ParentCard>
      </Box>

      {/* RIGHT: Subjects */}
      <Box sx={{ flex: { md: 8 }, width: '100%' }}>
        <ParentCard
          sx={{
            '& .MuiCardHeader-root': { pb: 0.5, pt: 2 },
            '& .MuiCardContent-root': { pt: 1, px: 1.5, pb: '12px !important' },
          }}
          title={
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                Class Subjects
              </Typography>
              <Button data-tour={CURRICULUM_TOUR_KEYS.ADD_CLASS_SUBJECT_BTN} variant="contained" size="small" disabled={!selectedClass} onClick={handleOpenAddSubjectToClass}>
                Add Subject to Class
              </Button>
            </Box>
          }
        >
          <Paper>
            <TableContainer sx={{ maxWidth: '100%', overflowX: 'auto' }}>
              <Table sx={{ minWidth: 700 }} stickyHeader size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 'bold', width: '5%' }}>S/N</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', width: '35%' }}>Subject</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', width: '15%' }}>Passmark</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', width: '15%' }}>Unit</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', width: '20%' }}>Status</TableCell>
                    <TableCell data-tour={CURRICULUM_TOUR_KEYS.CLASS_SUBJECT_ACTION_HEADER} sx={{ fontWeight: 'bold', width: '10%' }} align="center">
                      Action
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loadingClassSubjects ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell><Skeleton variant="text" width={20} /></TableCell>
                        <TableCell><Skeleton variant="text" width={150} height={20} /></TableCell>
                        <TableCell><Skeleton variant="text" width={40} height={20} /></TableCell>
                        <TableCell><Skeleton variant="text" width={40} height={20} /></TableCell>
                        <TableCell><Skeleton variant="rounded" width={80} height={22} sx={{ borderRadius: '12px' }} /></TableCell>
                        <TableCell align="center"><Skeleton variant="circular" width={28} height={28} sx={{ mx: 'auto' }} /></TableCell>
                      </TableRow>
                    ))
                  ) : classSubjects.length > 0 ? (
                    classSubjects.map((subject, i) => (
                      <TableRow
                        key={subject.class_subject_id}
                        hover
                        sx={!subject.is_active ? { opacity: 0.55 } : undefined}
                      >
                        <TableCell>{i + 1}</TableCell>
                        <TableCell>{subject.subject_name}</TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            variant="standard"
                            type="number"
                            value={subject.pass_mark}
                            disabled={!subject.is_active}
                            onChange={(e) =>
                              handleInlineClassSubjectChange(
                                subject.class_subject_id,
                                'pass_mark',
                                e.target.value,
                              )
                            }
                            onBlur={() => handleInlineClassSubjectSave(subject)}
                            inputProps={{ min: 0, max: 100, style: { width: 48 } }}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            variant="standard"
                            type="number"
                            value={subject.unit}
                            disabled={!subject.is_active}
                            onChange={(e) =>
                              handleInlineClassSubjectChange(
                                subject.class_subject_id,
                                'unit',
                                e.target.value,
                              )
                            }
                            onBlur={() => handleInlineClassSubjectSave(subject)}
                            inputProps={{ min: 1, style: { width: 48 } }}
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={subject.status}
                            size="small"
                            sx={{
                              fontWeight: 600,
                              textTransform: 'capitalize',
                              bgcolor: (theme) => {
                                const mode = theme.palette.mode;
                                if (subject.status === 'compulsory') return mode === 'dark' ? 'rgba(0, 194, 146, 0.2)' : '#dcfce7';
                                if (subject.status === 'optional') return mode === 'dark' ? 'rgba(33, 150, 243, 0.2)' : '#dbeafe';
                                if (subject.status === 'trade') return mode === 'dark' ? 'rgba(156, 39, 176, 0.2)' : '#f3e8ff';
                                return mode === 'dark' ? 'rgba(255,255,255,0.08)' : '#f5f5f5';
                              },
                              color: (theme) => {
                                const mode = theme.palette.mode;
                                if (subject.status === 'compulsory') return mode === 'dark' ? '#00c292' : '#166534';
                                if (subject.status === 'optional') return mode === 'dark' ? '#64b5f6' : '#1e40af';
                                if (subject.status === 'trade') return mode === 'dark' ? '#ce93d8' : '#6b21a8';
                                return mode === 'dark' ? '#aaa' : '#666';
                              },
                            }}
                          />
                          {!subject.is_active && (
                            <Chip
                              label="Inactive"
                              size="small"
                              variant="outlined"
                              color="default"
                              sx={{ ml: 0.5, fontWeight: 600 }}
                            />
                          )}
                        </TableCell>
                        <TableCell align="center">
                          <IconButton
                            size="small"
                            disabled={togglingClassSubjectId === subject.class_subject_id}
                            onClick={(e) => handleOpenClassSubjectMenu(e, subject)}
                          >
                            <IconDotsVertical size={18} />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        <Alert severity="info" sx={{ justifyContent: 'center', my: 1 }}>
                          {selectedClass
                            ? 'No subjects assigned to this class'
                            : 'Select a class to view subjects'}
                        </Alert>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </ParentCard>
      </Box>

      {/* Class Subject Action Menu */}
      <Menu
        id="class-subject-menu"
        anchorEl={classSubjectMenuAnchorEl}
        open={Boolean(classSubjectMenuAnchorEl)}
        onClose={handleCloseClassSubjectMenu}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem onClick={() => handleOpenToggleConfirm(selectedClassSubject)}>
          {!selectedClassSubject?.is_active ? (
            <IconPlayerPlay size={18} style={{ marginRight: 8 }} />
          ) : (
            <IconPlayerPause size={18} style={{ marginRight: 8 }} />
          )}
          {!selectedClassSubject?.is_active ? 'Activate' : 'Deactivate'}
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleOpenDeleteModal(selectedClassSubject);
            handleCloseClassSubjectMenu();
          }}
          sx={{ color: 'error.main' }}
        >
          <IconTrash size={18} style={{ marginRight: 8 }} />
          Delete
        </MenuItem>
      </Menu>

      {/* Subject Group Action Menu — group edit/delete isn't implemented yet
          (no dialogs wired up), so these just close the menu rather than
          reaching into class-subject state, which would delete/edit the
          wrong record. */}
      <Menu
        id="subject-group-menu"
        anchorEl={subjectGroupAnchorEl}
        open={openSubjectGroupMenu}
        onClose={handleCloseSubjectGroupMenu}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem onClick={handleCloseSubjectGroupMenu}>
          <IconEdit size={18} style={{ marginRight: 8 }} />
          Edit
        </MenuItem>
        <MenuItem onClick={handleCloseSubjectGroupMenu} sx={{ color: 'error.main' }}>
          <IconTrash size={18} style={{ marginRight: 8 }} />
          Delete
        </MenuItem>
      </Menu>

      {/* Add Subject to Class Modal */}
      <Dialog
        open={openAddSubjectToClassModal}
        onClose={handleCloseAddSubjectToClassModal}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Add Subject to Class</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <Grid container spacing={2}>
              {/* Subject */}
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth size="small" error={!!fieldErrors.subject_id}>
                  <InputLabel>Subject</InputLabel>
                  <Select
                    value={classSubjectFormData.subject_id}
                    onChange={(e) =>
                      setClassSubjectFormData({
                        ...classSubjectFormData,
                        subject_id: e.target.value,
                      })
                    }
                    label="Subject"
                    disabled={loadingAvailableSubjects}
                  >
                    <MenuItem value="" disabled>
                      {loadingAvailableSubjects ? 'Loading subjects...' : 'Select Subject'}
                    </MenuItem>
                    {availableSubjectsForClass.map((s) => (
                      <MenuItem key={s.id} value={s.id}>
                        {s.subject_name}
                        {s.subject_code ? ` (${s.subject_code})` : ''}
                      </MenuItem>
                    ))}
                  </Select>
                  {fieldErrors.subject_id && (
                    <FormHelperText>{fieldErrors.subject_id?.[0]}</FormHelperText>
                  )}
                </FormControl>
              </Grid>

              {/* Pass Mark */}
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Pass Mark"
                  type="number"
                  value={classSubjectFormData.pass_mark}
                  onChange={(e) =>
                    setClassSubjectFormData({
                      ...classSubjectFormData,
                      pass_mark: e.target.value,
                    })
                  }
                  required
                  error={!!fieldErrors.pass_mark}
                  helperText={fieldErrors.pass_mark?.[0]}
                  size="small"
                  inputProps={{ min: 0, max: 100 }}
                />
              </Grid>

              {/* Unit */}
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  fullWidth
                  label="Unit"
                  type="number"
                  value={classSubjectFormData.unit}
                  onChange={(e) =>
                    setClassSubjectFormData({
                      ...classSubjectFormData,
                      unit: e.target.value,
                    })
                  }
                  required
                  error={!!fieldErrors.unit}
                  helperText={fieldErrors.unit?.[0]}
                  size="small"
                  inputProps={{ min: 1 }}
                />
              </Grid>

              {/* Status */}
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth size="small" error={!!fieldErrors.status}>
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={classSubjectFormData.status}
                    onChange={(e) =>
                      setClassSubjectFormData({
                        ...classSubjectFormData,
                        status: e.target.value,
                      })
                    }
                    label="Status"
                  >                    <MenuItem value="compulsory">Compulsory</MenuItem>
                    <MenuItem value="optional">Optional</MenuItem>
                    <MenuItem value="trade">Trade</MenuItem>
                  </Select>
                  {fieldErrors.status && <FormHelperText>{fieldErrors.status?.[0]}</FormHelperText>}
                </FormControl>
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button variant="contained" size="small" onClick={handleCloseAddSubjectToClassModal} disabled={loadingAddSubject}>
            Cancel
          </Button>
          <Button size="small" onClick={handleAddSubjectToClass} disabled={loadingAddSubject || loadingAvailableSubjects} startIcon={loadingAddSubject ? <CircularProgress /> : null}
          >
            {loadingAddSubject
              ? 'Adding...'
              : loadingAvailableSubjects
                ? 'Loading...'
                : 'Add Subject'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete / Deactivate Class Subject Modal — layered confirmation flow */}
      <DeleteClassSubjectModal
        open={openDeleteClassSubjectModal}
        classSubject={selectedClassSubject}
        onClose={handleCloseDeleteClassSubjectModal}
        onDeleted={() => {
          showSnackbar('Subject removed from class successfully', 'success');
          handleCloseDeleteClassSubjectModal();
          fetchClassSubjectsData(selectedClass, program);
          fetchStats();
        }}
        onDeactivated={() => {
          showSnackbar(`${selectedClassSubject?.subject_name} deactivated for this class`, 'success');
          handleCloseDeleteClassSubjectModal();
          fetchClassSubjectsData(selectedClass, program);
          fetchStats();
        }}
      />

      {/* Activate/Deactivate confirmation — triggered from the row's 3-dot menu */}
      <Dialog open={Boolean(toggleConfirmSubject)} onClose={handleCloseToggleConfirm} maxWidth="sm" fullWidth>
        <DialogTitle>
          {!toggleConfirmSubject?.is_active ? 'Activate Subject' : 'Deactivate Subject'}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1">
            {!toggleConfirmSubject?.is_active ? (
              <>
                Activate <strong>{toggleConfirmSubject?.subject_name}</strong> for this class? It
                will become visible again in registrations, results, and broadsheets.
              </>
            ) : (
              <>
                Deactivate <strong>{toggleConfirmSubject?.subject_name}</strong> for this class? It
                will disappear from registrations, results, and broadsheets until it&apos;s
                reactivated. Nothing already recorded against it is affected.
              </>
            )}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, pt: 1 }}>
          <Button onClick={handleCloseToggleConfirm} disabled={!!togglingClassSubjectId}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color={!toggleConfirmSubject?.is_active ? 'primary' : 'warning'}
            onClick={() => handleToggleClassSubjectStatus(toggleConfirmSubject)}
            disabled={!!togglingClassSubjectId}
            startIcon={togglingClassSubjectId ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {!toggleConfirmSubject?.is_active ? 'Yes, activate' : 'Yes, deactivate'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        sx={{ zIndex: (theme) => theme.zIndex.modal + 9999 }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
      </Box>
    </>
  );
};

export default ClassSubject;
