import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  LinearProgress,
  MenuItem,
  Paper,
  Skeleton,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconBook,
  IconCheck,
  IconClipboardList,
  IconExternalLink,
  IconGauge,
  IconListCheck,
  IconMessageChatbot,
  IconNotes,
  IconProgressCheck,
  IconUserCircle,
  IconUsers,
  IconVideo,
} from '@tabler/icons-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import PageContainer from '@/components/container/PageContainer';
import Breadcrumb from '@/layouts/landlord/shared/breadcrumb/Breadcrumb';
import useNotification from '@/hooks/useNotification';
import {
  fetchActiveTenantSessionTerm,
  fetchSessionTerms,
} from '@/api/tenant/session-term/sessionTermApi';
import { tenantLessonNoteApi } from '@/api/tenant/e-resources/lessonNoteApi';
import StatCard from '@/components/shared/StatCard';
import LessonContentTab from './LessonContentTab';
import AiChatTab from './AiChatTab';

const BCrumb = [
  { to: '/', title: 'Dashboard' },
  { to: '/e-resources', title: 'E-Resources' },
  { title: 'Lesson Notes' },
];

// Clicking a subject opens this route in a new tab carrying one opaque,
// base64url-encoded token (see handleOpenSubject) instead of named ids.
const SUBJECT_WORKSPACE_PATH = '/e-resources/lesson-note';

// Workspace tabs — Lesson Plan / Lesson Note / Video Content match the basic
// app's SubjectContentView; Activity, Assessment and Ai Chat are new, carried
// over from sef_project's ELearningController (Activity and Assessment are
// distinct generated artefacts from Lesson Note, not the same content).
const CONTENT_TABS = [
  { key: 'plan', label: 'Lesson Plan', Icon: IconBook },
  { key: 'note', label: 'Lesson Note', Icon: IconNotes },
  { key: 'video', label: 'Video Content', Icon: IconVideo },
  // Activity / Assessment / Ai Chat tabs disabled on request (not ready yet).
  // { key: 'activity', label: 'Activity', Icon: IconClipboardList },
  // { key: 'assessment', label: 'Assessment', Icon: IconListCheck },
  // { key: 'chat', label: 'Ai Chat', Icon: IconMessageChatbot },
];

// Class Register-style Session options: unique sessions from session terms
const uniqueSessions = (rows) => {
  const map = new Map();
  (rows || []).forEach((row) => {
    const id = row.session?.id ?? row.session_id;
    if (id == null) return;
    const key = String(id);
    if (!map.has(key)) {
      map.set(key, {
        id,
        name:
          row.session?.session_name || row.session?.sesname || row.session_name || `Session ${key}`,
      });
    }
  });
  return Array.from(map.values());
};

// Subject card: tinted header (gradient, with the school's primary-colored
// subject initial badge), progress block, status banner and a full-width
// action footer. Flat 1px border all round. Every decorative/brand accent
// (badge, border hover, progress bar + %, button) uses the school's own
// primary color, the same as every other button/tab in the app — it no
// longer varies by completion status. Status itself (complete/in
// progress/not started) still needs to be conveyed, so it's carried
// entirely by the status chip + banner below via a small, fixed,
// brand-independent palette (icon + label, never color alone) — not by
// recoloring the whole card.
const STATUS_COLORS = {
  complete: '#059669',
  started: '#2563EB',
  notStarted: '#6B7280',
};

const SubjectCard = ({ item, onSelect }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const percent = item.lesson_plan_percentage ?? 0;
  const learners = item.registered_students || 0;
  const teacherName = [item.fname, item.lname].filter(Boolean).join(' ');
  const isComplete = percent >= 100;
  const isStarted = percent > 0;

  const statusLabel = isComplete ? 'Complete' : isStarted ? 'In progress' : 'Not started';
  const statusColor = isComplete
    ? STATUS_COLORS.complete
    : isStarted
      ? STATUS_COLORS.started
      : STATUS_COLORS.notStarted;
  const accentColor = theme.palette.primary.main;

  const headerTint = isDark ? alpha(accentColor, 0.16) : alpha(accentColor, 0.1);

  return (
    <Paper
      elevation={0}
      sx={{
        borderRadius: '16px',
        border: '2px solid',
        borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#e2e8f0',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
        boxShadow: isDark ? '0 4px 14px rgba(0,0,0,0.45)' : '0 4px 14px rgba(15,23,42,0.08)',
        transition: 'transform 150ms ease, box-shadow 150ms ease, border-color 150ms ease',
        '&:hover': {
          transform: 'translateY(-3px)',
          boxShadow: isDark ? '0 6px 20px rgba(0,0,0,0.45)' : `0 10px 24px ${accentColor}26`,
          borderColor: accentColor,
        },
      }}
    >
      {/* ── Top Header Section — gradient tint by generation status ── */}
      <Box
        sx={{
          p: 1.5,
          backgroundColor: headerTint,
          backgroundImage: `linear-gradient(135deg, ${headerTint} 0%, transparent 115%)`,
          borderBottom: '1px solid',
          borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0,0,0,0.06)',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            mb: 1,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
            <Box
              sx={{
                width: 36,
                height: 36,
                flexShrink: 0,
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: accentColor,
                color: '#fff',
                fontWeight: 800,
                fontSize: '1rem',
                boxShadow: `0 4px 10px ${accentColor}4d`,
              }}
            >
              {String(item.subject_name || '?')
                .charAt(0)
                .toUpperCase()}
            </Box>
            <Typography
              variant="subtitle1"
              fontWeight={700}
              color="text.primary"
              sx={{
                fontSize: '0.925rem',
                lineHeight: 1.25,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                minWidth: 0,
              }}
              title={item.subject_name}
            >
              {item.subject_name}
            </Typography>
          </Box>
          <Chip
            label={`${item.class_code} - ${item.arm_name}`}
            size="small"
            sx={{
              fontWeight: 600,
              fontSize: '11px',
              height: '22px',
              flexShrink: 0,
              backgroundColor: isDark ? theme.palette.background.paper : '#FFFFFF',
              border: '1px solid',
              borderColor: isDark ? 'rgba(255, 255, 255, 0.15)' : '#D0D5DD',
              color: theme.palette.text.primary,
            }}
          />
        </Box>

        {teacherName && (
          <Stack
            direction="row"
            alignItems="center"
            spacing={0.5}
            sx={{ mb: 1, color: 'text.secondary' }}
          >
            <IconUserCircle size={13} />
            <Typography variant="caption" sx={{ fontSize: '0.75rem' }}>
              Taught by <strong>{teacherName}</strong>
            </Typography>
          </Stack>
        )}

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 0.75,
          }}
        >
          <Stack direction="row" alignItems="center" spacing={0.5} sx={{ color: 'text.secondary' }}>
            <IconUsers size={13} />
            <Typography variant="caption" fontWeight={500} sx={{ fontSize: '0.75rem' }}>
              <strong>{learners}</strong> learners
            </Typography>
          </Stack>
          <Chip
            label={statusLabel}
            size="small"
            icon={
              isComplete ? (
                <IconCheck size={12} />
              ) : isStarted ? (
                <IconProgressCheck size={12} />
              ) : undefined
            }
            sx={{
              fontWeight: 600,
              fontSize: '11px',
              height: '22px',
              bgcolor: alpha(statusColor, isDark ? 0.22 : 0.14),
              color: statusColor,
              '& .MuiChip-icon': { color: statusColor },
            }}
          />
        </Box>
      </Box>

      {/* ── Content Section with Progress Bar ───────────────── */}
      <Box sx={{ p: 1.5, flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 1.75 }}>
        <Box>
          <Box
            sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}
          >
            <Typography
              variant="caption"
              fontWeight={600}
              color="text.primary"
              sx={{ fontSize: '0.775rem' }}
            >
              Lesson Note Progress
            </Typography>
            <Typography
              variant="caption"
              fontWeight={700}
              sx={{ fontSize: '0.775rem', color: accentColor }}
            >
              {percent}%
            </Typography>
          </Box>
          <LinearProgress
            variant="determinate"
            value={percent}
            sx={{
              height: 7,
              borderRadius: 4,
              backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : '#E5E7EB',
              '& .MuiLinearProgress-bar': {
                backgroundColor: accentColor,
                borderRadius: 4,
              },
            }}
          />
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', textAlign: 'center', mt: 0.5, fontSize: '0.7rem' }}
          >
            {item.completed_weeks} out of {item.total_weeks} topics generated
          </Typography>
        </Box>

        {/* Generation Status Indicator Banner */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 0.75,
            py: 0.6,
            px: 1,
            borderRadius: '8px',
            backgroundColor: alpha(statusColor, isDark ? 0.18 : 0.12),
            mt: 'auto',
          }}
        >
          <Box
            sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: statusColor, flexShrink: 0 }}
          />
          <Typography
            variant="caption"
            fontWeight={600}
            color="text.primary"
            sx={{ fontSize: '0.725rem' }}
          >
            Generation Status:{' '}
            <Typography
              component="span"
              variant="caption"
              fontWeight={700}
              sx={{ fontSize: '0.725rem', color: statusColor }}
            >
              {statusLabel}
            </Typography>
          </Typography>
        </Box>
      </Box>

      {/* ── Action Footer ──────────────────────────────────── */}
      <Box
        sx={{
          p: 1.25,
          pt: 1,
          borderTop: '1px solid',
          borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F3F4F6',
        }}
      >
        <Button
          fullWidth
          variant="contained"
          size="small"
          startIcon={<IconNotes size={14} />}
          endIcon={<IconExternalLink size={14} />}
          title="Opens this subject's workspace in a new tab"
          onClick={() => onSelect && onSelect(item)}
          sx={{
            fontWeight: 600,
            fontSize: '11px',
            textTransform: 'none',
            py: 0.6,
            borderRadius: '8px',
            color: '#fff',
            backgroundImage: `linear-gradient(135deg, ${accentColor} 0%, ${alpha(accentColor, 0.8)} 100%)`,
            boxShadow: `0 4px 10px ${alpha(accentColor, 0.35)}`,
            '&:hover': {
              backgroundImage: `linear-gradient(135deg, ${accentColor} 0%, ${accentColor} 100%)`,
              boxShadow: `0 6px 14px ${alpha(accentColor, 0.45)}`,
            },
          }}
        >
          Manage Content
        </Button>
      </Box>
    </Paper>
  );
};

// Mirrors SubjectCard's header/progress/banner/footer sections so the
// loading state reserves the same height — a flat `height={140}` rectangle
// collapses then pops to the real ~280px card the instant data arrives.
const SubjectCardSkeleton = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Paper
      elevation={0}
      sx={{
        borderRadius: '16px',
        border: '2px solid',
        borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#e2e8f0',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          p: 1.5,
          borderBottom: '1px solid',
          borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0,0,0,0.06)',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            mb: 1,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0, flexGrow: 1 }}>
            <Skeleton
              variant="rounded"
              width={36}
              height={36}
              sx={{ borderRadius: '10px', flexShrink: 0 }}
            />
            <Skeleton variant="text" width="60%" height={22} />
          </Box>
          <Skeleton
            variant="rounded"
            width={64}
            height={22}
            sx={{ borderRadius: '6px', flexShrink: 0 }}
          />
        </Box>
        <Skeleton variant="text" width="45%" height={16} sx={{ mb: 1 }} />
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Skeleton variant="text" width="30%" height={16} />
          <Skeleton variant="rounded" width={72} height={22} sx={{ borderRadius: '6px' }} />
        </Box>
      </Box>

      <Box sx={{ p: 1.5, flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 1.75 }}>
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
            <Skeleton variant="text" width="50%" height={18} />
            <Skeleton variant="text" width="10%" height={18} />
          </Box>
          <Skeleton variant="rounded" height={7} sx={{ borderRadius: 4 }} />
          <Skeleton variant="text" width="70%" height={16} sx={{ mx: 'auto', mt: 0.5 }} />
        </Box>
        <Skeleton variant="rounded" height={28} sx={{ borderRadius: '8px', mt: 'auto' }} />
      </Box>

      <Box
        sx={{
          p: 1.25,
          pt: 1,
          borderTop: '1px solid',
          borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F3F4F6',
        }}
      >
        <Skeleton variant="rounded" height={32} sx={{ borderRadius: '8px' }} />
      </Box>
    </Paper>
  );
};

const StaffLessonNoteIndex = () => {
  const navigate = useNavigate();
  const notify = useNotification();
  // Deep link: the new tab carries a single opaque token holding the
  // subject/session-term/programme/class ids — no descriptive parameter
  // names in the URL.
  const [searchParams] = useSearchParams();
  const deepLink = useMemo(() => {
    const token = searchParams.get('d');
    if (!token) return null;
    try {
      const parsed = JSON.parse(atob(token.replace(/-/g, '+').replace(/_/g, '/')));
      const subjectId = parsed?.subject_id;
      const sessionTermId = parsed?.session_term_id;
      const progId = parsed?.programme_id;
      const classDesc = parsed?.class_id;
      if (subjectId == null || sessionTermId == null || progId == null || classDesc == null) {
        return null;
      }
      return {
        subjectId: String(subjectId),
        sessionTermId: String(sessionTermId),
        progId: String(progId),
        classDesc: String(classDesc),
        // Display/staff context travels in the token too, so the tab never
        // has to re-resolve the subject row through the teacher-subjects API.
        staffSubjectId: parsed?.staff_subject_id != null ? String(parsed.staff_subject_id) : '',
        subjectName: parsed?.subject_name ?? '',
        className: parsed?.class_name ?? '',
        classCode: parsed?.class_code ?? '',
        armName: parsed?.arm_name ?? '',
      };
    } catch {
      return null;
    }
  }, [searchParams]);
  const isDeepLink = Boolean(deepLink);

  const [sessionTerms, setSessionTerms] = useState([]);
  const [programmes, setProgrammes] = useState([]);
  const [classes, setClasses] = useState([]);

  const [selectedSesTerm, setSelectedSesTerm] = useState('');
  const [selectedSession, setSelectedSession] = useState('');
  const [activeSesTerm, setActiveSesTerm] = useState(null);
  const [selectedProgId, setSelectedProgId] = useState('');
  const [selectedClassDesc, setSelectedClassDesc] = useState('');

  const [loadingTerms, setLoadingTerms] = useState(false);
  const [loadingProgrammes, setLoadingProgrammes] = useState(false);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [loadingSubjects, setLoadingSubjects] = useState(false);

  const [teachingSubjects, setTeachingSubjects] = useState([]);
  const [weeks, setWeeks] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  // Scheme-of-work cascade: weeks → topics → subtopics, each level loaded by
  // its own API call (see loadTopics / loadSubtopics below).
  const [topics, setTopics] = useState([]);
  const [subtopics, setSubtopics] = useState([]);
  const [selectedWeek, setSelectedWeek] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState('');
  const [selectedSubtopic, setSelectedSubtopic] = useState('');
  // The id travels with the name: lesson notes are stored one row per
  // subtopic, so every load/upload has to carry which subtopic is picked.
  const [selectedSubtopicId, setSelectedSubtopicId] = useState('');
  const [loadingWeeks, setLoadingWeeks] = useState(false);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [loadingSubtopics, setLoadingSubtopics] = useState(false);
  const [activeContentTab, setActiveContentTab] = useState(0);

  // Enrich a teacher-subject row with the progress fields the cards expect
  // (shared by the subject list and the deep-link boot).
  const enrichSubjectItem = (item) => {
    const completed = parseInt(item.total_lesson_notes || 0, 10);
    const total = Math.max(parseInt(item.total_topics || 0, 10), 1);
    const percentage = Math.min(Math.round((completed / total) * 100), 100);
    return {
      ...item,
      completed_weeks: completed,
      total_weeks: total,
      lesson_plan_percentage: Number.isFinite(percentage) ? percentage : 0,
    };
  };

  const loadProgrammes = useCallback(
    async (termId) => {
      setLoadingProgrammes(true);
      try {
        const res = await tenantLessonNoteApi.getProgramme({
          filter: { selectedTermId: termId, selectedSesTerm: termId },
        });
        const rows = Array.isArray(res) ? res : [];
        setProgrammes(rows);
        setSelectedProgId((prev) =>
          rows.some((row) => row.id === prev) ? prev : (rows[0]?.id ?? ''),
        );
      } catch (err) {
        notify.error(err?.response?.data?.message || 'Failed to load programmes');
      } finally {
        setLoadingProgrammes(false);
      }
    },
    [notify],
  );

  const loadClasses = useCallback(
    async (termId, progId) => {
      if (!progId) {
        setClasses([]);
        setSelectedClassDesc('');
        return;
      }
      setLoadingClasses(true);
      try {
        const res = await tenantLessonNoteApi.getClasses({
          filter: { progId, selectedSesTerm: termId },
        });
        const rows = Array.isArray(res) ? res : (res?.classes ?? []);
        setClasses(rows);
        setSelectedClassDesc((prev) =>
          rows.some((row) => row.class_description_id === prev)
            ? prev
            : (rows[0]?.class_description_id ?? ''),
        );
      } catch (err) {
        notify.error(err?.response?.data?.message || 'Failed to load classes');
      } finally {
        setLoadingClasses(false);
      }
    },
    [notify],
  );

  const loadTeachingSubjects = useCallback(
    async ({ termId, progId, classDesc }) => {
      if (!termId || !progId || !classDesc) return;
      setLoadingSubjects(true);
      try {
        const res = await tenantLessonNoteApi.getTeacherSubject({
          filters: {
            selectedSesTerm: termId,
            selectedTermId: termId,
            progId,
            classDesc,
          },
        });
        const rows = res?.subjects ?? (Array.isArray(res) ? res : []);
        setTeachingSubjects(rows.map(enrichSubjectItem));
      } catch (err) {
        setTeachingSubjects([]);
        notify.error(err?.response?.data?.message || 'Failed to load teaching subjects');
      } finally {
        setLoadingSubjects(false);
      }
    },
    [notify],
  );

  useEffect(() => {
    if (isDeepLink) return; // new-tab workspace never needs the filter cascade
    const init = async () => {
      setLoadingTerms(true);
      try {
        const res = await fetchSessionTerms();
        const rows = res?.data ?? [];
        setSessionTerms(rows);

        let active = null;
        try {
          const activeRes = await fetchActiveTenantSessionTerm();
          active = activeRes?.data ?? activeRes ?? null;
        } catch {
          active = null;
        }
        setActiveSesTerm(active);

        // Session defaults from the tenant's active session-term (same rule
        // as the Class Register page), falling back to the first session.
        const options = uniqueSessions(rows);
        const defaultSessionId =
          active?.session_id != null && options.some((session) => session.id === active.session_id)
            ? active.session_id
            : (options[0]?.id ?? '');
        if (defaultSessionId) setSelectedSession(defaultSessionId);
      } catch (err) {
        notify.error(err?.response?.data?.message || 'Failed to load session terms');
      } finally {
        setLoadingTerms(false);
      }
    };
    init();
  }, [notify, isDeepLink]);

  // Session → Term cascade, Class Register style: pick the active term when
  // the selected session hosts it, otherwise the first term of the session.
  const sessionFilteredTerms = useMemo(
    () =>
      sessionTerms.filter(
        (row) => String(row.session?.id ?? row.session_id) === String(selectedSession || ''),
      ),
    [sessionTerms, selectedSession],
  );

  const sessionOptions = useMemo(() => uniqueSessions(sessionTerms), [sessionTerms]);

  useEffect(() => {
    if (isDeepLink) return;
    if (!selectedSession || sessionTerms.length === 0) return;
    if (sessionFilteredTerms.length === 0) {
      setSelectedSesTerm('');
      return;
    }
    const activeMatchesSession =
      activeSesTerm?.session_id != null &&
      String(activeSesTerm.session_id) === String(selectedSession);
    const activeMatch = activeMatchesSession
      ? sessionFilteredTerms.find((row) => row.id === activeSesTerm.id)
      : null;
    setSelectedSesTerm(activeMatch?.id ?? sessionFilteredTerms[0]?.id ?? '');
  }, [selectedSession, sessionTerms, sessionFilteredTerms, activeSesTerm, isDeepLink]);

  useEffect(() => {
    if (isDeepLink || !selectedSesTerm) return;
    setSelectedSubject(null);
    setSelectedWeek(null);
    setWeeks([]);
    loadProgrammes(selectedSesTerm);
  }, [selectedSesTerm, loadProgrammes, isDeepLink]);

  useEffect(() => {
    if (isDeepLink || !selectedSesTerm || !selectedProgId) return;
    setSelectedSubject(null);
    setSelectedWeek(null);
    setWeeks([]);
    loadClasses(selectedSesTerm, selectedProgId);
  }, [selectedSesTerm, selectedProgId, loadClasses, isDeepLink]);

  useEffect(() => {
    if (isDeepLink) return;
    loadTeachingSubjects({
      termId: selectedSesTerm,
      progId: selectedProgId,
      classDesc: selectedClassDesc,
    });
  }, [selectedSesTerm, selectedProgId, selectedClassDesc, loadTeachingSubjects, isDeepLink]);

  // Clicking a subject card opens its workspace in a new tab. The context
  // travels as one base64url token so the URL exposes no parameter names.
  const handleOpenSubject = (item) => {
    const payload = {
      subject_id: item.subject_id,
      session_term_id: selectedSesTerm,
      programme_id: selectedProgId,
      class_id: item.class_description_id ?? item.class_id,
      staff_subject_id: item.staff_subject_id,
      subject_name: item.subject_name,
      class_name: item.class_name,
      class_code: item.class_code,
      arm_name: item.arm_name,
    };
    const token = btoa(JSON.stringify(payload))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    window.open(`${SUBJECT_WORKSPACE_PATH}?d=${token}`, '_blank', 'noopener,noreferrer');
  };

  // ── Level 3 of the cascade: subtopics for the picked topic.
  const loadSubtopics = useCallback(
    async (topic) => {
      setLoadingSubtopics(true);
      setSubtopics([]);
      setSelectedSubtopic('');
      setSelectedSubtopicId('');
      try {
        if (!topic?.topic_id) return;
        const res = await tenantLessonNoteApi.getTopicSubtopics({ topic_id: topic.topic_id });
        const rows = Array.isArray(res) ? res : [];
        setSubtopics(rows);
        setSelectedSubtopic(rows[0]?.subtopic_name ?? '');
        setSelectedSubtopicId(rows[0]?.subtopic_id ?? '');
      } catch (err) {
        notify.error(err?.response?.data?.message || 'Failed to load subtopics for this topic');
      } finally {
        setLoadingSubtopics(false);
      }
    },
    [notify],
  );

  // ── Level 2 of the cascade: topics for the picked week (auto-picks the
  // first topic, which cascades into its subtopics).
  const loadTopics = useCallback(
    async (week) => {
      setLoadingTopics(true);
      setTopics([]);
      setSelectedTopic('');
      setSubtopics([]);
      setSelectedSubtopic('');
      setSelectedSubtopicId('');
      try {
        if (!week?.scheme_of_work_id) return;
        const res = await tenantLessonNoteApi.getSchemeWeekTopics({
          scheme_of_work_id: week.scheme_of_work_id,
        });
        const rows = Array.isArray(res) ? res : [];
        setTopics(rows);
        if (rows.length > 0) {
          setSelectedTopic(rows[0].topic_name ?? '');
          await loadSubtopics(rows[0]);
        }
      } catch (err) {
        notify.error(err?.response?.data?.message || 'Failed to load topics for this week');
      } finally {
        setLoadingTopics(false);
      }
    },
    [notify, loadSubtopics],
  );

  // ── Deep-link boot: the new tab carries its whole context in the URL
  // token, so it goes straight to the scheme-weeks endpoint (level 1 of the
  // cascade) — no subject re-lookup.
  useEffect(() => {
    if (!deepLink) return;
    let cancelled = false;

    const boot = async () => {
      setSelectedSesTerm(deepLink.sessionTermId);
      setSelectedProgId(deepLink.progId);
      setSelectedClassDesc(deepLink.classDesc);
      // Subject context is already known from the token — show the header
      // while the scheme weeks load.
      setSelectedSubject(
        enrichSubjectItem({
          subject_id: deepLink.subjectId,
          staff_subject_id: deepLink.staffSubjectId,
          subject_name: deepLink.subjectName,
          class_name: deepLink.className,
          class_code: deepLink.classCode,
          arm_name: deepLink.armName,
          class_description_id: deepLink.classDesc,
        }),
      );
      setLoadingWeeks(true);
      setWeeks([]);
      setSelectedWeek(null);
      setTopics([]);
      setSelectedTopic('');
      setSubtopics([]);
      setSelectedSubtopic('');
      setSelectedSubtopicId('');
      setActiveContentTab(0);
      try {
        const res = await tenantLessonNoteApi.getSchemeWeeks({
          session_term_id: deepLink.sessionTermId,
          subject_id: deepLink.subjectId,
          prog_id: deepLink.progId,
          class_description_id: deepLink.classDesc,
        });
        if (cancelled) return;
        const rows = Array.isArray(res) ? res : [];
        setWeeks(rows);
        if (rows.length > 0) {
          const firstWeek = rows[0];
          setSelectedWeek(firstWeek);
          await loadTopics(firstWeek); // cascades into the first subtopic
        }
      } catch (err) {
        if (!cancelled) {
          notify.error(err?.response?.data?.message || 'Failed to load the scheme of work weeks');
        }
      } finally {
        if (!cancelled) setLoadingWeeks(false);
      }
    };

    boot();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deepLink]);

  const handleWeekChange = (weekId) => {
    const week = weeks.find((row) => String(row.week_id) === String(weekId));
    setSelectedWeek(week || null);
    loadTopics(week ?? null);
  };

  const handleTopicChange = (topicName) => {
    setSelectedTopic(topicName);
    const topic = topics.find((row) => row.topic_name === topicName);
    loadSubtopics(topic ?? null);
  };

  const schemeOfWorkId = selectedWeek?.scheme_of_work_id ?? null;

  // Context handed to the embedded Lesson Plan / Note / Video editors —
  // rebuilt whenever the week, topic or subtopic changes.
  const editorContext = useMemo(() => {
    if (!selectedSubject || !schemeOfWorkId) return null;
    return {
      schemeOfWorkId: String(schemeOfWorkId),
      staffSubjectId: String(selectedSubject.staff_subject_id ?? ''),
      subjectId: String(selectedSubject.subject_id ?? ''),
      subjectName: String(selectedSubject.subject_name ?? ''),
      classCode: String(selectedSubject.class_code ?? ''),
      className: String(selectedSubject.class_name ?? ''),
      armName: String(selectedSubject.arm_name ?? ''),
      classArmId: String(selectedSubject.class_description_id ?? selectedSubject.class_id ?? ''),
      progId: String(selectedProgId ?? ''),
      sessionTermId: String(selectedSesTerm ?? ''),
      weekName: String(selectedWeek?.week_name ?? ''),
      topic: String(selectedTopic ?? ''),
      subtopic: String(selectedSubtopic ?? ''),
      subTopicsId: String(selectedSubtopicId ?? ''),
    };
  }, [
    selectedSubject,
    schemeOfWorkId,
    selectedProgId,
    selectedSesTerm,
    selectedWeek,
    selectedTopic,
    selectedSubtopic,
    selectedSubtopicId,
  ]);

  const filtersReady = selectedSesTerm && selectedProgId && selectedClassDesc;

  // ── Workspace intelligence — a quick read on coverage across every
  // subject the current filters return, before picking one to work on.
  const workspaceStats = useMemo(() => {
    const totalSubjects = teachingSubjects.length;
    const totalLearners = teachingSubjects.reduce(
      (sum, s) => sum + (s.registered_students || 0),
      0,
    );
    const completed = teachingSubjects.filter((s) => (s.lesson_plan_percentage ?? 0) >= 100).length;
    const notStarted = teachingSubjects.filter((s) => (s.lesson_plan_percentage ?? 0) === 0).length;
    const avgCoverage = totalSubjects
      ? Math.round(
          teachingSubjects.reduce((sum, s) => sum + (s.lesson_plan_percentage ?? 0), 0) /
            totalSubjects,
        )
      : 0;
    return { totalSubjects, totalLearners, completed, notStarted, avgCoverage };
  }, [teachingSubjects]);
  return (
    <PageContainer
      title="Lesson Notes"
      description="Create and manage lesson notes, plans and videos"
    >
      <Breadcrumb title="Teaching Resources" items={BCrumb} />

      {/* ── Workspace intelligence — coverage across the filtered subjects ── */}
      {!isDeepLink && !selectedSubject && (
        <Grid container spacing={2} sx={{ mb: 2.5 }}>
          <Grid size={{ xs: 12, sm: 6, lg: 2.4 }}>
            <StatCard
              count={workspaceStats.totalSubjects}
              label="Teaching Subjects"
              subtitle="In this filter"
              icon={IconNotes}
              colorIndex={0}
              loading={loadingSubjects}
              reserveProgressRow={false}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 2.4 }}>
            <StatCard
              count={workspaceStats.totalLearners}
              label="Registered Learners"
              subtitle="Across these subjects"
              icon={IconUsers}
              colorIndex={1}
              loading={loadingSubjects}
              reserveProgressRow={false}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 2.4 }}>
            <StatCard
              count={`${workspaceStats.avgCoverage}%`}
              label="Average Coverage"
              subtitle="Lesson notes generated"
              icon={IconGauge}
              colorIndex={2}
              loading={loadingSubjects}
              reserveProgressRow={false}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 2.4 }}>
            <StatCard
              count={workspaceStats.completed}
              label="Fully Covered"
              subtitle="100% of topics logged"
              icon={IconCheck}
              colorIndex={3}
              loading={loadingSubjects}
              reserveProgressRow={false}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 2.4 }}>
            <StatCard
              count={workspaceStats.notStarted}
              label="Needs Attention"
              subtitle="No content started yet"
              icon={IconAlertTriangle}
              colorIndex={4}
              loading={loadingSubjects}
              reserveProgressRow={false}
            />
          </Grid>
        </Grid>
      )}

      {/* ── Filters + Content Card ───────────────────────────────────── */}
      <Card
        variant="outlined"
        sx={{
          borderRadius: '14px',
          border: '2px solid',
          borderColor: (theme) =>
            theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.12)' : '#E5E7EB',
          boxShadow: (theme) =>
            theme.palette.mode === 'dark'
              ? '0 6px 20px rgba(0,0,0,0.45)'
              : '0 6px 20px rgba(15,23,42,0.08)',
        }}
      >
        {/* ── Card header: filters + Fetch + Back to subjects ────────── */}
        {(!isDeepLink || selectedSubject) && (
          <Box
            sx={{
              px: 2.5,
              py: 2,
              borderBottom: 1,
              borderColor: 'divider',
              bgcolor: (theme) =>
                theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
            }}
          >
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={2}
              alignItems={{ xs: 'stretch', md: 'center' }}
            >
              {/* Subject-list filters (only while browsing subjects) */}
              {!isDeepLink && !selectedSubject && (
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Grid container spacing={2} alignItems="center">
                    <Grid size={{ xs: 12, sm: 6, md: 1.5 }}>
                      <TextField
                        select
                        fullWidth
                        size="small"
                        label="Session"
                        value={selectedSession}
                        onChange={(e) => {
                          setSelectedSession(e.target.value);
                          setSelectedProgId('');
                          setSelectedClassDesc('');
                        }}
                        disabled={loadingTerms}
                      >
                        {sessionOptions.map((session) => (
                          <MenuItem key={session.id} value={session.id}>
                            {session.name}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 1.6 }}>
                      <TextField
                        select
                        fullWidth
                        size="small"
                        label="Term"
                        value={selectedSesTerm}
                        onChange={(e) => {
                          setSelectedSesTerm(e.target.value);
                          setSelectedProgId('');
                          setSelectedClassDesc('');
                        }}
                        disabled={loadingTerms || sessionFilteredTerms.length === 0}
                      >
                        {sessionFilteredTerms.map((term) => (
                          <MenuItem key={term.id} value={term.id}>
                            {term.term?.term_name || term.term_name || 'Term'}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 2.2 }}>
                      <TextField
                        select
                        fullWidth
                        size="small"
                        label="Programme"
                        value={selectedProgId}
                        onChange={(e) => {
                          setSelectedProgId(e.target.value);
                          setSelectedClassDesc('');
                        }}
                        disabled={loadingProgrammes || !selectedSesTerm}
                      >
                        {programmes.map((programme) => (
                          <MenuItem key={programme.id} value={programme.id}>
                            {programme.programme_name || programme.prog_name}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
                      <TextField
                        select
                        fullWidth
                        size="small"
                        label="Class"
                        value={selectedClassDesc}
                        onChange={(e) => setSelectedClassDesc(e.target.value)}
                        disabled={loadingClasses || !selectedProgId}
                      >
                        {classes.map((cls) => (
                          <MenuItem key={cls.class_description_id} value={cls.class_description_id}>
                            {cls.class_name} {cls.arm_name ? `- ${cls.arm_name}` : ''}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                  </Grid>
                </Box>
              )}

              {/* Class / Arm / Week / Topic / Subtopic filters (only inside a subject) —
                  Class/Arm are read-only here: they're fixed by which subject
                  card the teacher opened, not re-selectable mid-workspace, but
                  showing them stops a teacher from assuming they're still on a
                  different class/arm than the one content is actually scoped to. */}
              {selectedSubject && (
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Grid container spacing={2} alignItems="center">
                    <Grid size={{ xs: 6, md: 1.5 }}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Class"
                        value={selectedSubject.class_code || ''}
                        slotProps={{ input: { readOnly: true } }}
                        disabled
                      />
                    </Grid>
                    <Grid size={{ xs: 6, md: 1.5 }}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Arm"
                        value={selectedSubject.arm_name || ''}
                        slotProps={{ input: { readOnly: true } }}
                        disabled
                      />
                    </Grid>
                    <Grid size={{ xs: 12, md: 3 }}>
                      <TextField
                        select
                        fullWidth
                        size="small"
                        label="Week"
                        value={selectedWeek?.week_id ?? ''}
                        onChange={(e) => handleWeekChange(e.target.value)}
                        disabled={loadingWeeks || weeks.length === 0}
                      >
                        {weeks.map((week) => (
                          <MenuItem key={week.week_id} value={week.week_id}>
                            {week.week_name}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, md: 3 }}>
                      <TextField
                        select
                        fullWidth
                        size="small"
                        label="Topic"
                        value={selectedTopic}
                        onChange={(e) => handleTopicChange(e.target.value)}
                        disabled={loadingTopics || topics.length === 0}
                      >
                        {topics.map((topic) => (
                          <MenuItem key={topic.topic_id} value={topic.topic_name}>
                            {topic.topic_name}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, md: 3 }}>
                      <TextField
                        select
                        fullWidth
                        size="small"
                        label="Subtopic"
                        value={selectedSubtopic}
                        onChange={(e) => {
                          setSelectedSubtopic(e.target.value);
                          setSelectedSubtopicId(
                            subtopics.find((row) => row.subtopic_name === e.target.value)
                              ?.subtopic_id ?? '',
                          );
                        }}
                        disabled={loadingSubtopics || subtopics.length === 0}
                      >
                        {subtopics.map((subtopic) => (
                          <MenuItem key={subtopic.subtopic_id} value={subtopic.subtopic_name}>
                            {subtopic.subtopic_name}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                  </Grid>
                </Box>
              )}

              <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0 }}>
                {!isDeepLink && !selectedSubject && (
                  <Button
                    variant="contained"
                    sx={{ height: 40, px: 3 }}
                    disabled={!filtersReady || loadingSubjects}
                    onClick={() =>
                      loadTeachingSubjects({
                        termId: selectedSesTerm,
                        progId: selectedProgId,
                        classDesc: selectedClassDesc,
                      })
                    }
                  >
                    {loadingSubjects ? <CircularProgress size={18} color="inherit" /> : 'Fetch'}
                  </Button>
                )}
                {selectedSubject && (
                  <Button
                    startIcon={<IconArrowLeft size={16} />}
                    onClick={() =>
                      isDeepLink ? navigate(SUBJECT_WORKSPACE_PATH) : setSelectedSubject(null)
                    }
                    sx={{ height: 40 }}
                  >
                    Back to subjects
                  </Button>
                )}
              </Stack>
            </Stack>
          </Box>
        )}

        <CardContent>
          {!isDeepLink && !selectedSubject && (
            <>
              {loadingSubjects ? (
                <Grid container spacing={2}>
                  {Array.from({ length: 8 }, (_, item) => (
                    <Grid key={item} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                      <SubjectCardSkeleton />
                    </Grid>
                  ))}
                </Grid>
              ) : teachingSubjects.length === 0 ? (
                <Alert severity="info">
                  {filtersReady
                    ? 'No teaching resources found. Try changing the term, programme, class, teacher or subject filters.'
                    : 'Select a term, programme and class to see your teaching subjects.'}
                </Alert>
              ) : (
                <Grid container spacing={2}>
                  {teachingSubjects.map((item) => (
                    <Grid
                      key={`${item.subject_id}-${item.class_description_id || item.class_id}`}
                      size={{ xs: 12, sm: 6, md: 4, lg: 3 }}
                    >
                      <SubjectCard item={item} onSelect={handleOpenSubject} />
                    </Grid>
                  ))}
                </Grid>
              )}
            </>
          )}

          {/* First frame of a deep-link tab, before the boot effect seeds the
          subject from its token. */}
          {isDeepLink && !selectedSubject && (
            <Stack spacing={1}>
              <Skeleton variant="rounded" height={40} />
              <Skeleton variant="rounded" height={140} />
            </Stack>
          )}

          {selectedSubject && (
            <>
              {loadingWeeks && (
                <Stack spacing={1} mt={1}>
                  <Skeleton variant="rounded" height={40} />
                  <Skeleton variant="rounded" height={120} />
                </Stack>
              )}

              {!loadingWeeks && weeks.length === 0 && (
                <Alert severity="info" sx={{ mt: 1 }}>
                  No scheme of work weeks found for this subject, class and term.
                </Alert>
              )}

              {!loadingWeeks && schemeOfWorkId && editorContext && (
                <Box>
                  <Tabs
                    value={activeContentTab}
                    onChange={(_, value) => setActiveContentTab(value)}
                    sx={{
                      mb: 2.5,
                      borderBottom: 1,
                      borderColor: 'divider',
                      '& .MuiTab-root': { fontWeight: 600, textTransform: 'none', minHeight: 48 },
                    }}
                  >
                    {CONTENT_TABS.map((tab, index) => (
                      <Tab
                        key={tab.key}
                        value={index}
                        label={tab.label}
                        icon={<tab.Icon size={17} />}
                        iconPosition="start"
                      />
                    ))}
                  </Tabs>

                  {/* Remount on selection change so unsaved edits never end up
                    saved against a different week/topic. */}
                  {activeContentTab === 0 && (
                    <LessonContentTab
                      key={`plan-${editorContext.schemeOfWorkId}-${editorContext.subTopicsId}`}
                      type="plan"
                      context={editorContext}
                    />
                  )}
                  {activeContentTab === 1 && (
                    <LessonContentTab
                      key={`note-${editorContext.schemeOfWorkId}-${editorContext.subTopicsId}`}
                      type="note"
                      context={editorContext}
                    />
                  )}
                  {activeContentTab === 2 && (
                    <LessonContentTab
                      key={`video-${editorContext.schemeOfWorkId}-${editorContext.subTopicsId}`}
                      type="video"
                      context={editorContext}
                    />
                  )}
                  {/* Activity / Assessment / Ai Chat tabs disabled on request (not ready yet).
                  {activeContentTab === 3 && (
                    <LessonContentTab
                      key={`activity-${editorContext.schemeOfWorkId}-${editorContext.subTopicsId}`}
                      type="activity"
                      context={editorContext}
                    />
                  )}
                  {activeContentTab === 4 && (
                    <LessonContentTab
                      key={`assessment-${editorContext.schemeOfWorkId}-${editorContext.subTopicsId}`}
                      type="assessment"
                      context={editorContext}
                    />
                  )}
                  {activeContentTab === 5 && (
                    <AiChatTab
                      key={`chat-${editorContext.schemeOfWorkId}-${editorContext.subTopicsId}`}
                      context={editorContext}
                    />
                  )}
                  */}
                </Box>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </PageContainer>
  );
};

export default StaffLessonNoteIndex;
