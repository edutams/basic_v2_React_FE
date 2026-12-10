import React, { useMemo, useState, useEffect, useRef } from 'react';
import PageContainer from '@/components/container/PageContainer';
import Breadcrumb from '@/layouts/landlord/shared/breadcrumb/Breadcrumb';
import FilterSideDrawer from '@/components/shared/FilterSideDrawer';
import { useReactToPrint } from 'react-to-print';
import StatCard from 'src/components/shared/StatCard';


import {
  Box,
  Typography,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  IconButton,
  Menu,
  MenuItem,
  Button,
  Card,
  Grid,
  Checkbox,
  Tabs,
  Tab,
  TextField,
  List,
  ListItem,
  ListItemText,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Skeleton,
  Chip,
  useTheme,
  Alert,
  TablePagination,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { MoreVert as MoreVertIcon } from '@mui/icons-material';
import {
  IconFolder,
  IconFileDescription,
  IconVideo,
  IconDownload,
  IconUpload,
  IconFilter,
  IconArrowRightSquare,
  IconPlus,
  IconCheck,
  IconX,
} from '@tabler/icons-react';
import { tenantSchemeApi } from '@/api/tenant/scheme-of-work/schemeOfWorkApi';
import {
  fetchProgrammes,
  fetchClassesByProgramme,
  fetchSubjectsByClass,
  fetchSubjects,
} from '@/api/tenant/curriculum/tenantCurriculumApi';
import useNotification from '@/hooks/useNotification';
import ReusableModal from '@/components/shared/ReusableModal';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';

const BCrumb = [
  {
    to: '/',
    title: 'Dashboard',
  },
  { title: 'Scheme Of Work' },
];

const SchemeOfWork = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const notify = useNotification();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [savingTopic, setSavingTopic] = useState(false);
  const [savingSubtopic, setSavingSubtopic] = useState(false);
  const [terms, setTerms] = useState([]);
  const [activeTerm, setActiveTerm] = useState('');
  const [rows, setRows] = useState({});
  const [analytics, setAnalytics] = useState({
    total_topics: 0,
    total_subtopics: 0,
    total_lesson_content: 0,
    total_video_content: 0,
  });

  // Filter options
  const [programmes, setProgrammes] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [selectedTopic, setSelectedTopic] = useState(null);

  const [selectedSubtopic, setSelectedSubtopic] = useState(null);
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [subtopicModalOpen, setSubtopicModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteType, setDeleteType] = useState(''); // 'topic' | 'subtopic'

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [anchorEl, setAnchorEl] = useState(null);
  const [menuType, setMenuType] = useState(null); // 'topic' | 'subtopic' | 'row' | 'objective'
  const [selectedRow, setSelectedRow] = useState(null);

  const [objectiveModalOpen, setObjectiveModalOpen] = useState(false);
  const [selectedObjective, setSelectedObjective] = useState(null);

  // View Details Modal
  const [viewDetailsModalOpen, setViewDetailsModalOpen] = useState(false);
  const [viewDetailsData, setViewDetailsData] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const printRef = useRef(null);

  // Guards against an older, slower fetch (e.g. a previous Programme/Class/
  // Subject/Term selection) resolving after a newer one and overwriting its
  // correct rows/stats with stale data — every fetchScheme()/fetchAnalytics()
  // call checks this before committing state.
  const latestRequestId = useRef(0);

  // Print handler
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Scheme_of_Work_${viewDetailsData?.week?.week_name || 'Details'}`,
  });

  // Inline Filters
  const [programme, setProgramme] = useState('');
  const [classLevel, setClassLevel] = useState('');
  const [subject, setSubject] = useState('');

  // Drawer states
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState({});

  // Excel modal states
  const [dlTemplateOpen, setDlTemplateOpen] = useState(false);
  const [dlTemplateFilters, setDlTemplateFilters] = useState({
    programme: '',
    classLevel: '',
    subject: '',
    term: '',
  });
  const [dlTemplateClasses, setDlTemplateClasses] = useState([]);
  const [dlTemplateSubjects, setDlTemplateSubjects] = useState([]);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFilters, setUploadFilters] = useState({
    programme: '',
    classLevel: '',
    subject: '',
    term: '',
  });
  const [uploadClasses, setUploadClasses] = useState([]);
  const [uploadSubjects, setUploadSubjects] = useState([]);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [dlSchemeOpen, setDlSchemeOpen] = useState(false);
  const [dlSchemeFilters, setDlSchemeFilters] = useState({
    programme: '',
    classLevel: '',
    subject: '',
    term: '',
  });
  const [dlSchemeClasses, setDlSchemeClasses] = useState([]);
  const [dlSchemeSubjects, setDlSchemeSubjects] = useState([]);
  const [downloading, setDownloading] = useState(false);

  // Import confirmation state
  const [importConfirmOpen, setImportConfirmOpen] = useState(false);

  useEffect(() => {
    initData();
  }, []);

  const initData = async () => {
    try {
      const [termsRes, progsRes] = await Promise.all([
        tenantSchemeApi.getTerms(),
        fetchProgrammes(),
      ]);
      setTerms(termsRes);
      if (termsRes.length > 0) setActiveTerm(termsRes[0].id);
      setProgrammes(progsRes.data.map((p) => ({ value: p.id, label: p.programme_name })));
    } catch (error) {
      notify.error('Failed to initialize data');
    }
  };

  const handleFilterChange = React.useCallback(async (key, val) => {
    if (key === 'programme') {
      try {
        const classesRes = await fetchClassesByProgramme(val);
        setClasses(classesRes.data.map((c) => ({ value: c.id, label: c.class_name })));
        setSubjects([]); // Clear subjects until a class is selected
      } catch (error) {
        console.error('Failed to fetch classes', error);
      }
    } else if (key === 'classLevel') {
      try {
        // A class can now have a different curriculum per programme, so
        // the currently selected Programme narrows which one applies here.
        const subjectsRes = await fetchSubjectsByClass(val, programme);
        setSubjects(subjectsRes.data.map((s) => ({ value: s.id, label: s.subject_name })));
      } catch (error) {
        console.error('Failed to fetch subjects', error);
      }
    }
  }, [programme]);

  const handleApplyFilters = async (vals) => {
    setActiveFilters(vals);
    fetchScheme(vals, activeTerm);
  };

  const handleFetch = () => {
    const filters = { ...activeFilters, programme, classLevel, subject };
    setActiveFilters(filters);
    fetchScheme({ subject: filters.subject, classLevel: filters.classLevel }, activeTerm);
  };

  const fetchScheme = async (filters, termId) => {
    if (!filters.subject || !filters.classLevel || !termId) return;
    const requestId = ++latestRequestId.current;
    setLoading(true);
    try {
      // Run together and commit together: previously the analytics call
      // was fired without waiting for it, so `loading` (and the stat
      // cards' skeletons) flipped off as soon as the table rows arrived,
      // showing the PREVIOUS filter's stats for a moment until the
      // analytics response eventually caught up.
      const [data] = await Promise.all([
        tenantSchemeApi.fetchScheme({
          filters: {
            subject_id: filters.subject,
            class_id: filters.classLevel,
          },
          term_id: termId,
        }),
        fetchAnalytics(filters, termId, requestId),
      ]);

      // A newer request (another filter/term change) already started —
      // drop this one so its older response can't clobber the newer rows.
      if (requestId !== latestRequestId.current) return;
      setRows(data);
    } catch (error) {
      if (requestId !== latestRequestId.current) return;
      notify.error(
        error.response?.data?.error ||
        error.response?.data?.message ||
        'Failed to fetch scheme of work',
      );
    } finally {
      if (requestId === latestRequestId.current) {
        setLoading(false);
      }
    }
  };

  const paginatedRows = useMemo(() => {
    let filtered = [];
    Object.keys(rows).forEach((weekName) => {
      rows[weekName].forEach((row) => {
        filtered.push({ ...row, week: weekName });
      });
    });

    if (activeFilters.search) {
      filtered = filtered.filter(
        (r) =>
          r.topic_name?.toLowerCase().includes(activeFilters.search.toLowerCase()) ||
          r.subtopic_name?.toLowerCase().includes(activeFilters.search.toLowerCase()),
      );
    }

    const start = page * rowsPerPage;
    return filtered.slice(start, start + rowsPerPage);
  }, [rows, page, rowsPerPage, activeFilters]);

  const handleMenuOpen = (event, row, type) => {
    setAnchorEl(event.currentTarget);
    setSelectedRow(row);
    setMenuType(type);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setMenuType(null);
  };

  const handleViewDetails = async (id) => {
    handleMenuClose();
    setLoadingDetails(true);
    setViewDetailsModalOpen(true);
    try {
      const data = await tenantSchemeApi.getDetails(id);
      setViewDetailsData(data);
    } catch (error) {
      notify.error('Failed to fetch details');
      setViewDetailsModalOpen(false);
    } finally {
      setLoadingDetails(false);
    }
  };

  const fetchAnalytics = async (filters, termId, requestId) => {
    try {
      const data = await tenantSchemeApi.getAnalytics({
        subject_id: filters.subject,
        class_id: filters.classLevel,
        term_id: termId,
      });
      // Same stale-response guard as fetchScheme() — without it, switching
      // filters/terms quickly could leave the stat cards showing an older
      // selection's numbers after a newer one's table rows already loaded.
      if (requestId === latestRequestId.current) {
        setAnalytics(data);
      }
    } catch (error) {
      console.error('Failed to fetch analytics', error);
    }
  };

  // ─── Helper: trigger file blob download ───
  const triggerBlobDownload = (response, filename) => {
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  // ─── Helper: load classes + subjects for a modal ───
  const handleModalProgrammeChange = async (prog, setClasses, setSubjects) => {
    if (!prog) return;
    try {
      const clsRes = await fetchClassesByProgramme(prog);
      setClasses(clsRes.data.map((c) => ({ value: c.id, label: c.class_name })));
      setSubjects([]); // Clear subjects until a class is selected
    } catch (e) {
      notify.error('Failed to load filter options');
    }
  };

  const handleModalClassChange = async (classId, setSubjects, curriculumId) => {
    if (!classId) return;
    try {
      const subRes = await fetchSubjects(curriculumId);
      setSubjects(subRes.data.map((s) => ({ value: s.id, label: s.subject_name })));
    } catch (e) {
      notify.error('Failed to load subjects');
    }
  };

  // ─── Download Template ───
  const handleDownloadTemplate = async () => {
    const { classLevel, subject, term } = dlTemplateFilters;
    const termId = term || activeTerm;
    if (!classLevel || !subject || !termId) {
      notify.error('Please select Programme, Class, and Subject.');
      return;
    }
    try {
      const res = await tenantSchemeApi.downloadTemplate({
        subject_id: subject,
        class_id: classLevel,
        term_id: termId,
      });
      triggerBlobDownload(res, 'scheme_of_work_template.xlsx');
      setDlTemplateOpen(false);
      notify.success('Template downloaded successfully.');
    } catch (e) {
      notify.error('Failed to download template.');
    }
  };

  // ─── Upload Template ───
  const handleUploadTemplate = async () => {
    const { classLevel, subject, term } = uploadFilters;
    const termId = term || activeTerm;
    if (!classLevel || !subject || !termId || !uploadFile) {
      notify.error('Please select all filters and choose a file.');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      fd.append('subject_id', subject);
      fd.append('class_id', classLevel);
      fd.append('term_id', termId);
      const res = await tenantSchemeApi.uploadTemplate(fd);
      notify.success(res.message);
      setUploadOpen(false);
      setUploadFile(null);
      fetchScheme(activeFilters, activeTerm);
    } catch (e) {
      notify.error(
        e.response?.data?.message ||
        'Upload failed. Check that the file matches the selected filters.',
      );
    } finally {
      setUploading(false);
    }
  };

  // ─── Download Scheme of Work ───
  const handleDownloadScheme = async () => {
    const { classLevel, subject, term } = dlSchemeFilters;
    const termId = term || activeTerm;
    if (!classLevel || !subject || !termId) {
      notify.error('Please select Programme, Class, and Subject.');
      return;
    }
    setDownloading(true);
    try {
      const res = await tenantSchemeApi.downloadSchemeOfWork({
        subject_id: subject,
        class_id: classLevel,
        term_id: termId,
      });
      triggerBlobDownload(res, 'scheme_of_work.xlsx');
      setDlSchemeOpen(false);
      notify.success('Scheme of Work downloaded successfully.');
    } catch (e) {
      notify.error('Failed to download Scheme of Work.');
    } finally {
      setDownloading(false);
    }
  };

  const handleImportFromLandlord = async () => {
    if (!subject || !classLevel || !activeTerm) {
      notify.error('Please select Subject, Class, and Term filters first.');
      return;
    }
    setImportConfirmOpen(false);
    setLoading(true);
    try {
      const res = await tenantSchemeApi.importFromLandlord({
        filters: { subject_id: subject, class_id: classLevel },
        term_id: activeTerm,
      });
      notify.success(res.message);
      fetchScheme({ subject, classLevel }, activeTerm);
    } catch (error) {
      notify.error(error.response?.data?.error || error.response?.data?.message || 'Import failed');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTopic = (weekId) => {
    setSelectedRow({ scheme_of_work_id: weekId });
    setSelectedTopic(null);
    setTopicModalOpen(true);
  };

  const handleEditTopic = (topic) => {
    setSelectedTopic(topic);
    setTopicModalOpen(true);
    handleMenuClose();
  };

  const handleAddSubtopic = (topicId, selectedRow) => {
    setSelectedTopic({
      topic_id: topicId,
      topic_name: selectedRow?.topic_name,
    });
    setSelectedSubtopic(null);
    setSubtopicModalOpen(true);
  };

  const handleEditSubtopic = (subtopic) => {
    setSelectedSubtopic(subtopic);
    setSelectedTopic({ topic_id: subtopic.topic_id });
    setSubtopicModalOpen(true);
    handleMenuClose();
  };

  const handleAddObjective = (row) => {
    setSelectedRow(row);
    setSelectedObjective(null);
    handleMenuClose();
    setObjectiveModalOpen(true);
  };

  const handleEditObjective = (lo) => {
    setSelectedObjective(lo);
    handleMenuClose();
    setObjectiveModalOpen(true);
  };

  const handleDeleteClick = (type, id) => {
    setDeleteType(type);
    setSelectedRow({ id });
    setDeleteModalOpen(true);
    handleMenuClose();
  };

  const handleSaveTopic = async (topicData) => {
    setSavingTopic(true);
    try {
      if (selectedTopic && selectedTopic.topic_id) {
        await tenantSchemeApi.updateTopic(selectedTopic.topic_id, topicData);
        notify.success('Topic updated successfully');
      } else {
        await tenantSchemeApi.addTopic({
          ...topicData,
          scheme_of_work_id: selectedRow.scheme_of_work_id,
        });
        notify.success('Topic added successfully');
      }
      setTopicModalOpen(false);
      setSelectedTopic(null);
      fetchScheme(activeFilters, activeTerm);
    } catch (error) {
      notify.error(error.response?.data?.message || 'Failed to save topic');
    } finally {
      setSavingTopic(false);
    }
  };

  const handleSaveSubtopic = async (subtopicData) => {
    setSavingSubtopic(true);
    try {
      if (selectedSubtopic && selectedSubtopic.sub_topic_id) {
        await tenantSchemeApi.updateSubtopic(selectedSubtopic.sub_topic_id, subtopicData);
        notify.success('Subtopic updated successfully');
      } else {
        await tenantSchemeApi.addSubtopic({ ...subtopicData, topic_id: selectedTopic.topic_id });
        notify.success('Subtopic added successfully');
      }
      setSubtopicModalOpen(false);
      setSelectedSubtopic(null);
      fetchScheme(activeFilters, activeTerm);
    } catch (error) {
      notify.error(error.response?.data?.message || 'Failed to save subtopic');
    } finally {
      setSavingSubtopic(false);
    }
  };

  const handleSaveObjective = async (objectiveData) => {
    try {
      // These fields live on the learning objective itself — each one has
      // its own video link, material, teacher/learner activity, etc.,
      // rather than sharing a single value with every other objective in
      // the same week.
      const lessonContentFields = {
        previous_knowledge: objectiveData.previous_knowledge,
        practical_approach: objectiveData.practical_approach,
        evaluation: objectiveData.evaluation,
        instructional_resources: objectiveData.instructional_resources,
        teaching_note: objectiveData.teaching_note,
        teacher_activity: objectiveData.teacher_activity,
        learner_activity: objectiveData.learner_activity,
        resource_links: objectiveData.resource_links,
        learning_material: objectiveData.learning_material,
      };

      if (selectedObjective) {
        await tenantSchemeApi.updateObjective(selectedObjective.id, {
          learning_objective_details: objectiveData.learning_objective_details,
          ...lessonContentFields,
        });
        notify.success('Learning objective updated successfully');
      } else {
        await tenantSchemeApi.addObjective({
          learning_objective_details: objectiveData.learning_objective_details,
          sub_topic_id: selectedRow.sub_topic_id,
          ...lessonContentFields,
        });
        notify.success('Learning objective added successfully');
      }

      setObjectiveModalOpen(false);
      fetchScheme(activeFilters, activeTerm);
    } catch (error) {
      notify.error('Operation failed');
    }
  };

  const handleDelete = async () => {
    try {
      if (deleteType === 'topic') {
        await tenantSchemeApi.deleteTopic(selectedRow.id);
      } else if (deleteType === 'subtopic') {
        await tenantSchemeApi.deleteSubtopic(selectedRow.id);
      } else if (deleteType === 'objective') {
        await tenantSchemeApi.deleteObjective(selectedRow.id);
      }
      notify.success(`${deleteType} deleted successfully`);
      setDeleteModalOpen(false);
      fetchScheme(activeFilters, activeTerm);
    } catch (error) {
      notify.error('Deletion failed');
    }
  };

  const statCards = [
    {
      title: 'Topics',
      value: analytics.total_topics,
      icon: IconFolder,
      color: 'primary',
    },
    {
      title: 'Sub Topics',
      value: analytics.total_subtopics,
      icon: IconFolder,
      color: 'primary',
    },
    {
      title: 'Lesson Content',
      value: analytics.total_lesson_content,
      icon: IconFileDescription,
      color: 'primary',
    },
    {
      title: 'Video Content',
      value: analytics.total_video_content,
      icon: IconVideo,
      color: 'primary',
    },
  ];

  const drawerFilters = [
    { key: 'search', label: 'Search Scheme of Work', type: 'text', placeholder: 'Search...' },
  ];

  return (
    <PageContainer title="Scheme Of Work" description="Manage Scheme of Work">
      <Breadcrumb title="Scheme Of Work" items={BCrumb} />

      {/* Stat Cards */}
      <Grid container spacing={3} sx={{ mb: 1 }}>
        {statCards.map((stat, i) => (
          <Grid size={{ xs: 12, sm: 6, md: 3 }} key={i}>
            <StatCard
              count={stat.value}
              label={stat.title}
              icon={stat.icon}
              colorIndex={i}
              loading={loading}
              reserveProgressRow={false}
            />
          </Grid>
        ))}
      </Grid>

      {/* Action Buttons */}
      {/* <Box sx={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 2, mb: 4 }}>
        <Button variant="contained" size="small" onClick={() => setDlSchemeOpen(true)}
          startIcon={<IconDownload size={18} />}
          sx={{ textTransform: 'none', px: 3, borderRadius: 1.5 }}
        >
          Download
        </Button>
      </Box> */}
      {/* <Box sx={{ display: 'flex', gap: 2 }}>
          <Button variant="contained" size="small" startIcon={<IconUpload />}
            onClick={() => setUploadOpen(true)}
            sx={{
              textTransform: 'none',
              px: 3,
              borderRadius: 1.5,
              bgcolor: '#EAEDF2',
              color: '#333',
              '&:hover': { bgcolor: '#e0e0e0' },
              boxShadow: 'none',
            }}
          >
            Upload Scheme Template
          </Button>
          <Button variant="contained" size="small" color="success" startIcon={<IconDownload />}
            onClick={() => setDlTemplateOpen(true)}
            sx={{
              textTransform: 'none',
              px: 3,
              borderRadius: 1.5,
              bgcolor: '#7cb342',
              '&:hover': { bgcolor: '#689f38' },
            }}
          >
            Download Scheme Template
          </Button>
        </Box> */}

      {/* Toggles & Filter Action */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 2,
          mb: 3,
        }}
      >
        <Box sx={{ borderBottom: 1, borderColor: 'divider', flex: 1 }}>
          <Tabs
            value={activeTerm}
            onChange={(e, newValue) => {
              setActiveTerm(newValue);
              fetchScheme(activeFilters, newValue);
            }}
            sx={{ '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, fontSize: '15px' } }}
          >
            {terms.map((term) => (
              <Tab key={term.id} label={term.term_name} value={term.id} />
            ))}
          </Tabs>
        </Box>
      </Box>

      {/* Main Content Area */}
      <Card elevation={0} sx={{ borderRadius: 3, border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #eee', overflow: 'hidden' }}>
        <Box
          sx={{
            p: 3,
            borderBottom: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #f0f0f0',
            bgcolor: isDark ? 'background.paper' : '#fff',
          }}
        >
          <Grid container spacing={2} alignItems="center">
            <Grid size={{ xs: 12, md: 3.5 }}>
              <TextField
                select
                fullWidth
                label="Programme"
                size="small"
                value={programmes.some((p) => p.value === programme) ? programme : ''}
                onChange={(e) => {
                  setProgramme(e.target.value);
                  handleFilterChange('programme', e.target.value);
                }}
              >
                {programmes.map((p) => (
                  <MenuItem key={p.value} value={p.value}>
                    {p.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, md: 3.5 }}>
              <TextField
                select
                fullWidth
                label="Class"
                size="small"
                value={classes.some((c) => c.value === classLevel) ? classLevel : ''}
                onChange={(e) => {
                  setClassLevel(e.target.value);
                  handleFilterChange('classLevel', e.target.value);
                }}
              >
                {classes.map((c) => (
                  <MenuItem key={c.value} value={c.value}>
                    {c.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, md: 3.5 }}>
              <TextField
                select
                fullWidth
                label="Subject"
                size="small"
                value={subjects.some((s) => s.value === subject) ? subject : ''}
                onChange={(e) => setSubject(e.target.value)}
              >
                {subjects.map((s) => (
                  <MenuItem key={s.value} value={s.value}>
                    {s.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, md: 1.5 }}>
              <Button variant="contained" size="small" onClick={handleFetch} disabled={!programme || !classLevel || !subject} fullWidth sx={{ height: '40px' }}>
                Fetch
              </Button>
            </Grid>
          </Grid>
        </Box>

        <Box sx={{ p: 2, px: 3, bgcolor: isDark ? 'background.default' : '#fafafa', borderBottom: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #eee' }}>
          <Typography
            variant="subtitle2"
            sx={{ fontWeight: 700, letterSpacing: 0.5, color: 'text.primary' }}
          >
            MANAGE SCHEME OF WORK
          </Typography>
        </Box>

        <TableContainer>
          <Table stickyHeader sx={{ whiteSpace: 'nowrap', borderCollapse: 'collapse' }}>
            <TableHead>
              <TableRow sx={{ bgcolor: isDark ? 'rgba(255, 255, 255, 0.02)' : '#f8f9fa' }}>
                <TableCell sx={{ fontWeight: 700, width: '8%', border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}>
                  Week
                </TableCell>
                <TableCell sx={{ fontWeight: 700, width: '15%', border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}>
                  Topic
                </TableCell>
                <TableCell sx={{ fontWeight: 700, width: '20%', border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}>
                  Sub Topic
                </TableCell>
                <TableCell sx={{ fontWeight: 700, width: '20%', border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}>
                  Learning Objectives
                </TableCell>
                <TableCell sx={{ fontWeight: 700, width: '15%', border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}>
                  Lesson Content
                </TableCell>
                <TableCell sx={{ fontWeight: 700, width: '15%', border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}>
                  Video Content
                </TableCell>
                <TableCell
                  align="center"
                  sx={{ fontWeight: 700, width: '7%', border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}
                >
                  Action
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell sx={{ border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}><Skeleton variant="text" width={40} /></TableCell>
                    <TableCell sx={{ border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}><Skeleton variant="text" width={120} height={20} /></TableCell>
                    <TableCell sx={{ border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}><Skeleton variant="text" width={140} height={20} /></TableCell>
                    <TableCell sx={{ border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}><Skeleton variant="text" width={180} height={20} /></TableCell>
                    <TableCell align="center" sx={{ border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}><Skeleton variant="circular" width={20} height={20} sx={{ mx: 'auto' }} /></TableCell>
                    <TableCell align="center" sx={{ border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}><Skeleton variant="circular" width={20} height={20} sx={{ mx: 'auto' }} /></TableCell>
                    <TableCell align="center" sx={{ border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}><Skeleton variant="circular" width={28} height={28} sx={{ mx: 'auto' }} /></TableCell>
                  </TableRow>
                ))
              ) : paginatedRows.length > 0 ? (
                paginatedRows.map((row, idx) => {
                  const isFirstInWeek = idx === 0 || row.week !== paginatedRows[idx - 1].week;
                  const isFirstInTopic =
                    idx === 0 || row.topic_id !== paginatedRows[idx - 1].topic_id || isFirstInWeek;

                  return (
                    <TableRow key={`${row.week}-${row.topic_id}-${row.sub_topic_id}-${idx}`} hover>
                      {/* Week Column */}
                      <TableCell
                        sx={{
                          verticalAlign: 'top',
                          border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6',
                          bgcolor: isFirstInWeek ? (isDark ? 'background.paper' : '#fff') : (isDark ? 'background.default' : '#fcfcfc'),
                        }}
                      >
                        {isFirstInWeek && (
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                            }}
                          >
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {row.week}
                            </Typography>
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => handleAddTopic(row.scheme_of_work_id)}
                              sx={{
                                bgcolor: 'primary.light',
                                '&:hover': { bgcolor: 'primary.main', color: '#fff' },
                                p: 0.5,
                                borderRadius: 1,
                              }}
                            >
                              <IconPlus size={14} />
                            </IconButton>
                          </Box>
                        )}
                      </TableCell>

                      {/* Topic Column */}
                      <TableCell sx={{ verticalAlign: 'top', border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}>
                        {isFirstInTopic && row.topic_name && (
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                            }}
                          >
                            <Typography variant="body2">{row.topic_name}</Typography>
                            <IconButton
                              size="small"
                              onClick={(e) => handleMenuOpen(e, row, 'topic')}
                            >
                              <MoreVertIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        )}
                      </TableCell>

                      {/* Sub Topic Column */}
                      <TableCell sx={{ border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6', verticalAlign: 'top' }}>
                        {row.subtopic_name && (
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                            }}
                          >
                            <Typography variant="body2">{row.subtopic_name}</Typography>
                            <IconButton
                              size="small"
                              onClick={(e) => handleMenuOpen(e, row, 'subtopic')}
                            >
                              <MoreVertIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        )}
                      </TableCell>

                      {/* Learning Objectives Column */}
                      <TableCell
                        sx={{
                          border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6',
                          whiteSpace: 'normal',
                          minWidth: 200,
                          verticalAlign: 'top',
                        }}
                      >
                        <List size="small" sx={{ p: 0 }}>
                          {row.learningObjectives?.map((lo, lidx) => (
                            <ListItem
                              key={lo.id}
                              sx={{
                                p: 0,
                                px: 1,
                                py: 0.5,
                                borderBottom:
                                  lidx !== row.learningObjectives.length - 1
                                    ? (isDark ? '1px dashed rgba(255, 255, 255, 0.08)' : '1px dashed #eee')
                                    : 'none',
                              }}
                            >
                              <ListItemText
                                primary={lo.learning_objective_details}
                                primaryTypographyProps={{
                                  variant: 'body2',
                                  color: 'textSecondary',
                                }}
                              />
                              <IconButton
                                size="small"
                                onClick={(e) =>
                                  handleMenuOpen(e, { ...row, ...lo, id: lo.id }, 'objective')
                                }
                              >
                                <MoreVertIcon sx={{ fontSize: 14 }} />
                              </IconButton>
                            </ListItem>
                          ))}
                          {(!row.learningObjectives || row.learningObjectives.length === 0) && (
                            <Typography variant="body2" color="textSecondary">
                              {row.learning_objective}
                            </Typography>
                          )}
                        </List>
                      </TableCell>

                      {/* Lesson Content Status — true if any learning objective under this subtopic has it, since each objective now carries its own value. */}
                      <TableCell align="center" sx={{ border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}>
                        {row.learningObjectives?.some((lo) => lo.learning_material) ? (
                          <IconCheck size={20} color={theme.palette.success.main} />
                        ) : (
                          <IconX size={20} color={theme.palette.error.main} />
                        )}
                      </TableCell>

                      {/* Video Content Status — same per-objective aggregation. */}
                      <TableCell align="center" sx={{ border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}>
                        {row.learningObjectives?.some((lo) => lo.resource_links) ? (
                          <IconCheck size={20} color={theme.palette.success.main} />
                        ) : (
                          <IconX size={20} color={theme.palette.error.main} />
                        )}
                      </TableCell>

                      {/* Action Column */}
                      <TableCell align="center" sx={{ border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #dee2e6' }}>
                        <IconButton size="small" onClick={(e) => handleMenuOpen(e, row, 'row')}>
                          <MoreVertIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 3 }}>
                    <Alert severity="info" sx={{ width: '100%', justifyContent: 'center' }}>
                      No records found. Select filters to begin.
                    </Alert>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', p: 2, borderTop: '1px solid #eee' }}>
          <TablePagination
            component="div"
            count={Object.values(rows).flat().length}
            page={page}
            onPageChange={(e, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[10, 20, 50]}
            sx={{ border: 'none' }}
          />
        </Box>
      </Card>

      {/* Filter Drawer */}
      <FilterSideDrawer
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        onApply={handleApplyFilters}
        onReset={() => setActiveFilters({})}
        filters={drawerFilters}
        title="Scheme of Work Filters"
        anchor="right"
      />

      {/* Topic Modal */}
      <ReusableModal
        open={topicModalOpen}
        onClose={() => setTopicModalOpen(false)}
        title={selectedTopic ? 'Edit Topic' : 'Add Topic'}
      >
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            handleSaveTopic({
              topic_name: formData.get('topic_name'),
              topic_description: formData.get('topic_description'),
            });
          }}
          sx={{ mt: 2 }}
        >
          <TextField
            name="topic_name"
            label="Topic Name"
            fullWidth
            defaultValue={selectedTopic?.topic_name || ''}
            required
            sx={{ mb: 2 }}
          />
          <TextField
            name="topic_description"
            label="Topic Description"
            fullWidth
            multiline
            rows={2}
            defaultValue={selectedTopic?.topic_description || ''}
            sx={{ mb: 2 }}
          />
          <Button variant="contained" size="small" type="submit" fullWidth disabled={savingTopic}>
            {savingTopic ? <CircularProgress size={20} sx={{ mr: 1 }} /> : null}
            Save Topic
          </Button>
        </Box>
      </ReusableModal>

      {/* Subtopic Modal */}
      <ReusableModal
        open={subtopicModalOpen}
        onClose={() => setSubtopicModalOpen(false)}
        title={
          selectedSubtopic
            ? `Edit Subtopic for "${selectedTopic?.topic_name || 'Topic'}"`
            : `Add Subtopic for ${selectedTopic?.topic_name}`
        }
      >
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            handleSaveSubtopic({
              subtopic_name: formData.get('subtopic_name'),
              subtopic_description: formData.get('subtopic_description'),
            });
          }}
          sx={{ mt: 2 }}
        >
          <TextField
            name="subtopic_name"
            label="Subtopic Name"
            fullWidth
            defaultValue={selectedSubtopic?.subtopic_name || ''}
            required
            sx={{ mb: 2 }}
          />
          <TextField
            name="subtopic_description"
            label="Subtopic Description"
            fullWidth
            multiline
            rows={2}
            defaultValue={selectedSubtopic?.subtopic_description || ''}
            sx={{ mb: 2 }}
          />
          <Button variant="contained" size="small" type="submit" fullWidth disabled={savingSubtopic}>
            {savingSubtopic ? <CircularProgress size={20} sx={{ mr: 1 }} /> : null}
            Save Subtopic
          </Button>
        </Box>
      </ReusableModal>

      {/* Learning Objective Modal */}
      <ReusableModal
        open={objectiveModalOpen}
        onClose={() => setObjectiveModalOpen(false)}
        title={selectedObjective ? 'Edit Learning Objective' : 'Add Learning Objective'}
        size="large"
      >
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            handleSaveObjective({
              learning_objective_details: formData.get('learning_objective_details'),
              previous_knowledge: formData.get('previous_knowledge'),
              practical_approach: formData.get('practical_approach'),
              evaluation: formData.get('evaluation'),
              instructional_resources: formData.get('instructional_resources'),
              teaching_note: formData.get('teaching_note'),
              teacher_activity: formData.get('teacher_activity'),
              learner_activity: formData.get('learner_activity'),
              resource_links: formData.get('resource_links'),
              learning_material: formData.get('learning_material'),
            });
          }}
          sx={{ mt: 2 }}
        >
          <TextField
            name="learning_objective_details"
            label="Learning Objective Details"
            fullWidth
            multiline
            rows={3}
            defaultValue={selectedObjective?.learning_objective_details || ''}
            required
            sx={{ mb: 2 }}
          />
          <TextField
            name="previous_knowledge"
            label="Previous Knowledge"
            fullWidth
            multiline
            rows={2}
            defaultValue={selectedRow?.previous_knowledge || ''}
            sx={{ mb: 2 }}
          />
          <TextField
            name="practical_approach"
            label="Practical Approach"
            fullWidth
            multiline
            rows={2}
            defaultValue={selectedRow?.practical_approach || ''}
            sx={{ mb: 2 }}
          />
          <TextField
            name="teacher_activity"
            label="Teacher Activity"
            fullWidth
            multiline
            rows={2}
            defaultValue={selectedRow?.teacher_activity || ''}
            sx={{ mb: 2 }}
          />
          <TextField
            name="learner_activity"
            label="Learner Activity"
            fullWidth
            multiline
            rows={2}
            defaultValue={selectedRow?.learner_activity || ''}
            sx={{ mb: 2 }}
          />
          <TextField
            name="evaluation"
            label="Evaluation"
            fullWidth
            multiline
            rows={2}
            defaultValue={selectedRow?.evaluation || ''}
            sx={{ mb: 2 }}
          />
          <TextField
            name="instructional_resources"
            label="Instructional Resources"
            fullWidth
            multiline
            rows={2}
            defaultValue={selectedRow?.instructional_resources || ''}
            sx={{ mb: 2 }}
          />
          <TextField
            name="resource_links"
            label="Video Resource Link"
            fullWidth
            inputProps={{ inputMode: 'url' }}
            placeholder="https://www.youtube.com/watch?v=…"
            helperText="Shown on the Video Tutorials page. Paste a video URL."
            defaultValue={selectedRow?.resource_links || ''}
            sx={{ mb: 2 }}
          />
          <TextField
            name="learning_material"
            label="Lesson Material Link"
            fullWidth
            inputProps={{ inputMode: 'url' }}
            placeholder="https://…"
            helperText="Shown as Lesson material on Video Tutorials. Paste a file or page URL."
            defaultValue={selectedRow?.learning_material || ''}
            sx={{ mb: 2 }}
          />
          <TextField
            name="teaching_note"
            label="Teaching Note"
            fullWidth
            multiline
            rows={2}
            defaultValue={selectedRow?.teaching_note || ''}
            sx={{ mb: 2 }}
          />
          <Button variant="contained" size="small" type="submit" fullWidth>
            Save Objective
          </Button>
        </Box>
      </ReusableModal>

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDelete}
        title={`Delete ${deleteType}`}
        message={`Are you sure you want to delete this ${deleteType}? This action cannot be undone.`}
        severity="error"
      />

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        {menuType === 'topic' && [
          <MenuItem key="edit" onClick={() => handleEditTopic(selectedRow)}>
            Edit Topic
          </MenuItem>,
          <MenuItem
            key="add-sub"
            onClick={() => handleAddSubtopic(selectedRow.topic_id, selectedRow)}
          >
            Add Subtopic
          </MenuItem>,
          <MenuItem
            key="delete"
            onClick={() => handleDeleteClick('topic', selectedRow.topic_id)}
            sx={{ color: 'error.main' }}
          >
            Delete Topic
          </MenuItem>,
        ]}
        {menuType === 'subtopic' && [
          <MenuItem key="edit" onClick={() => handleEditSubtopic(selectedRow)}>
            Edit Subtopic
          </MenuItem>,
          <MenuItem key="add-lo" onClick={() => handleAddObjective(selectedRow)}>
            Add Learning Objective
          </MenuItem>,
          <MenuItem
            key="delete"
            onClick={() => handleDeleteClick('subtopic', selectedRow.sub_topic_id)}
            sx={{ color: 'error.main' }}
          >
            Delete Subtopic
          </MenuItem>,
        ]}
        {menuType === 'objective' && [
          <MenuItem key="edit" onClick={() => handleEditObjective(selectedRow)}>
            Edit Objective
          </MenuItem>,
          <MenuItem
            key="delete"
            onClick={() => handleDeleteClick('objective', selectedRow.id)}
            sx={{ color: 'error.main' }}
          >
            Delete Objective
          </MenuItem>,
        ]}
        {menuType === 'row' && [
          <MenuItem key="view" onClick={() => handleViewDetails(selectedRow.scheme_of_work_id)}>
            View Details
          </MenuItem>,
        ]}
      </Menu>

      {/* ── Download Template Modal ── */}
      <Dialog
        open={dlTemplateOpen}
        onClose={() => setDlTemplateOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Download Scheme Template</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
            Select the Programme, Class, and Subject to generate a blank upload template.
          </Typography>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                select
                fullWidth
                label="Programme"
                size="small"
                value={dlTemplateFilters.programme}
                onChange={async (e) => {
                  const val = e.target.value;
                  setDlTemplateFilters((f) => ({
                    ...f,
                    programme: val,
                    classLevel: '',
                    subject: '',
                  }));
                  await handleModalProgrammeChange(
                    val,
                    setDlTemplateClasses,
                    setDlTemplateSubjects,
                  );
                }}
              >
                {programmes.map((p) => (
                  <MenuItem key={p.value} value={p.value}>
                    {p.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                select
                fullWidth
                label="Class"
                size="small"
                value={dlTemplateFilters.classLevel}
                onChange={async (e) => {
                  setDlTemplateFilters((f) => ({ ...f, classLevel: e.target.value }));
                  await handleModalClassChange(e.target.value, setDlTemplateSubjects);
                }}
              >
                {dlTemplateClasses.map((c) => (
                  <MenuItem key={c.value} value={c.value}>
                    {c.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                select
                fullWidth
                label="Subject"
                size="small"
                value={dlTemplateFilters.subject}
                onChange={(e) => setDlTemplateFilters((f) => ({ ...f, subject: e.target.value }))}
              >
                {dlTemplateSubjects.map((s) => (
                  <MenuItem key={s.value} value={s.value}>
                    {s.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                select
                fullWidth
                label="Term"
                size="small"
                value={dlTemplateFilters.term || activeTerm}
                onChange={(e) => setDlTemplateFilters((f) => ({ ...f, term: e.target.value }))}
              >
                {terms.map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.term_name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button variant="contained" size="small" onClick={() => setDlTemplateOpen(false)} sx={{ textTransform: 'none' }}>
            Cancel
          </Button>
          <Button size="small" onClick={handleDownloadTemplate} startIcon={<IconDownload />}
          >
            Download Template
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Upload Template Modal ── */}
      <Dialog
        open={uploadOpen}
        onClose={() => !uploading && setUploadOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Upload Scheme Template</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
            Select the Programme, Class, and Subject this file was generated for, then choose your
            completed template.
          </Typography>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                select
                fullWidth
                label="Programme"
                size="small"
                value={uploadFilters.programme}
                onChange={async (e) => {
                  const val = e.target.value;
                  setUploadFilters((f) => ({ ...f, programme: val, classLevel: '', subject: '' }));
                  await handleModalProgrammeChange(val, setUploadClasses, setUploadSubjects);
                }}
              >
                {programmes.map((p) => (
                  <MenuItem key={p.value} value={p.value}>
                    {p.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                select
                fullWidth
                label="Class"
                size="small"
                value={uploadFilters.classLevel}
                onChange={async (e) => {
                  setUploadFilters((f) => ({ ...f, classLevel: e.target.value }));
                  await handleModalClassChange(e.target.value, setUploadSubjects);
                }}
              >
                {uploadClasses.map((c) => (
                  <MenuItem key={c.value} value={c.value}>
                    {c.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                select
                fullWidth
                label="Subject"
                size="small"
                value={uploadFilters.subject}
                onChange={(e) => setUploadFilters((f) => ({ ...f, subject: e.target.value }))}
              >
                {uploadSubjects.map((s) => (
                  <MenuItem key={s.value} value={s.value}>
                    {s.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                select
                fullWidth
                label="Term"
                size="small"
                value={uploadFilters.term || activeTerm}
                onChange={(e) => setUploadFilters((f) => ({ ...f, term: e.target.value }))}
              >
                {terms.map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.term_name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, md: 12, lg: 12 }}>
              <Box
                sx={{
                  border: (theme) => theme.palette.mode === 'dark' ? '2px dashed rgba(255, 255, 255, 0.15)' : '2px dashed #e0e0e0',
                  borderRadius: 2,
                  p: 2,
                  textAlign: 'center',
                  bgcolor: (theme) => theme.palette.mode === 'dark'
                    ? (uploadFile ? 'rgba(0, 192, 146, 0.15)' : 'rgba(255, 255, 255, 0.05)')
                    : (uploadFile ? '#f1f8e9' : '#fafafa'),
                  cursor: 'pointer',
                  '&:hover': { borderColor: '#7cb342' },
                }}
                onClick={() => document.getElementById('sow-tenant-upload-input').click()}
              >
                <input
                  id="sow-tenant-upload-input"
                  type="file"
                  accept=".xlsx,.xls"
                  hidden
                  onChange={(e) => setUploadFile(e.target.files[0] || null)}
                />
                {uploadFile ? (
                  <Box
                    sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}
                  >
                    <Chip
                      label={uploadFile.name}
                      color="success"
                      onDelete={() => setUploadFile(null)}
                    />
                  </Box>
                ) : (
                  <>
                    <IconUpload size={28} color="#bdbdbd" />
                    <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                      Click to select your completed template (.xlsx)
                    </Typography>
                  </>
                )}
              </Box>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button variant="contained" size="small" onClick={() => setUploadOpen(false)}
            disabled={uploading}
            sx={{ textTransform: 'none' }}
          >
            Cancel
          </Button>
          <Button size="small" onClick={handleUploadTemplate} disabled={uploading} startIcon={uploading ? <CircularProgress color="inherit" /> : <IconUpload size={16} />
          }
            sx={{ textTransform: 'none' }}
          >
            {uploading ? 'Uploading…' : 'Upload'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Download Scheme of Work Modal ── */}
      <Dialog
        open={dlSchemeOpen}
        onClose={() => !downloading && setDlSchemeOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Download Scheme of Work</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
            Select the Programme, Class, Subject, and Term whose uploaded Scheme of Work you want to
            download.
          </Typography>
          <Grid container spacing={2}>
            <Grid size={{ xs: 6, md: 6 }}>
              <TextField
                select
                fullWidth
                label="Programme"
                size="small"
                value={dlSchemeFilters.programme}
                onChange={async (e) => {
                  const val = e.target.value;
                  setDlSchemeFilters((f) => ({
                    ...f,
                    programme: val,
                    classLevel: '',
                    subject: '',
                  }));
                  await handleModalProgrammeChange(val, setDlSchemeClasses, setDlSchemeSubjects);
                }}
              >
                {programmes.map((p) => (
                  <MenuItem key={p.value} value={p.value}>
                    {p.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, md: 6 }}>
              <TextField
                select
                fullWidth
                label="Class"
                size="small"
                value={dlSchemeFilters.classLevel}
                onChange={async (e) => {
                  setDlSchemeFilters((f) => ({ ...f, classLevel: e.target.value }));
                  await handleModalClassChange(e.target.value, setDlSchemeSubjects);
                }}
              >
                {dlSchemeClasses.map((c) => (
                  <MenuItem key={c.value} value={c.value}>
                    {c.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, md: 6 }}>
              <TextField
                select
                fullWidth
                label="Subject"
                size="small"
                value={dlSchemeFilters.subject}
                onChange={(e) => setDlSchemeFilters((f) => ({ ...f, subject: e.target.value }))}
              >
                {dlSchemeSubjects.map((s) => (
                  <MenuItem key={s.value} value={s.value}>
                    {s.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, md: 6 }}>
              <TextField
                select
                fullWidth
                label="Term"
                size="small"
                value={dlSchemeFilters.term || activeTerm}
                onChange={(e) => setDlSchemeFilters((f) => ({ ...f, term: e.target.value }))}
              >
                {terms.map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.term_name}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button variant="contained" size="small" onClick={() => setDlSchemeOpen(false)}
            disabled={downloading}
            sx={{ textTransform: 'none' }}
          >
            Cancel
          </Button>
          <Button size="small" onClick={handleDownloadScheme} disabled={downloading} startIcon={downloading ? (<CircularProgress color="inherit" />
          ) : (
            <IconDownload size={16} />
          )
          }
          >
            {downloading ? 'Downloading…' : 'Download'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Import Confirmation */}
      <ConfirmationDialog
        open={importConfirmOpen}
        onClose={() => setImportConfirmOpen(false)}
        onConfirm={handleImportFromLandlord}
        title="Import Scheme of Work"
        message="Are you sure you want to import the Scheme of Work from the master curriculum?"
        confirmText="Yes, Import"
        cancelText="No, Cancel"
        severity="warning"
      />

      {/* View Details Modal */}
      <Dialog
        open={viewDetailsModalOpen}
        onClose={() => setViewDetailsModalOpen(false)}
        fullWidth
        maxWidth="lg"
      >
        <DialogTitle
          sx={{
            fontWeight: 700,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Box sx={{ fontWeight: 700 }}>Scheme of Work Details</Box>
          <Button variant="contained" size="small" onClick={handlePrint} startIcon={<IconDownload />}
            sx={{ textTransform: 'none' }}
          >
            Print
          </Button>
        </DialogTitle>
        <DialogContent dividers>
          {loadingDetails ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
              <CircularProgress />
            </Box>
          ) : viewDetailsData ? (
            <Box ref={printRef} sx={{ p: 2 }}>
              <Box sx={{ mb: 3, textAlign: 'center' }}>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  Scheme of Work
                </Typography>
                <Typography variant="h6" sx={{ color: 'text.secondary' }}>
                  {viewDetailsData.week?.week_name} - {viewDetailsData.subject?.subject_name}
                </Typography>
              </Box>
              <Table>
                <TableBody>
                  <TableRow sx={{ '&:nth-of-type(odd)': { bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fafafa' } }}>
                    {/* <TableCell component="th" sx={{ fontWeight: 700, width: '25%', borderBottom: '1px solid #eee', py: 2 }}>Week</TableCell> */}
                    {/* <TableCell sx={{ borderBottom: '1px solid #eee', py: 2 }}>
                    <Typography variant="body2">{viewDetailsData.week?.week_name || 'Not available'}</Typography>
                  </TableCell> */}
                  </TableRow>
                  <TableRow sx={{ '&:nth-of-type(odd)': { bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fafafa' } }}>
                    <TableCell
                      component="th"
                      sx={{ fontWeight: 700, width: '25%', borderBottom: '1px solid #eee', py: 2 }}
                    >
                      Topic(s)
                    </TableCell>
                    <TableCell sx={{ borderBottom: '1px solid #eee', py: 2 }}>
                      <Typography variant="body2">
                        {viewDetailsData.topics?.map((t) => t.topic_name).join(', ') ||
                          'Not available'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                  <TableRow sx={{ '&:nth-of-type(odd)': { bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fafafa' } }}>
                    <TableCell
                      component="th"
                      sx={{ fontWeight: 700, width: '25%', borderBottom: '1px solid #eee', py: 2 }}
                    >
                      Sub Topic(s)
                    </TableCell>
                    <TableCell sx={{ borderBottom: '1px solid #eee', py: 2 }}>
                      <Box component="ul" sx={{ pl: 2, m: 0 }}>
                        {viewDetailsData.topics
                          ?.flatMap((t) => t.subtopics?.map((s) => s.subtopic_name))
                          .filter(Boolean).length > 0 ? (
                          viewDetailsData.topics
                            ?.flatMap((t) => t.subtopics?.map((s) => s.subtopic_name))
                            .filter(Boolean)
                            .map((item, idx) => (
                              <Typography component="li" key={idx} variant="body2" sx={{ mb: 0.5 }}>
                                {item}
                              </Typography>
                            ))
                        ) : (
                          <Typography variant="body2" color="textSecondary">
                            Not available
                          </Typography>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                  <TableRow sx={{ '&:nth-of-type(odd)': { bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fafafa' } }}>
                    <TableCell
                      component="th"
                      sx={{ fontWeight: 700, width: '25%', borderBottom: '1px solid #eee', py: 2 }}
                    >
                      Learning Objectives
                    </TableCell>
                    <TableCell sx={{ borderBottom: '1px solid #eee', py: 2 }}>
                      <Box component="ul" sx={{ pl: 2, m: 0 }}>
                        {viewDetailsData.topics
                          ?.flatMap((t) =>
                            t.subtopics?.flatMap((s) =>
                              s.learning_objectives?.map((lo) => lo.learning_objective_details),
                            ),
                          )
                          .filter(Boolean).length > 0 ? (
                          viewDetailsData.topics
                            ?.flatMap((t) =>
                              t.subtopics?.flatMap((s) =>
                                s.learning_objectives?.map((lo) => lo.learning_objective_details),
                              ),
                            )
                            .filter(Boolean)
                            .map((item, idx) => (
                              <Typography component="li" key={idx} variant="body2" sx={{ mb: 0.5 }}>
                                {item}
                              </Typography>
                            ))
                        ) : (
                          <Typography variant="body2" color="textSecondary">
                            Not available
                          </Typography>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                  <TableRow sx={{ '&:nth-of-type(odd)': { bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fafafa' } }}>
                    <TableCell
                      component="th"
                      sx={{ fontWeight: 700, width: '25%', borderBottom: '1px solid #eee', py: 2 }}
                    >
                      Lesson Content
                    </TableCell>
                    <TableCell sx={{ borderBottom: '1px solid #eee', py: 2 }}>
                      <Typography variant="body2">
                        {viewDetailsData.learning_material || (
                          <Typography component="span" variant="body2" color="textSecondary">
                            Not available
                          </Typography>
                        )}
                      </Typography>
                    </TableCell>
                  </TableRow>
                  <TableRow sx={{ '&:nth-of-type(odd)': { bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fafafa' } }}>
                    <TableCell
                      component="th"
                      sx={{ fontWeight: 700, width: '25%', borderBottom: '1px solid #eee', py: 2 }}
                    >
                      Video Content
                    </TableCell>
                    <TableCell sx={{ borderBottom: '1px solid #eee', py: 2 }}>
                      {viewDetailsData.resource_links ? (
                        <Typography
                          component="a"
                          href={viewDetailsData.resource_links}
                          target="_blank"
                          variant="body2"
                          color="primary"
                          sx={{
                            textDecoration: 'none',
                            '&:hover': { textDecoration: 'underline' },
                          }}
                        >
                          {viewDetailsData.resource_links}
                        </Typography>
                      ) : (
                        <Typography variant="body2" color="textSecondary">
                          Not available
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                  <TableRow sx={{ '&:nth-of-type(odd)': { bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fafafa' } }}>
                    <TableCell
                      component="th"
                      sx={{ fontWeight: 700, width: '25%', borderBottom: '1px solid #eee', py: 2 }}
                    >
                      Practical Approach
                    </TableCell>
                    <TableCell sx={{ borderBottom: '1px solid #eee', py: 2 }}>
                      <Typography variant="body2">
                        {viewDetailsData.practical_approach || (
                          <Typography component="span" variant="body2" color="textSecondary">
                            Not available
                          </Typography>
                        )}
                      </Typography>
                    </TableCell>
                  </TableRow>
                  <TableRow sx={{ '&:nth-of-type(odd)': { bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fafafa' } }}>
                    <TableCell
                      component="th"
                      sx={{ fontWeight: 700, width: '25%', borderBottom: '1px solid #eee', py: 2 }}
                    >
                      Starter
                    </TableCell>
                    <TableCell sx={{ borderBottom: '1px solid #eee', py: 2 }}>
                      <Typography variant="body2">
                        {viewDetailsData.starter || (
                          <Typography component="span" variant="body2" color="textSecondary">
                            Not available
                          </Typography>
                        )}
                      </Typography>
                    </TableCell>
                  </TableRow>
                  <TableRow sx={{ '&:nth-of-type(odd)': { bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fafafa' } }}>
                    <TableCell
                      component="th"
                      sx={{ fontWeight: 700, width: '25%', borderBottom: '1px solid #eee', py: 2 }}
                    >
                      Teacher Activity
                    </TableCell>
                    <TableCell sx={{ borderBottom: '1px solid #eee', py: 2 }}>
                      <Typography variant="body2">
                        {viewDetailsData.teacher_activity || (
                          <Typography component="span" variant="body2" color="textSecondary">
                            Not available
                          </Typography>
                        )}
                      </Typography>
                    </TableCell>
                  </TableRow>
                  <TableRow sx={{ '&:nth-of-type(odd)': { bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fafafa' } }}>
                    <TableCell
                      component="th"
                      sx={{ fontWeight: 700, width: '25%', borderBottom: '1px solid #eee', py: 2 }}
                    >
                      Learner Activity
                    </TableCell>
                    <TableCell sx={{ borderBottom: '1px solid #eee', py: 2 }}>
                      <Typography variant="body2">
                        {viewDetailsData.learner_activity || (
                          <Typography component="span" variant="body2" color="textSecondary">
                            Not available
                          </Typography>
                        )}
                      </Typography>
                    </TableCell>
                  </TableRow>
                  <TableRow sx={{ '&:nth-of-type(odd)': { bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fafafa' } }}>
                    <TableCell
                      component="th"
                      sx={{ fontWeight: 700, width: '25%', borderBottom: '1px solid #eee', py: 2 }}
                    >
                      Previous Knowledge
                    </TableCell>
                    <TableCell sx={{ borderBottom: '1px solid #eee', py: 2 }}>
                      <Typography variant="body2">
                        {viewDetailsData.previous_knowledge || (
                          <Typography component="span" variant="body2" color="textSecondary">
                            Not available
                          </Typography>
                        )}
                      </Typography>
                    </TableCell>
                  </TableRow>
                  <TableRow sx={{ '&:nth-of-type(odd)': { bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fafafa' } }}>
                    <TableCell
                      component="th"
                      sx={{ fontWeight: 700, width: '25%', borderBottom: '1px solid #eee', py: 2 }}
                    >
                      Evaluation
                    </TableCell>
                    <TableCell sx={{ borderBottom: '1px solid #eee', py: 2 }}>
                      <Typography variant="body2">
                        {viewDetailsData.evaluation || (
                          <Typography component="span" variant="body2" color="textSecondary">
                            Not available
                          </Typography>
                        )}
                      </Typography>
                    </TableCell>
                  </TableRow>
                  <TableRow sx={{ '&:nth-of-type(odd)': { bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fafafa' } }}>
                    <TableCell
                      component="th"
                      sx={{ fontWeight: 700, width: '25%', borderBottom: '1px solid #eee', py: 2 }}
                    >
                      Instructional Resources
                    </TableCell>
                    <TableCell sx={{ borderBottom: '1px solid #eee', py: 2 }}>
                      <Typography variant="body2">
                        {viewDetailsData.instructional_resources || (
                          <Typography component="span" variant="body2" color="textSecondary">
                            Not available
                          </Typography>
                        )}
                      </Typography>
                    </TableCell>
                  </TableRow>
                  <TableRow sx={{ '&:nth-of-type(odd)': { bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#fafafa' } }}>
                    <TableCell
                      component="th"
                      sx={{ fontWeight: 700, width: '25%', borderBottom: '1px solid #eee', py: 2 }}
                    >
                      Teaching Note
                    </TableCell>
                    <TableCell sx={{ borderBottom: '1px solid #eee', py: 2 }}>
                      <Typography variant="body2">
                        {viewDetailsData.teaching_note || (
                          <Typography component="span" variant="body2" color="textSecondary">
                            Not available
                          </Typography>
                        )}
                      </Typography>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </Box>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button variant="contained" size="small" onClick={() => setViewDetailsModalOpen(false)}
            sx={{
              textTransform: 'none',
              bgcolor: '#d8b4fe',
              color: '#581c87',
              '&:hover': { bgcolor: '#c084fc' },
            }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </PageContainer>
  );
};

export default SchemeOfWork;
