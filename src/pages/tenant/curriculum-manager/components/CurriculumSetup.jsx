import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Grid,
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
  Snackbar,
  Alert,
  CircularProgress,
  Checkbox,
  FormControlLabel,
  Skeleton,
  Divider,
  Link,
} from '@mui/material';
import { CURRICULUM_TOUR_KEYS } from '../constants/tourKeys';
import { MoreVert as MoreVertIcon } from '@mui/icons-material';
import {
  IconEdit,
  IconTrash,
  IconBooks,
  IconSchool,
  IconStack2,
  IconAlertCircle,
} from '@tabler/icons-react';
import ParentCard from '@/components/shared/ParentCard';
import StatCard from '@/components/shared/StatCard';
import {
  fetchCurriculums,
  createCurriculum,
  updateCurriculum,
  deleteCurriculum,
  fetchClassAssignments,
  saveClassAssignments,
  fetchSessions,
  fetchTerms,
  fetchAgentCurriculums,
  fetchCurriculumSubjects,
  importSelectedCurriculums,
  fetchCurriculumSetupStats,
} from '@/api/tenant/curriculum/tenantCurriculumApi';
import { fetchActiveTenantSessionTerm } from '@/api/tenant/session-term/sessionTermApi';

const SubjectBox = ({
  curriculum,
  subjects,
  selectedSubjectIds = [],
  onToggleSubject,
  onToggleAll,
  onViewSchemes,
}) => {
  const allSelected = subjects.length > 0 && selectedSubjectIds.length === subjects.length;
  const someSelected = selectedSubjectIds.length > 0 && !allSelected;

  return (
    <Paper sx={{ mb: 2, p: 2 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
        <Typography variant="subtitle2" fontWeight="bold">
          {curriculum.curriculum_name}
        </Typography>
        {subjects.length > 0 && (
          <FormControlLabel
            sx={{ mr: 0 }}
            control={
              <Checkbox
                size="small"
                checked={allSelected}
                indeterminate={someSelected}
                onChange={(e) => onToggleAll(curriculum.id, e.target.checked)}
              />
            }
            label={
              <Typography variant="caption" color="text.secondary">
                {selectedSubjectIds.length}/{subjects.length} selected
              </Typography>
            }
          />
        )}
      </Box>
      <Box sx={{ maxHeight: 200, overflowY: 'auto' }}>
        {subjects.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 3 }}>
            <Typography variant="body2" color="info.main">
              No subjects found for the selected curriculum
            </Typography>
          </Box>
        ) : (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 1,
              px: 1,
            }}
          >
            {subjects.map((subject) => (
              <Box
                key={subject.id}
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  p: 1,
                  bgcolor: 'background.default',
                  borderRadius: 1,
                }}
              >
                <FormControlLabel
                  sx={{ flex: 1, minWidth: 0, mr: 1 }}
                  control={
                    <Checkbox
                      size="small"
                      checked={selectedSubjectIds.includes(subject.id)}
                      onChange={(e) => onToggleSubject(curriculum.id, subject.id, e.target.checked)}
                    />
                  }
                  label={
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
                        {subject.subject_name}
                      </Typography>
                      {subject.agent_programme_name && (
                        <Typography variant="caption" color="text.secondary" noWrap display="block">
                          {subject.agent_programme_name}
                        </Typography>
                      )}
                    </Box>
                  }
                />

                <Box display="flex" alignItems="center" gap={1} flexShrink={0}>
                  <Chip
                    label={`${subject.schemes ? Object.keys(subject.schemes).length : 0} Schemes`}
                    size="small"
                    color="primary"
                  />
                  <Button
                    variant="contained"
                    size="small"
                    onClick={() => onViewSchemes(subject)}
                    disabled={!subject.schemes || Object.keys(subject.schemes).length === 0}
                  >
                    View
                  </Button>
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Paper>
  );
};

const CurriculumSetup = () => {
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
  const [curriculums, setCurriculums] = useState([]);
  const [loadingCurriculums, setLoadingCurriculums] = useState(false);
  const [openCreateModal, setOpenCreateModal] = useState(false);
  const [openEditModal, setOpenEditModal] = useState(false);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [openImportModal, setOpenImportModal] = useState(false);

  // Loading states for buttons
  const [loadingCreate, setLoadingCreate] = useState(false);
  const [loadingUpdate, setLoadingUpdate] = useState(false);
  const [loadingDelete, setLoadingDelete] = useState(false);

  // Assign to Classes state
  const [classData, setClassData] = useState([]);
  // Last-saved curriculum id per row — the diff baseline for the unsaved-
  // changes indicator, keyed by the same synthetic row id as classData.
  const [savedCurriculumIds, setSavedCurriculumIds] = useState({});
  const [loadingAssignments, setLoadingAssignments] = useState(false);
  const [loadingSave, setLoadingSave] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [terms, setTerms] = useState([]);
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedTerm, setSelectedTerm] = useState('');

  // Import Curriculum state
  const [agentCurriculums, setAgentCurriculums] = useState([]);
  const [selectedCurriculums, setSelectedCurriculums] = useState([]);
  const [curriculumSubjects, setCurriculumSubjects] = useState({});
  // Which subjects within each selected curriculum are actually staged for
  // import — { [curriculumId]: number[] }. Defaults to "all" the moment a
  // curriculum's subjects finish loading (the convenient default), while
  // still letting the user narrow it down before confirming.
  const [selectedSubjectIds, setSelectedSubjectIds] = useState({});
  const [loadingAgentCurriculums, setLoadingAgentCurriculums] = useState(false);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [openImportConfirmModal, setOpenImportConfirmModal] = useState(false);
  const [loadingImport, setLoadingImport] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const [selectedCurriculum, setSelectedCurriculum] = useState(null);
  const [viewSchemesSubject, setViewSchemesSubject] = useState(null);
  const [curriculumAnchorEl, setCurriculumAnchorEl] = useState(null);
  const [openCurriculumMenu, setOpenCurriculumMenu] = useState(false);
  const [formData, setFormData] = useState({
    curriculum_name: '',
    status: 'active',
  });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [fieldErrors, setFieldErrors] = useState({});

  // Loading states for sessions and terms
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [loadingTerms, setLoadingTerms] = useState(false);

  // Methods
  const showSnackbar = (message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const fetchCurriculumsData = async () => {
    setLoadingCurriculums(true);
    try {
      const response = await fetchCurriculums();
      if (response.status) {
        setCurriculums(response.data);
      }
    } catch (error) {
      showSnackbar('Failed to fetch curriculums', 'error');
    } finally {
      setLoadingCurriculums(false);
    }
  };

  const handleOpenCreateModal = () => {
    setFormData({ curriculum_name: '', status: 'active' });
    setOpenCreateModal(true);
  };

  const handleCloseCreateModal = () => {
    setOpenCreateModal(false);
  };

  const handleOpenEditModal = (event, curriculum) => {
    setSelectedCurriculum(curriculum);
    setFormData({
      curriculum_name: curriculum.curriculum_name || curriculum.name,
      status: curriculum.status,
    });
    setOpenEditModal(true);
    setCurriculumAnchorEl(event?.currentTarget);
    setOpenCurriculumMenu(false);
  };

  const handleCloseEditModal = () => {
    setOpenEditModal(false);
    setSelectedCurriculum(null);
  };

  // Sessions and Terms functions
  const loadSessionsAndTerms = async () => {
    setLoadingSessions(true);
    try {
      // getActiveSessionTerm() on the backend, not Session.is_current — that
      // flag is independent and can point at a different session than
      // what's actually running (see
      // SessionManagementController::toggleSessionStatus).
      const [sessionsRes, activeRes] = await Promise.all([
        fetchSessions(),
        fetchActiveTenantSessionTerm(),
      ]);
      const activeSessionTerm = activeRes?.status ? activeRes.data : null;

      if (sessionsRes.status) {
        setSessions(sessionsRes.data);
        if (sessionsRes.data.length > 0) {
          const currentSession =
            (activeSessionTerm &&
              sessionsRes.data.find((s) => s.id === activeSessionTerm.session_id)) ||
            sessionsRes.data[0];
          setSelectedSession(currentSession.id);

          // Load terms for the initial session
          setLoadingTerms(true);
          const termsRes = await fetchTerms(currentSession.id);
          if (termsRes.status) {
            setTerms(termsRes.data);
            if (termsRes.data.length > 0) {
              const defaultTerm =
                (activeSessionTerm &&
                  activeSessionTerm.session_id === currentSession.id &&
                  termsRes.data.find((t) => t.id === activeSessionTerm.term_id)) ||
                termsRes.data[0];
              setSelectedTerm(defaultTerm.id);
            }
          }
          setLoadingTerms(false);
        }
      }
    } catch (error) {
      showSnackbar('Failed to load sessions and terms', 'error');
    } finally {
      setLoadingSessions(false);
    }
  };

  const handleSessionChange = async (sessionId) => {
    setSelectedSession(sessionId);
    setLoadingTerms(true);
    try {
      const termsRes = await fetchTerms(sessionId);
      if (termsRes.status) {
        setTerms(termsRes.data);
        if (termsRes.data.length > 0) {
          setSelectedTerm(termsRes.data[0].id);
        } else {
          setSelectedTerm('');
        }
      }
    } catch (error) {
      showSnackbar('Failed to load terms for selected session', 'error');
    } finally {
      setLoadingTerms(false);
    }
  };

  const loadClassAssignments = async () => {
    try {
      setLoadingAssignments(true);
      const response = await fetchClassAssignments(selectedSession, selectedTerm);
      if (response.status) {
        setClassData(response.data);
        setSavedCurriculumIds(
          Object.fromEntries(response.data.map((c) => [c.id, c.assigned_curriculum_id || ''])),
        );
      }
    } catch (error) {
      showSnackbar('Failed to load class assignments', 'error');
    } finally {
      setLoadingAssignments(false);
    }
  };

  // One row per (class, programme) — different programmes of the same
  // class (e.g. "Senior Secondary 1" Science vs Business) can each follow a
  // different curriculum now, so rows are matched by their synthetic
  // `${class_id}_${programme_id}` id, not by class_id alone.
  const handleClassCurriculumChange = (rowId, curriculumId) => {
    const updated = classData.map((cls) =>
      cls.id === rowId ? { ...cls, assigned_curriculum_id: curriculumId } : cls,
    );
    setClassData(updated);
  };

  // Picking a curriculum in a row only changes local state — nothing is
  // persisted until "Update" is clicked. Diffed against the last-saved
  // snapshot so switching a row back to its original value doesn't still
  // count as unsaved, and so this resets cleanly after a successful save.
  const dirtyRowIds = new Set(
    classData
      .filter((cls) => (cls.assigned_curriculum_id || '') !== (savedCurriculumIds[cls.id] ?? ''))
      .map((cls) => cls.id),
  );
  const hasUnsavedAssignments = dirtyRowIds.size > 0;

  const handleSaveAssignments = async () => {
    if (!selectedSession || !selectedTerm) {
      showSnackbar('Please select session and term', 'error');
      return;
    }

    const assignments = classData
      .filter((cls) => cls.assigned_curriculum_id)
      .map((cls) => ({
        class_id: cls.class_id,
        programme_id: cls.programme_id,
        curriculum_id: cls.assigned_curriculum_id,
      }));

    if (assignments.length === 0) {
      showSnackbar('Please assign at least one curriculum to a class', 'error');
      return;
    }

    try {
      setLoadingSave(true);
      const response = await saveClassAssignments(selectedSession, selectedTerm, assignments);
      if (response.status) {
        showSnackbar('Assignments saved successfully', 'success');
        setSavedCurriculumIds(
          Object.fromEntries(classData.map((c) => [c.id, c.assigned_curriculum_id || ''])),
        );
        fetchStats();
      } else {
        // Display the detailed error message from the backend
        const errorMessage = response.error || response.message || 'Failed to save assignments';
        showSnackbar(errorMessage, 'error');
      }
    } catch (error) {
      // Handle API error responses
      if (error.response?.data) {
        const errorData = error.response.data;
        const errorMessage = errorData.error || errorData.message || 'Failed to save assignments';
        showSnackbar(errorMessage, 'error');
      } else {
        showSnackbar('Failed to save assignments', 'error');
      }
    } finally {
      setLoadingSave(false);
    }
  };

  const handleOpenDeleteModal = () => {
    setOpenDeleteModal(true);
    setOpenCurriculumMenu(false);
  };

  const handleCloseDeleteModal = () => {
    setOpenDeleteModal(false);
    setSelectedCurriculum(null);
  };

  const handleCreateCurriculum = async () => {
    setFieldErrors({});
    setLoadingCreate(true);

    try {
      const response = await createCurriculum(formData);

      if (response.status) {
        showSnackbar('Curriculum created successfully', 'success');
        handleCloseCreateModal();
        fetchCurriculumsData();
        fetchStats();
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

      showSnackbar(error.response?.data?.message || 'Failed to create curriculum', 'error');
    } finally {
      setLoadingCreate(false);
    }
  };

  const handleUpdateCurriculum = async () => {
    setFieldErrors({});
    setLoadingUpdate(true);

    try {
      const response = await updateCurriculum(selectedCurriculum.id, formData);

      if (response.status) {
        showSnackbar('Curriculum updated successfully', 'success');
        handleCloseEditModal();
        fetchCurriculumsData();
        fetchStats();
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

      showSnackbar(error.response?.data?.message || 'Failed to update curriculum', 'error');
    } finally {
      setLoadingUpdate(false);
    }
  };

  const handleDeleteCurriculum = async () => {
    setLoadingDelete(true);
    try {
      const response = await deleteCurriculum(selectedCurriculum.id);
      if (response.status) {
        showSnackbar('Curriculum deleted successfully', 'success');
        handleCloseDeleteModal();
        fetchCurriculumsData();
        fetchStats();
      } else {
        // Display the detailed error message from the backend
        const errorMessage = response.error || response.message || 'Failed to delete curriculum';
        showSnackbar(errorMessage, 'error');
      }
    } catch (error) {
      // Handle API error responses
      if (error.response?.data) {
        const errorData = error.response.data;
        const errorMessage = errorData.error || errorData.message || 'Failed to delete curriculum';
        showSnackbar(errorMessage, 'error');
      } else {
        showSnackbar('Failed to delete curriculum', 'error');
      }
    } finally {
      setLoadingDelete(false);
    }
  };

  const handleOpenImportModal = () => {
    setOpenImportModal(true);
    setSelectedCurriculums([]);
    setCurriculumSubjects({});
    setSelectedSubjectIds({});
    setImportResult(null);
    loadAgentCurriculums();
  };

  const handleCloseImportModal = () => {
    setOpenImportModal(false);
  };

  const handleOpenMenu = (event, curriculum) => {
    setSelectedCurriculum(curriculum);
    setCurriculumAnchorEl(event.currentTarget);
    setOpenCurriculumMenu(true);
  };

  const handleCloseCurriculumMenu = () => {
    setCurriculumAnchorEl(null);
    setOpenCurriculumMenu(false);
  };

  // Import Curriculum functions
  const loadAgentCurriculums = async () => {
    setLoadingAgentCurriculums(true);
    try {
      const response = await fetchAgentCurriculums();
      if (response.status) {
        setAgentCurriculums(response.data);
      }
    } catch (error) {
      showSnackbar('Failed to load agent curriculums', 'error');
    } finally {
      setLoadingAgentCurriculums(false);
    }
  };

  const loadCurriculumSubjects = async (curriculumId) => {
    if (curriculumSubjects[curriculumId]) return; // Already loaded

    setLoadingSubjects(true);
    try {
      const response = await fetchCurriculumSubjects(curriculumId);
      if (response.status) {
        setCurriculumSubjects((prev) => ({
          ...prev,
          [curriculumId]: response.data,
        }));
        // Default to "all subjects selected" — the most convenient scope —
        // while still letting the user uncheck individual ones below.
        setSelectedSubjectIds((prev) => ({
          ...prev,
          [curriculumId]: response.data.map((s) => s.id),
        }));
      }
    } catch (error) {
      showSnackbar('Failed to load curriculum subjects', 'error');
    } finally {
      setLoadingSubjects(false);
    }
  };

  const handleToggleSubject = (curriculumId, subjectId, checked) => {
    setSelectedSubjectIds((prev) => {
      const current = prev[curriculumId] || [];
      return {
        ...prev,
        [curriculumId]: checked
          ? [...current, subjectId]
          : current.filter((id) => id !== subjectId),
      };
    });
  };

  const handleToggleAllSubjects = (curriculumId, checked) => {
    const allIds = (curriculumSubjects[curriculumId] || []).map((s) => s.id);
    setSelectedSubjectIds((prev) => ({
      ...prev,
      [curriculumId]: checked ? allIds : [],
    }));
  };

  const handleCurriculumSelect = (curriculumId, checked) => {
    setSelectedCurriculums((prev) => {
      const newSelection = checked
        ? [...prev, curriculumId]
        : prev.filter((id) => id !== curriculumId);

      // Load subjects if curriculum is selected
      if (checked && !curriculumSubjects[curriculumId]) {
        loadCurriculumSubjects(curriculumId);
      }

      return newSelection;
    });
  };

  const handleSelectAllCurriculums = (checked) => {
    if (checked) {
      const allIds = agentCurriculums.map((c) => c.id);
      setSelectedCurriculums(allIds);
      // Load subjects for all curriculums
      allIds.forEach((id) => {
        if (!curriculumSubjects[id]) {
          loadCurriculumSubjects(id);
        }
      });
    } else {
      setSelectedCurriculums([]);
    }
  };

  const handleViewSchemes = (subject) => {
    setViewSchemesSubject(subject);
  };

  const handleCloseViewSchemes = () => {
    setViewSchemesSubject(null);
  };

  const handleImportSelected = async () => {
    if (selectedCurriculums.length === 0) {
      showSnackbar('Please select at least one curriculum', 'error');
      return;
    }

    setImportResult(null);
    setOpenImportConfirmModal(true);
  };

  const handleConfirmImport = async () => {
    setLoadingImport(true);
    const importData = selectedCurriculums.map((curriculumId) => ({
      curriculum_id: curriculumId,
      subject_ids: selectedSubjectIds[curriculumId] || [],
    }));

    try {
      const response = await importSelectedCurriculums(importData);
      if (response.status) {
        // Show the real breakdown instead of a generic toast — nothing is
        // ever overwritten by this import (existing curriculum/subjects are
        // left untouched), so "already present" isn't an error, just a
        // no-op worth being honest about.
        setImportResult(response.data);
        fetchCurriculumsData();
        fetchStats();
      } else {
        const errorMessage = response.error || response.message || 'Failed to import curriculums';
        showSnackbar(errorMessage, 'error');
      }
    } catch (error) {
      // Handle API error responses
      if (error.response?.data) {
        const errorData = error.response.data;
        const errorMessage = errorData.error || errorData.message || 'Failed to import curriculums';
        showSnackbar(errorMessage, 'error');
      } else {
        showSnackbar('Failed to import curriculums', 'error');
      }
    } finally {
      setLoadingImport(false);
    }
  };

  const handleDoneImport = () => {
    setOpenImportConfirmModal(false);
    handleCloseImportModal();
  };

  // Effects
  useEffect(() => {
    fetchCurriculumsData();
    loadSessionsAndTerms();
  }, []);

  // Load class assignments when session or term changes
  useEffect(() => {
    if (selectedSession && selectedTerm) {
      loadClassAssignments();
    }
  }, [selectedSession, selectedTerm]);
  return (
    <>
      <Grid container spacing={2} sx={{ mb: 2 }} alignItems="stretch">
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            icon={IconBooks}
            count={stats?.total_curricula ?? 0}
            label="Active Curricula"
            subtitle="Available for assignment"
            colorIndex={1}
            loading={statsLoading}
            reserveProgressRow={false}
            sx={{ height: '100%' }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            icon={IconStack2}
            count={stats?.total_classes ?? 0}
            label="Total Classes"
            subtitle="Across all programmes"
            colorIndex={0}
            loading={statsLoading}
            reserveProgressRow={false}
            sx={{ height: '100%' }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            icon={IconSchool}
            count={`${stats?.classes_with_curriculum ?? 0}/${stats?.total_classes ?? 0}`}
            label="Classes With Curriculum"
            subtitle={
              stats?.total_class_programme_slots > 0
                ? `${stats.class_programme_slots_assigned}/${stats.total_class_programme_slots} class–programme slots assigned`
                : stats?.classes_without_curriculum > 0
                  ? `${stats.classes_without_curriculum} still need one`
                  : 'All classes covered'
            }
            colorIndex={2}
            loading={statsLoading}
            tooltip="A class with several programmes (e.g. SS1) counts as covered here once at least one of its programmes has a curriculum assigned — the class–programme slot count below breaks that down further, since that's the actual assignable unit."
            reserveProgressRow={false}
            sx={{ height: '100%' }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <StatCard
            icon={IconAlertCircle}
            count={stats?.curricula_never_assigned ?? 0}
            label="Curricula Never Assigned"
            subtitle={
              stats?.curricula_never_assigned > 0 ? 'Not used by any class yet' : 'All in use'
            }
            colorIndex={stats?.curricula_never_assigned > 0 ? 4 : 1}
            loading={statsLoading}
            tooltip="A curriculum that has never been assigned to a single class in any term — likely worth reviewing or removing."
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
        {/* LEFT - Curriculum Table */}
        <Box
          sx={{ flex: { md: 6 }, width: '100%', minWidth: 0 }}
          data-tour="curriculum-setup-panel"
        >
          <ParentCard
            sx={{
              '& .MuiCardHeader-root': { pb: 0.5, pt: 2 },
              '& .MuiCardContent-root': { pt: 1, px: 1.5, pb: '12px !important' },
            }}
            title={
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                flexWrap="wrap"
                gap={1}
              >
                <Typography variant="h5">Curriculum</Typography>
                <Box display="flex" gap={1} flexWrap="wrap">
                  <Button
                    data-tour={CURRICULUM_TOUR_KEYS.IMPORT_BTN}
                    variant="contained"
                    size="small"
                    onClick={handleOpenImportModal}
                  >
                    Import
                  </Button>
                  <Button
                    data-tour={CURRICULUM_TOUR_KEYS.CREATE_BTN}
                    variant="contained"
                    size="small"
                    onClick={handleOpenCreateModal}
                  >
                    Create Curriculum
                  </Button>
                </Box>
              </Box>
            }
          >
            <Paper sx={{ overflowX: 'auto' }}>
              <TableContainer sx={{ maxHeight: 380, overflowY: 'auto' }}>
                <Table stickyHeader size="small" sx={{ tableLayout: 'fixed', minWidth: 400 }}>
                  <TableHead>
                    <TableRow sx={{ bgcolor: 'grey.100' }}>
                      <TableCell sx={{ fontWeight: 700, width: '10%', whiteSpace: 'nowrap' }}>
                        S/N
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700, width: '37%' }}>Curriculum Name</TableCell>
                      <TableCell sx={{ fontWeight: 700, width: '20%' }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700, width: '20%' }}>Imported</TableCell>
                      <TableCell
                        data-tour={CURRICULUM_TOUR_KEYS.ACTION_HEADER}
                        align="center"
                        sx={{ fontWeight: 700, width: '8%', py: 1.5 }}
                      >
                        Actions
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {loadingCurriculums ? (
                      Array.from({ length: 4 }).map((_, i) => (
                        <TableRow key={i}>
                          <TableCell>
                            <Skeleton variant="text" width={20} />
                          </TableCell>
                          <TableCell>
                            <Skeleton variant="text" width={140} height={20} />
                          </TableCell>
                          <TableCell>
                            <Skeleton
                              variant="rounded"
                              width={60}
                              height={22}
                              sx={{ borderRadius: '12px' }}
                            />
                          </TableCell>
                          <TableCell>
                            <Skeleton
                              variant="rounded"
                              width={50}
                              height={22}
                              sx={{ borderRadius: '12px' }}
                            />
                          </TableCell>
                          <TableCell align="center">
                            <Skeleton
                              variant="circular"
                              width={28}
                              height={28}
                              sx={{ mx: 'auto' }}
                            />
                          </TableCell>
                        </TableRow>
                      ))
                    ) : curriculums.length > 0 ? (
                      curriculums.map((item, i) => (
                        <TableRow key={item.id} hover>
                          <TableCell>{i + 1}</TableCell>
                          <TableCell>
                            <Box
                              sx={{
                                px: 2,
                                py: 0.5,
                                bgcolor: (theme) =>
                                  theme.palette.mode === 'dark'
                                    ? 'rgba(255, 255, 255, 0.05)'
                                    : '#f1f5f9',
                                borderRadius: 2,
                                display: 'inline-block',
                              }}
                            >
                              {item.curriculum_name}
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={item.status}
                              size="small"
                              sx={{
                                bgcolor: (theme) =>
                                  theme.palette.mode === 'dark'
                                    ? item.status === 'active'
                                      ? 'rgba(0, 194, 146, 0.2)'
                                      : 'rgba(252, 75, 108, 0.2)'
                                    : item.status === 'active'
                                      ? '#dcfce7'
                                      : '#fee2e2',
                                color: (theme) =>
                                  theme.palette.mode === 'dark'
                                    ? item.status === 'active'
                                      ? '#00c292'
                                      : '#fc4b6c'
                                    : item.status === 'active'
                                      ? '#166534'
                                      : '#991b1b',
                              }}
                            />
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={item.agent_curriculum_id ? 'Yes' : 'No'}
                              size="small"
                              sx={{
                                bgcolor: (theme) =>
                                  theme.palette.mode === 'dark'
                                    ? item.agent_curriculum_id
                                      ? 'rgba(30, 77, 183, 0.2)'
                                      : 'rgba(255, 255, 255, 0.08)'
                                    : item.agent_curriculum_id
                                      ? '#dbeafe'
                                      : '#f3f4f6',
                                color: (theme) =>
                                  theme.palette.mode === 'dark'
                                    ? item.agent_curriculum_id
                                      ? '#4570EA'
                                      : '#adb0bb'
                                    : item.agent_curriculum_id
                                      ? '#1e40af'
                                      : '#6b7280',
                              }}
                            />
                          </TableCell>
                          <TableCell align="center">
                            <IconButton
                              size="small"
                              onClick={(e) => handleOpenMenu(e, item)}
                              aria-controls={
                                selectedCurriculum?.id === item.id ? 'curriculum-menu' : undefined
                              }
                              aria-haspopup="true"
                              aria-expanded={
                                selectedCurriculum?.id === item.id ? 'true' : undefined
                              }
                            >
                              <MoreVertIcon />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={5} align="center" sx={{ py: 3 }}>
                          <Alert severity="info" sx={{ width: '100%', justifyContent: 'center' }}>
                            No curriculums found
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

        {/* RIGHT - Assign to Classes */}
        <Box sx={{ flex: { md: 6 }, width: '100%', minWidth: 0 }}>
          <ParentCard
            sx={{
              '& .MuiCardHeader-root': { pb: 0.5, pt: 2 },
              '& .MuiCardContent-root': { pt: 1, px: 1.5, pb: '12px !important' },
            }}
            title={
              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="flex-start"
                flexWrap="wrap"
                gap={1}
              >
                <Box>
                  <Typography variant="h5">Assign to Classes</Typography>
                  {classData.length > 0 && (
                    <Typography variant="caption" color="text.secondary" display="block">
                      {classData.length} class–programme row{classData.length === 1 ? '' : 's'} across{' '}
                      {new Set(classData.map((c) => c.class_id)).size} class
                      {new Set(classData.map((c) => c.class_id)).size === 1 ? '' : 'es'} — a class with several
                      programmes (e.g. SS1) gets one row per programme.
                    </Typography>
                  )}
                </Box>
                <Box display="flex" gap={1} flexWrap="wrap" alignItems="center">
                  <Select
                    data-tour={CURRICULUM_TOUR_KEYS.ASSIGN_SELECT}
                    size="small"
                    value={selectedSession}
                    onChange={(e) => handleSessionChange(e.target.value)}
                    displayEmpty
                    disabled={loadingSessions}
                    sx={{ minWidth: 130 }}
                  >
                    <MenuItem value="" disabled>
                      {loadingSessions ? 'Loading...' : 'Select Session'}
                    </MenuItem>
                    {sessions.map((session) => (
                      <MenuItem key={session.id} value={session.id}>
                        {session.session_name}
                      </MenuItem>
                    ))}
                  </Select>
                  <Select
                    size="small"
                    value={selectedTerm}
                    onChange={(e) => setSelectedTerm(e.target.value)}
                    displayEmpty
                    disabled={loadingTerms}
                    sx={{ minWidth: 120 }}
                  >
                    <MenuItem value="" disabled>
                      {loadingTerms ? 'Loading...' : 'Select Term'}
                    </MenuItem>
                    {terms.map((term) => (
                      <MenuItem key={term.id} value={term.id}>
                        {term.term_name}
                      </MenuItem>
                    ))}
                  </Select>
                  <Button
                    data-tour={CURRICULUM_TOUR_KEYS.UPDATE_BTN}
                    variant="contained"
                    size="small"
                    color={hasUnsavedAssignments ? 'warning' : 'primary'}
                    onClick={handleSaveAssignments}
                    disabled={loadingSave}
                    sx={
                      hasUnsavedAssignments
                        ? {
                            animation: 'curriculumUnsavedPulse 1.4s ease-in-out infinite',
                            '@keyframes curriculumUnsavedPulse': {
                              '0%, 100%': { boxShadow: '0 0 0 0 rgba(237,108,2,0.5)' },
                              '50%': { boxShadow: '0 0 0 6px rgba(237,108,2,0)' },
                            },
                          }
                        : undefined
                    }
                  >
                    {loadingSave ? <CircularProgress size={24} /> : hasUnsavedAssignments ? 'Update (unsaved)' : 'Update'}
                  </Button>
                </Box>
              </Box>
            }
          >
            {hasUnsavedAssignments && (
              <Alert severity="warning" icon={<IconAlertCircle size={18} />} sx={{ mb: 1.5 }}>
                You changed the curriculum for {dirtyRowIds.size} row{dirtyRowIds.size === 1 ? '' : 's'} below —
                it isn't saved yet. Click <strong>Update</strong> to apply {dirtyRowIds.size === 1 ? 'it' : 'them'}.
              </Alert>
            )}
            <Paper sx={{ overflowX: 'auto' }}>
              <TableContainer sx={{ maxHeight: 380, overflowY: 'auto' }}>
                <Table
                  stickyHeader
                  size="small"
                  sx={{ tableLayout: 'fixed', width: '100%', minWidth: 360 }}
                >
                  <TableHead>
                    <TableRow sx={{ bgcolor: 'grey.100' }}>
                      <TableCell sx={{ fontWeight: 700, width: '5%', whiteSpace: 'nowrap' }}>
                        S/N
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700, width: '25%' }}>Class</TableCell>
                      <TableCell sx={{ fontWeight: 700, width: '25%' }}>Programme</TableCell>
                      <TableCell sx={{ fontWeight: 700, width: '45%' }}>Curriculum Name</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {loadingAssignments ? (
                      Array.from({ length: 4 }).map((_, i) => (
                        <TableRow key={i}>
                          <TableCell>
                            <Skeleton variant="text" width={20} />
                          </TableCell>
                          <TableCell>
                            <Skeleton variant="text" width={100} height={20} />
                          </TableCell>
                          <TableCell>
                            <Skeleton variant="text" width={80} height={20} />
                          </TableCell>
                          <TableCell>
                            <Skeleton
                              variant="rectangular"
                              width={140}
                              height={32}
                              sx={{ borderRadius: 1 }}
                            />
                          </TableCell>
                        </TableRow>
                      ))
                    ) : classData.length > 0 ? (
                      classData.map((item, i) => (
                        <TableRow
                          key={item.id}
                          hover
                          sx={
                            dirtyRowIds.has(item.id)
                              ? {
                                  bgcolor: (theme) =>
                                    theme.palette.mode === 'dark'
                                      ? 'rgba(237,108,2,0.12)'
                                      : 'rgba(237,108,2,0.08)',
                                }
                              : undefined
                          }
                        >
                          <TableCell>{i + 1}</TableCell>
                          <TableCell>
                            <Box
                              sx={{
                                px: 1.25,
                                py: 0.25,
                                bgcolor: (theme) =>
                                  theme.palette.mode === 'dark'
                                    ? 'rgba(255, 255, 255, 0.05)'
                                    : '#f1f5f9',
                                borderRadius: 2,
                                display: 'inline-block',
                              }}
                            >
                              {item.class_code || item.class_name}
                            </Box>
                          </TableCell>
                          <TableCell>
                            {item.programme_name || (
                              <Typography variant="caption" color="text.secondary">
                                No programme
                              </Typography>
                            )}
                          </TableCell>
                          <TableCell>
                            <Select
                              size="small"
                              value={item.assigned_curriculum_id || ''}
                              onChange={(e) => handleClassCurriculumChange(item.id, e.target.value)}
                              displayEmpty
                              sx={{
                                bgcolor: (theme) =>
                                  theme.palette.mode === 'dark'
                                    ? 'rgba(255, 255, 255, 0.03)'
                                    : '#f8fafc',
                                borderRadius: 2,
                                width: '100%',
                              }}
                            >
                              <MenuItem value="" disabled>
                                Select Curriculum
                              </MenuItem>
                              {curriculums
                                .filter((c) => c.status === 'active')
                                .map((cur) => (
                                  <MenuItem key={cur.id} value={cur.id}>
                                    {cur.curriculum_name}
                                  </MenuItem>
                                ))}
                            </Select>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={4} align="center">
                          <Typography color="textSecondary">
                            Select session and term to load classes
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          </ParentCard>
        </Box>
      </Box>

      {/* Curriculum Action Menu */}
      <Menu
        id="curriculum-menu"
        anchorEl={curriculumAnchorEl}
        open={openCurriculumMenu}
        onClose={handleCloseCurriculumMenu}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem onClick={() => handleOpenEditModal(null, selectedCurriculum)}>
          <IconEdit size={18} style={{ marginRight: 8 }} />
          Edit
        </MenuItem>
        <MenuItem onClick={handleOpenDeleteModal} sx={{ color: 'error.main' }}>
          <IconTrash size={18} style={{ marginRight: 8 }} />
          Delete
        </MenuItem>
      </Menu>

      {/* Create Curriculum Modal */}
      <Dialog open={openCreateModal} onClose={handleCloseCreateModal} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Curriculum</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <TextField
              fullWidth
              label="Curriculum Name"
              value={formData.curriculum_name}
              onChange={(e) => setFormData({ ...formData, curriculum_name: e.target.value })}
              margin="normal"
              size="small"
              required
              error={!!fieldErrors.curriculum_name}
              helperText={fieldErrors.curriculum_name?.[0]}
            />
            <FormControl fullWidth margin="normal" size="small">
              <InputLabel>Status</InputLabel>
              <Select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                label="Status"
              >
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            variant="contained"
            size="small"
            onClick={handleCloseCreateModal}
            disabled={loadingCreate}
          >
            Cancel
          </Button>
          <Button
            size="small"
            onClick={handleCreateCurriculum}
            disabled={loadingCreate}
            startIcon={loadingCreate ? <CircularProgress /> : null}
          >
            {loadingCreate ? 'Creating...' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Curriculum Modal */}
      <Dialog open={openEditModal} onClose={handleCloseEditModal} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Curriculum</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <TextField
              fullWidth
              label="Curriculum Name"
              value={formData.curriculum_name}
              onChange={(e) => setFormData({ ...formData, curriculum_name: e.target.value })}
              margin="normal"
              required
              size="small"
              error={!!fieldErrors.curriculum_name}
              helperText={fieldErrors.curriculum_name?.[0]}
            />
            <FormControl fullWidth margin="normal" size="small">
              <InputLabel>Status</InputLabel>
              <Select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                label="Status"
              >
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            variant="contained"
            size="small"
            onClick={handleCloseEditModal}
            disabled={loadingUpdate}
          >
            Cancel
          </Button>
          <Button
            size="small"
            onClick={handleUpdateCurriculum}
            disabled={loadingUpdate}
            startIcon={loadingUpdate ? <CircularProgress /> : null}
          >
            {loadingUpdate ? 'Updating...' : 'Update'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Curriculum Modal */}
      <Dialog open={openDeleteModal} onClose={handleCloseDeleteModal} maxWidth="sm" fullWidth>
        <DialogTitle>Delete Curriculum</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete "{selectedCurriculum?.name}"? This action cannot be
            undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            variant="contained"
            size="small"
            onClick={handleCloseDeleteModal}
            disabled={loadingDelete}
          >
            Cancel
          </Button>
          <Button
            size="small"
            color="error"
            onClick={handleDeleteCurriculum}
            disabled={loadingDelete}
            startIcon={loadingDelete ? <CircularProgress /> : null}
          >
            {loadingDelete ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Import Curriculum Modal */}
      <Dialog open={openImportModal} onClose={handleCloseImportModal} maxWidth="lg" fullWidth>
        <DialogTitle>Import Curriculum</DialogTitle>

        <DialogContent sx={{ p: { xs: 1, md: 2 } }}>
          <Alert severity="info" sx={{ mb: 2 }}>
            Copies a ready-made curriculum — its subjects, programme mapping, and scheme of work —
            from the shared library into your school, so you don't have to build it from scratch.
            Pick one or more curricula on the left, choose which subjects to bring in on the right,
            then confirm.
          </Alert>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                md: '320px 1fr',
              },
              gap: 2,
              minHeight: { xs: 'auto', md: 500 },
            }}
          >
            {/* LEFT PANEL */}
            <Paper
              sx={{
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 2,
                height: 'fit-content',
              }}
            >
              {/* Header */}
              <Box
                sx={{
                  p: 2,
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  backgroundColor: 'background.paper',
                }}
              >
                <Typography variant="subtitle1" fontWeight={700}>
                  Curriculums
                </Typography>

                <Typography variant="caption" color="text.secondary">
                  Select curriculums to import subjects
                </Typography>
              </Box>

              {/* Content */}
              <Box>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: 'grey.100' }}>
                        <TableCell padding="checkbox" sx={{ py: 1.5 }}>
                          <Checkbox
                            size="small"
                            checked={
                              agentCurriculums.length > 0 &&
                              selectedCurriculums.length === agentCurriculums.length
                            }
                            indeterminate={
                              selectedCurriculums.length > 0 &&
                              selectedCurriculums.length < agentCurriculums.length
                            }
                            onChange={(e) => handleSelectAllCurriculums(e.target.checked)}
                          />
                        </TableCell>

                        <TableCell sx={{ fontWeight: 700, py: 1.5 }}>Curriculum Name</TableCell>
                      </TableRow>
                    </TableHead>

                    <TableBody>
                      {loadingAgentCurriculums ? (
                        <TableRow>
                          <TableCell colSpan={2} align="center" sx={{ py: 6 }}>
                            <CircularProgress size={24} />
                          </TableCell>
                        </TableRow>
                      ) : agentCurriculums.length > 0 ? (
                        agentCurriculums.map((curriculum) => (
                          <TableRow
                            key={curriculum.id}
                            hover
                            selected={selectedCurriculums.includes(curriculum.id)}
                            // onClick={() =>
                            //   handleCurriculumSelect(
                            //     curriculum.id,
                            //     !selectedCurriculums.includes(curriculum.id)
                            //   )
                            // }
                            sx={{
                              cursor: 'pointer',
                            }}
                          >
                            <TableCell padding="checkbox">
                              <Checkbox
                                size="small"
                                checked={selectedCurriculums.includes(curriculum.id)}
                                onChange={(e) =>
                                  handleCurriculumSelect(curriculum.id, e.target.checked)
                                }
                              />
                            </TableCell>

                            <TableCell>
                              <Typography variant="body2">{curriculum.curriculum_name}</Typography>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={2} align="center" sx={{ py: 6 }}>
                            <Typography color="text.secondary">No curriculums available</Typography>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            </Paper>

            {/* RIGHT PANEL */}
            <Paper
              sx={{
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                borderRadius: 2,
                maxHeight: { xs: 400, md: 'none' },
              }}
            >
              {/* Header */}
              <Box
                sx={{
                  p: 2,
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  position: 'sticky',
                  top: 0,
                  backgroundColor: 'background.paper',
                  zIndex: 2,
                }}
              >
                <Typography variant="subtitle1" fontWeight={700}>
                  Subjects
                </Typography>

                <Typography variant="caption" color="text.secondary">
                  Subjects from selected curriculums
                </Typography>
              </Box>

              {/* Body */}
              <Box
                sx={{
                  flex: 1,
                  overflowY: 'auto',
                  p: 2,
                }}
              >
                {selectedCurriculums.length === 0 ? (
                  <Paper
                    sx={{
                      p: 4,
                      textAlign: 'center',
                      borderStyle: 'dashed',
                    }}
                  >
                    <Typography color="text.secondary">
                      Select curriculums to view subjects
                    </Typography>
                  </Paper>
                ) : (
                  <Box display="flex" flexDirection="column" gap={2}>
                    {selectedCurriculums.map((curriculumId) => {
                      const curriculum = agentCurriculums.find((c) => c.id === curriculumId);

                      const subjects = curriculumSubjects[curriculumId] || [];

                      return (
                        <SubjectBox
                          key={curriculumId}
                          curriculum={curriculum}
                          subjects={subjects}
                          selectedSubjectIds={selectedSubjectIds[curriculumId] || []}
                          onToggleSubject={handleToggleSubject}
                          onToggleAll={handleToggleAllSubjects}
                          onViewSchemes={handleViewSchemes}
                        />
                      );
                    })}
                  </Box>
                )}
              </Box>
            </Paper>
          </Box>
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            py: 2,
            borderTop: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Button variant="contained" size="small" onClick={handleCloseImportModal}>
            Cancel
          </Button>

          <Button
            size="small"
            onClick={handleImportSelected}
            disabled={selectedCurriculums.length === 0}
          >
            Import ({selectedCurriculums.length})
          </Button>
        </DialogActions>
      </Dialog>

      {/* Import Confirmation Modal */}
      <Dialog
        open={openImportConfirmModal}
        onClose={() => setOpenImportConfirmModal(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>{importResult ? 'Import Complete' : 'Confirm Import'}</DialogTitle>
        <DialogContent>
          {importResult ? (
            <Box>
              <Alert
                severity={importResult.subjects_skipped_no_programme > 0 ? 'warning' : 'success'}
                sx={{ mb: 2 }}
              >
                {importResult.curriculums_imported} curriculum(s) and{' '}
                {importResult.subjects_imported} subject(s) imported —{' '}
                {importResult.schemes_imported} scheme-of-work week(s) written.
              </Alert>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Curricula already present
                  </Typography>
                  <Typography variant="body2" fontWeight={700}>
                    {importResult.curriculums_already_present}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Subjects already present
                  </Typography>
                  <Typography variant="body2" fontWeight={700}>
                    {importResult.subjects_already_present}
                  </Typography>
                </Box>
                {importResult.subjects_skipped_no_programme > 0 && (
                  <Box sx={{ gridColumn: '1 / -1' }}>
                    <Typography variant="caption" color="warning.main">
                      {importResult.subjects_skipped_no_programme} subject(s) skipped — no matching
                      programme found for them in this school yet.
                    </Typography>
                  </Box>
                )}
              </Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
                Curriculum/subject records that already existed were left exactly as they are, but
                their scheme-of-work content (topics, sub-topics, learning objectives) still
                refreshes to match the latest from the shared library on every import — that's what
                the {importResult.schemes_imported} figure above reflects, even when every subject
                shows as "already present".
              </Typography>
            </Box>
          ) : (
            <>
              <Typography>
                Are you sure you want to import the selected curriculum(s) and subject(s)?
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Safe to run again later: anything already imported (or customized since) is left
                untouched — only what's genuinely missing gets created.
              </Typography>
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  This action will import:
                </Typography>
                <Box sx={{ ml: 2 }}>
                  {selectedCurriculums.map((curriculumId) => {
                    const curriculum = agentCurriculums.find((c) => c.id === curriculumId);
                    const subjectCount = (selectedSubjectIds[curriculumId] || []).length;
                    return (
                      <Box key={curriculumId} sx={{ mb: 1 }}>
                        <Typography variant="body2" fontWeight="bold">
                          • {curriculum?.curriculum_name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ ml: 2 }}>
                          {subjectCount} subject(s) selected
                        </Typography>
                      </Box>
                    );
                  })}
                </Box>
              </Box>
            </>
          )}
        </DialogContent>
        <DialogActions>
          {importResult ? (
            <Button variant="contained" size="small" onClick={handleDoneImport}>
              Done
            </Button>
          ) : (
            <>
              <Button
                variant="contained"
                size="small"
                onClick={() => setOpenImportConfirmModal(false)}
                disabled={loadingImport}
              >
                Cancel
              </Button>
              <Button
                size="small"
                variant="contained"
                onClick={handleConfirmImport}
                color="primary"
                disabled={loadingImport}
                startIcon={loadingImport ? <CircularProgress size={16} color="inherit" /> : null}
              >
                {loadingImport ? 'Importing...' : 'Confirm Import'}
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>

      {/* View Schemes Modal */}
      <Dialog
        open={Boolean(viewSchemesSubject)}
        onClose={handleCloseViewSchemes}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Schemes of Work
          <Typography variant="caption" display="block" color="text.secondary">
            {viewSchemesSubject?.subject_name}
            {viewSchemesSubject?.agent_programme_name && ` — ${viewSchemesSubject.agent_programme_name}`}
          </Typography>
        </DialogTitle>
        <DialogContent dividers>
          {viewSchemesSubject?.schemes?.length > 0 ? (
            <Box display="flex" flexDirection="column" gap={2}>
              {viewSchemesSubject.schemes.map((scheme, index) => (
                <Paper key={scheme.id || index} variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="subtitle2" fontWeight="bold">
                    {scheme.term?.term_name || `Term ${scheme.term_id}`} -{' '}
                    {scheme.week?.week_name || `Week ${scheme.week_id}`}
                  </Typography>
                  {scheme.class?.class_name && (
                    <Typography variant="caption" display="block" color="text.secondary">
                      {scheme.class.class_name}
                    </Typography>
                  )}

                  {scheme.topics && scheme.topics.length > 0 ? (
                    <Box mt={1} display="flex" flexDirection="column" gap={1.5}>
                      {scheme.topics.map((topic) => (
                        <Box key={topic.id}>
                          <Typography variant="body2">
                            <strong>Topic:</strong> {topic.topic_name}
                          </Typography>
                          {topic.subtopics && topic.subtopics.length > 0 && (
                            <Box mt={0.5} pl={2}>
                              {topic.subtopics.map((subtopic) => (
                                <Box key={subtopic.id} mb={1}>
                                  <Typography variant="body2" color="text.secondary">
                                    <strong>Subtopic:</strong> {subtopic.subtopic_name}
                                  </Typography>
                                  {subtopic.learning_objectives && subtopic.learning_objectives.length > 0 && (
                                    <ul style={{ margin: '4px 0', paddingLeft: '20px' }}>
                                      {subtopic.learning_objectives.map((objective) => (
                                        <li key={objective.id}>
                                          <Typography variant="body2" color="text.secondary">
                                            {objective.learning_objective_details}
                                          </Typography>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </Box>
                              ))}
                            </Box>
                          )}
                        </Box>
                      ))}
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      No topics added yet.
                    </Typography>
                  )}

                  {(scheme.learning_material || scheme.resource_links) && (
                    <>
                      <Divider sx={{ my: 1.5 }} />
                      <Box display="flex" flexDirection="column" gap={0.5}>
                        {scheme.learning_material && (
                          <Typography variant="body2" color="text.secondary">
                            <strong>Lesson Content:</strong> {scheme.learning_material}
                          </Typography>
                        )}
                        {scheme.resource_links && (
                          <Typography variant="body2" color="text.secondary">
                            <strong>Video Content:</strong>{' '}
                            <Link href={scheme.resource_links} target="_blank" rel="noopener noreferrer">
                              {scheme.resource_links}
                            </Link>
                          </Typography>
                        )}
                      </Box>
                    </>
                  )}
                </Paper>
              ))}
            </Box>
          ) : (
            <Typography color="text.secondary" align="center">
              No schemes of work available.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button variant="contained" size="small" onClick={handleCloseViewSchemes}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
};

export default CurriculumSetup;
