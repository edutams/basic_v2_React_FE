import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Checkbox,
  FormControlLabel,
  Alert,
  Pagination,
  Skeleton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
  useTheme,
} from '@mui/material';
import {
  IconCalendar,
  IconListCheck,
  IconUsers,
  IconUserCheck,
  IconSearch,
  IconWand,
  IconCopy,
  IconClipboardText,
  IconSpeakerphone,
  IconSend,
  IconEye,
  IconPrinter,
  IconDownload,
  IconCircleCheck,
  IconTrophy,
  IconArrowUp,
  IconArrowDown,
  IconMinus,
  IconBulb,
  IconPlus,
  IconDeviceFloppy,
} from '@tabler/icons';
import { IconSparkles } from '@tabler/icons-react';
import ParentCard from '@/components/shared/ParentCard';
import StatCard from '@/components/shared/StatCard';
import ConfirmationDialog from '@/components/shared/ConfirmationDialog';
import TermMigrationModal from '@/components/shared/term-migration/TermMigrationModal';
import InsightsCard from '@/pages/tenant/finance/reports/components/InsightsCard';
import { useNotification } from 'src/hooks/useNotification';
import { fetchActiveTenantSessionTerm } from '@/api/tenant/session-term/sessionTermApi';
import { migrateWeeklyPlans } from '@/api/tenant/term-migration/termMigrationApi';
import {
  fetchTermPlan,
  fetchTermPlanInsights,
  fetchAutoFillPreview,
  autoFillRoster,
  resetTermPlan,
  sendAllSchedules,
  downloadTermPlanPdf,
  deleteWeekPlan,
  previewSchedule,
  postWeekPlan,
  updateWeekPlan,
} from '@/api/tenant/term-weeks/weekApi';
import staffApi from '@/api/tenant/staffs/staffApi';
import WeekPlanRow from './WeekPlanRow';

// How long a row can sit dirty with no further edits before the backstop
// auto-save kicks in — the CEO's ask was "if the user forgets to click
// Save, the system itself should save it", not "save on every keystroke"
// (that's exactly what this whole rework replaces), so this is deliberately
// a real pause, not a debounce.
const AUTO_SAVE_IDLE_MS = 45_000;

const draftFromWeek = (week) => ({
  title: week.plan?.title || '',
  key_activities: week.plan?.key_activities?.length ? week.plan.key_activities : [],
  coordinator_id: week.plan?.coordinator?.id || '',
  roster_user_ids: week.plan?.roster_staff?.map((s) => s.id) || [],
});

const draftsEqual = (a, b) => {
  if (!a || !b) return a === b;
  if (a.title !== b.title) return false;
  if (a.coordinator_id !== b.coordinator_id) return false;
  const aAct = a.key_activities || [];
  const bAct = b.key_activities || [];
  if (aAct.length !== bAct.length || aAct.some((v, i) => v !== bAct[i])) return false;
  const aRoster = [...(a.roster_user_ids || [])].sort();
  const bRoster = [...(b.roster_user_ids || [])].sort();
  return aRoster.length === bRoster.length && aRoster.every((v, i) => v === bRoster[i]);
};

const ROWS_PER_PAGE_OPTIONS = [5, 10, 13];

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const formatDateRange = (start, end) => {
  const fmt = (iso) => {
    if (!iso) return 'N/A';
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
    });
  };
  return `${fmt(start)} – ${fmt(end)}`;
};

const weekShortLabel = (weekName) => (weekName || '').replace(/^Week\s*/i, 'W');

const CHANGE_META = (change) => {
  if (change > 0) {
    return { Icon: IconArrowUp, color: '#16A34A', label: `+${change}` };
  }
  if (change < 0) {
    return { Icon: IconArrowDown, color: '#DC2626', label: `${change}` };
  }
  return { Icon: IconMinus, color: '#6B7280', label: '0' };
};

const TopStaffCard = ({ topStaff, loading }) => {
  return (
    <ParentCard
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconSparkles size={18} color="#7C3AED" />
          <Typography sx={{ fontWeight: 700, fontSize: 15.5 }}>Intelligent Insight</Typography>
          <Chip
            icon={<IconSparkles size={12} />}
            label="AI"
            size="small"
            sx={{
              height: 20,
              fontSize: 10.5,
              fontWeight: 700,
              bgcolor: '#F3E8FF',
              color: '#7C3AED',
              '& .MuiChip-icon': { color: '#7C3AED', ml: '6px' },
            }}
          />
        </Box>
      }
      sx={{
        '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 },
        '& .MuiCardContent-root': { p: 2, pt: 1, '&:last-child': { pb: 1.5 } },
      }}
    >
      <Typography sx={{ fontWeight: 700, fontSize: 13.5, mb: 0.25 }}>Top 5 Staff in Weekly Roster</Typography>
      <Typography sx={{ fontSize: 11.5, color: 'text.secondary', mb: 1.25 }}>
        Roster frequency compared with previous term.
      </Typography>
      {loading ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} variant="text" height={20} />
          ))}
        </Box>
      ) : !topStaff?.length ? (
        <Typography sx={{ fontSize: 12, color: 'text.disabled' }}>
          No staff have been assigned to a week yet.
        </Typography>
      ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, fontSize: 11.5, px: 0.5 }}>#</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 11.5, px: 0.5 }}>Staff Name</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 11.5, px: 0.5 }} align="center">
                  This Term
                </TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 11.5, px: 0.5 }} align="center">
                  Previous
                </TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: 11.5, px: 0.5 }} align="center">
                  Change
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {topStaff.map((staff, idx) => {
                const { Icon, color, label } = CHANGE_META(staff.change);
                return (
                  <TableRow key={staff.user_id}>
                    <TableCell sx={{ px: 0.5, fontSize: 12 }}>
                      {idx === 0 ? <IconTrophy size={15} color="#D97706" /> : idx + 1}
                    </TableCell>
                    <TableCell sx={{ px: 0.5, fontSize: 12, fontWeight: 600 }}>{staff.name}</TableCell>
                    <TableCell sx={{ px: 0.5, fontSize: 12 }} align="center">
                      {staff.this_term} week{staff.this_term === 1 ? '' : 's'}
                    </TableCell>
                    <TableCell sx={{ px: 0.5, fontSize: 12, color: 'text.secondary' }} align="center">
                      {staff.previous_term} week{staff.previous_term === 1 ? '' : 's'}
                    </TableCell>
                    <TableCell sx={{ px: 0.5 }} align="center">
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.25, color }}>
                        <Icon size={13} />
                        <Typography sx={{ fontSize: 11.5, fontWeight: 700, color }}>{label}</Typography>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </ParentCard>
  );
};

const AISuggestionsCard = ({ suggestions, loading }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  return (
    <ParentCard
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconBulb size={18} color="#D97706" />
          <Typography sx={{ fontWeight: 700, fontSize: 15.5 }}>AI Suggestions (Specific to This Term)</Typography>
        </Box>
      }
      sx={{
        '& .MuiCardHeader-root': { pb: 0.5, pt: 1.75, px: 2 },
        '& .MuiCardContent-root': { p: 1.5, '&:last-child': { pb: 1.5 } },
      }}
    >
      {loading ? (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, p: 0.5 }}>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} variant="text" height={20} />
          ))}
        </Box>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {(suggestions || []).map((item, idx) => (
            <Box key={item.title} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.25, p: 0.5 }}>
              <Box
                sx={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  bgcolor: isDark ? 'rgba(124,58,237,0.2)' : '#F3E8FF',
                  color: '#7C3AED',
                  fontSize: 11.5,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  mt: 0.1,
                }}
              >
                {idx + 1}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontWeight: 700, fontSize: 12.5 }}>{item.title}</Typography>
                <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{item.description}</Typography>
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </ParentCard>
  );
};

const WeeklyActivityRoster = ({ highlightWeekTermId = null }) => {
  const theme = useTheme();
  const notify = useNotification();
  const isDark = theme.palette.mode === 'dark';

  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(true);
  const [firstPlanLoad, setFirstPlanLoad] = useState(true);
  const [sessionTerm, setSessionTerm] = useState(null);
  const [weeks, setWeeks] = useState([]);
  // The week to land on + highlight when deep-linked in (e.g. from the
  // dashboard's "Nothing posted for this week yet" prompt) — resolved to a
  // page number below, then faded out a few seconds after the row renders.
  const [highlightedWeekTermId, setHighlightedWeekTermId] = useState(highlightWeekTermId);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState(null);
  const [staffOptions, setStaffOptions] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [notifyEmail, setNotifyEmail] = useState(true);
  const [notifyInApp, setNotifyInApp] = useState(true);
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [migrateOpen, setMigrateOpen] = useState(false);

  // Local-draft + shared-Save-button state. `drafts`/`savedSnapshots` are
  // both keyed by week_term_id (`wk_id`) and span the WHOLE term, not just
  // the page currently in view — a week scrolled off-page by pagination
  // (or affected by Auto-Fill without ever being fetched on this page)
  // must not silently lose its unsaved/pending state.
  const [drafts, setDrafts] = useState({});
  const [savedSnapshots, setSavedSnapshots] = useState({});
  const [planIds, setPlanIds] = useState({});
  const [savingAll, setSavingAll] = useState(false);
  const [autoFillPreviewOpen, setAutoFillPreviewOpen] = useState(false);
  const [autoFillPreviewData, setAutoFillPreviewData] = useState(null);
  const [autoFillBusy, setAutoFillBusy] = useState(false);
  const [emailPreviewHtml, setEmailPreviewHtml] = useState(null);
  const idleTimerRef = useRef(null);

  // Mirrors `savedSnapshots` without `seedDrafts` needing to depend on it
  // directly. seedDrafts itself calls setSavedSnapshots, so depending on
  // `savedSnapshots` would change seedDrafts's identity every time it runs
  // — which changes loadTermPlan's identity (it depends on seedDrafts) —
  // which re-fires the fetch effect (it depends on loadTermPlan) — which
  // calls seedDrafts again, forever. Reading through a ref instead keeps
  // seedDrafts referentially stable across the whole component's lifetime.
  const savedSnapshotsRef = useRef(savedSnapshots);
  useEffect(() => {
    savedSnapshotsRef.current = savedSnapshots;
  }, [savedSnapshots]);

  const dirtyKeys = Object.keys(drafts).filter((wkId) => !draftsEqual(drafts[wkId], savedSnapshots[wkId]));
  const dirtyCount = dirtyKeys.length;

  // Seeds drafts/snapshots for newly-fetched weeks WITHOUT clobbering a row
  // the user already has unsaved edits in — a refetch (search, pagination,
  // or just a background insights reload) must never silently discard
  // in-progress work.
  const seedDrafts = useCallback((weeksToSeed) => {
    setSavedSnapshots((prevSnapshots) => {
      const next = { ...prevSnapshots };
      weeksToSeed.forEach((week) => {
        next[week.wk_id] = draftFromWeek(week);
      });
      return next;
    });
    setDrafts((prevDrafts) => {
      const next = { ...prevDrafts };
      weeksToSeed.forEach((week) => {
        const existing = prevDrafts[week.wk_id];
        const existingSnapshot = savedSnapshotsRef.current[week.wk_id];
        const isDirtyLocally = existing && !draftsEqual(existing, existingSnapshot);
        if (!isDirtyLocally) {
          next[week.wk_id] = draftFromWeek(week);
        }
      });
      return next;
    });
    setPlanIds((prev) => {
      const next = { ...prev };
      weeksToSeed.forEach((week) => {
        next[week.wk_id] = week.plan?.id || null;
      });
      return next;
    });
  }, []);

  const handleDraftChange = useCallback((wkId, patch) => {
    setDrafts((prev) => ({ ...prev, [wkId]: { ...(prev[wkId] || draftFromWeek({ plan: null })), ...patch } }));
  }, []);

  const saveRow = useCallback(
    async (wkId) => {
      const draft = drafts[wkId];
      if (!draft?.title?.trim()) return { wkId, ok: false, skipped: true };
      const payload = {
        title: draft.title.trim(),
        key_activities: (draft.key_activities || []).map((a) => a.trim()).filter(Boolean),
        coordinator_id: draft.coordinator_id || null,
        roster_user_ids: draft.roster_user_ids || [],
      };
      try {
        const existingPlanId = planIds[wkId];
        const response = existingPlanId ? await updateWeekPlan(existingPlanId, payload) : await postWeekPlan(wkId, payload);
        return { wkId, ok: true, data: response.data };
      } catch (error) {
        return { wkId, ok: false, message: error?.response?.data?.message };
      }
    },
    [drafts, planIds],
  );

  const saveAllDirty = useCallback(
    async ({ auto = false } = {}) => {
      const keys = Object.keys(drafts).filter((wkId) => !draftsEqual(drafts[wkId], savedSnapshots[wkId]));
      if (keys.length === 0) return;

      setSavingAll(true);
      const results = await Promise.all(keys.map((wkId) => saveRow(wkId)));
      setSavingAll(false);

      const succeeded = results.filter((r) => r.ok);
      const failed = results.filter((r) => !r.ok && !r.skipped);

      if (succeeded.length) {
        setSavedSnapshots((prev) => {
          const next = { ...prev };
          succeeded.forEach((r) => {
            next[r.wkId] = { ...drafts[r.wkId] };
          });
          return next;
        });
        setPlanIds((prev) => {
          const next = { ...prev };
          succeeded.forEach((r) => {
            if (r.data?.id) next[r.wkId] = r.data.id;
          });
          return next;
        });
      }

      if (succeeded.length) {
        notify.success(
          auto
            ? `${succeeded.length} week(s) were auto-saved for you — you didn't click Save in time.`
            : `Saved ${succeeded.length} week(s).`,
          auto ? 'Auto-Saved' : 'Saved',
        );
      }
      if (failed.length) {
        notify.error(`Could not save ${failed.length} week(s) — they're still marked unsaved. Please try again.`);
      }

      if (succeeded.length) refetch();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [drafts, savedSnapshots, saveRow, notify],
  );

  // Always-current ref to saveAllDirty — the visibility/unmount effect
  // below only attaches its listener/cleanup once, so without this it
  // would close over a stale version bound to whatever `drafts` looked
  // like at mount time instead of whatever's actually dirty right now.
  const saveAllDirtyRef = useRef(saveAllDirty);
  useEffect(() => {
    saveAllDirtyRef.current = saveAllDirty;
  }, [saveAllDirty]);

  // Backstop #1: idle timer. Resets on every draft change; after
  // AUTO_SAVE_IDLE_MS of no further edits while dirty rows exist, saves
  // them automatically so a forgotten Save click doesn't lose work.
  useEffect(() => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (dirtyCount === 0) return undefined;
    idleTimerRef.current = setTimeout(() => {
      saveAllDirtyRef.current({ auto: true });
    }, AUTO_SAVE_IDLE_MS);
    return () => clearTimeout(idleTimerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drafts, savedSnapshots]);

  // Backstop #2: tab hidden or navigating away from this page entirely —
  // best-effort save of whatever's dirty at that moment.
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') saveAllDirtyRef.current({ auto: true });
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      saveAllDirtyRef.current({ auto: true });
    };
  }, []);

  // Debounce the search box — the backend is only ever hit 400ms after the
  // user stops typing, and always does the matching itself (title /
  // coordinator / roster staff name), never the frontend.
  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [sessionTermRes, staffRes] = await Promise.all([
          fetchActiveTenantSessionTerm(),
          staffApi.getOptions(),
        ]);
        const activeSessionTerm = sessionTermRes?.status ? sessionTermRes.data : null;
        setSessionTerm(activeSessionTerm);
        setStaffOptions(staffRes?.status ? staffRes.data : []);
      } catch (error) {
        notify.error('Could not load the term plan. Please try again.');
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadTermPlan = useCallback(
    (sessionTermId, params) =>
      fetchTermPlan(sessionTermId, params)
        .then((res) => {
          const fetchedWeeks = res?.status ? res.data : [];
          setWeeks(fetchedWeeks);
          setTotal(res?.total || 0);
          setStats(res?.stats || null);
          seedDrafts(fetchedWeeks);
        })
        .catch(() => notify.error('Could not load the term plan. Please try again.')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [seedDrafts],
  );

  useEffect(() => {
    if (!sessionTerm?.id) return undefined;
    let active = true;
    setTableLoading(true);
    loadTermPlan(sessionTerm.id, { search: debouncedSearch, page, perPage: rowsPerPage }).finally(() => {
      if (!active) return;
      setTableLoading(false);
      setFirstPlanLoad(false);
    });
    return () => {
      active = false;
    };
  }, [sessionTerm?.id, debouncedSearch, page, rowsPerPage, loadTermPlan]);

  // Deep-linked in with a target week (see the `highlightWeekTermId` prop):
  // look it up in the full, unpaginated term plan to find which page it
  // falls on given the current page size, then jump there. Ignores any
  // search filter already in place — a highlighted deep link should always
  // win over a stale search box.
  useEffect(() => {
    if (!sessionTerm?.id || !highlightWeekTermId) return undefined;
    let active = true;
    fetchTermPlan(sessionTerm.id, { perPage: 100 })
      .then((res) => {
        if (!active || !res?.status) return;
        const index = (res.data || []).findIndex((w) => w.wk_id === highlightWeekTermId);
        if (index === -1) return;
        setPage(Math.ceil((index + 1) / rowsPerPage));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
    // Only ever needs to resolve once per deep link, not on every
    // rowsPerPage/search change the user makes afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionTerm?.id, highlightWeekTermId]);

  // Once the target week's row is actually on the page, scroll it into view
  // and fade the highlight out after a few seconds rather than leaving it
  // on indefinitely.
  useEffect(() => {
    if (!highlightedWeekTermId) return undefined;
    if (!weeks.some((w) => w.wk_id === highlightedWeekTermId)) return undefined;
    document
      .getElementById(`week-row-${highlightedWeekTermId}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const timer = setTimeout(() => setHighlightedWeekTermId(null), 6000);
    return () => clearTimeout(timer);
  }, [weeks, highlightedWeekTermId]);

  const [insightsLoading, setInsightsLoading] = useState(true);
  const [topStaff, setTopStaff] = useState([]);
  const [keyInsights, setKeyInsights] = useState([]);
  const [suggestions, setSuggestions] = useState([]);

  const loadInsights = useCallback(
    (sessionTermId) =>
      fetchTermPlanInsights(sessionTermId)
        .then((res) => {
          setTopStaff(res?.top_staff || []);
          setKeyInsights(res?.key_insights || []);
          setSuggestions(res?.suggestions || []);
        })
        .catch(() => {}),
    [],
  );

  useEffect(() => {
    if (!sessionTerm?.id) return undefined;
    let active = true;
    setInsightsLoading(true);
    loadInsights(sessionTerm.id).finally(() => active && setInsightsLoading(false));
    return () => {
      active = false;
    };
  }, [sessionTerm?.id, loadInsights]);

  const refetch = () => {
    if (!sessionTerm?.id) return;
    loadTermPlan(sessionTerm.id, { search: debouncedSearch, page, perPage: rowsPerPage });
    loadInsights(sessionTerm.id);
  };

  const pageCount = Math.max(1, Math.ceil(total / rowsPerPage));

  const runConfirmedAction = () => {
    if (!confirmAction || !sessionTerm?.id) return;
    const { type, activityId } = confirmAction;

    setActionBusy(true);
    const request = type === 'sendSchedule' ? sendAllSchedules(sessionTerm.id)
      : type === 'deletePlan' ? deleteWeekPlan(activityId)
        : resetTermPlan(sessionTerm.id);

    request
      .then((res) => {
        notify.success(res?.message || 'Done.');
        if (type === 'reset') {
          // Every plan term-wide is gone — drop every local draft rather
          // than letting a stale (now-nonexistent) one linger for a week
          // that isn't even on the current page.
          setDrafts({});
          setSavedSnapshots({});
          setPlanIds({});
        }
        refetch();
      })
      .catch((error) => {
        notify.error(error.response?.data?.message || 'Something went wrong. Please try again.');
      })
      .finally(() => setActionBusy(false));
  };

  const openAutoFillPreview = async () => {
    if (!sessionTerm?.id) return;
    setAutoFillBusy(true);
    try {
      // Seed drafts/snapshots for every week in the term (not just this
      // page) before showing the preview — Auto-Fill itself operates
      // term-wide, and a proposal for a week nobody's visited yet still
      // needs a correct title/activities baseline to merge into, not an
      // incomplete payload.
      const fullPlan = await fetchTermPlan(sessionTerm.id, { perPage: 100 });
      seedDrafts(fullPlan?.status ? fullPlan.data : []);

      const preview = await fetchAutoFillPreview(sessionTerm.id);
      setAutoFillPreviewData(preview);
      setAutoFillPreviewOpen(true);
    } catch (error) {
      notify.error('Could not load the Auto-Fill preview. Please try again.');
    } finally {
      setAutoFillBusy(false);
    }
  };

  const confirmAutoFill = async () => {
    if (!sessionTerm?.id) return;
    setAutoFillBusy(true);
    try {
      const res = await autoFillRoster(sessionTerm.id);
      const proposals = res?.proposals || [];

      if (proposals.length === 0) {
        notify.info(res?.message || 'Nothing to auto-fill.');
      } else {
        setDrafts((prev) => {
          const next = { ...prev };
          proposals.forEach((p) => {
            const base = next[p.week_term_id] || savedSnapshots[p.week_term_id] || { title: '', key_activities: [] };
            next[p.week_term_id] = {
              ...base,
              coordinator_id: p.coordinator?.id || base.coordinator_id,
              roster_user_ids: (p.roster || []).map((s) => s.id),
            };
          });
          return next;
        });
        notify.success(`Proposed coordinator/roster for ${proposals.length} week(s) — click Save to apply.`);
      }
      setAutoFillPreviewOpen(false);
    } catch (error) {
      notify.error(error.response?.data?.message || 'Could not auto-fill the roster. Please try again.');
    } finally {
      setAutoFillBusy(false);
    }
  };

  const handlePreviewEmail = async (planId) => {
    try {
      const html = await previewSchedule(planId);
      setEmailPreviewHtml(html);
    } catch (error) {
      notify.error(error.response?.data?.message || 'Could not load the email preview.');
    }
  };

  const buildTermPlanHtml = (allWeeks) => {
    const termLabel = `${sessionTerm?.session?.session_name || ''} - ${sessionTerm?.term?.term_name || ''}`;
    const rows = allWeeks
      .map((w) => {
        const title = w.plan?.title ? escapeHtml(w.plan.title) : '<em>Not planned yet</em>';
        const activities = w.plan?.key_activities?.length
          ? `<ul>${w.plan.key_activities.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul>`
          : '—';
        const coordinator = w.plan?.coordinator?.titled_full_name
          ? escapeHtml(w.plan.coordinator.titled_full_name)
          : 'Not assigned';
        const roster = w.plan?.roster_staff?.length
          ? escapeHtml(w.plan.roster_staff.map((s) => s.titled_full_name).join(', '))
          : 'Not assigned';
        return `<tr>
            <td>${escapeHtml(w.week_name)}</td>
            <td>${formatDateRange(w.start_date, w.end_date)}</td>
            <td>${title}</td>
            <td>${activities}</td>
            <td>${coordinator}</td>
            <td>${roster}</td>
          </tr>`;
      })
      .join('');

    return `<!DOCTYPE html>
<html>
<head>
  <title>Weekly Activity &amp; Roster Term Plan</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: Arial, sans-serif; font-size: 12px; color: #111; padding: 24px; }
    h2 { font-size: 16px; text-transform: uppercase; margin-bottom: 4px; }
    p { font-size: 12px; color: #444; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th { background: #1a1a2e; color: #fff; padding: 7px 8px; text-align: left; font-size: 11.5px; }
    td { padding: 6px 8px; border-bottom: 1px solid #e5e7eb; font-size: 11.5px; vertical-align: top; }
    tr:nth-child(even) td { background: #f9fafb; }
    ul { margin: 0; padding-left: 14px; }
    .footer { margin-top: 20px; font-size: 10.5px; color: #888; text-align: center; }
    .no-print { text-align: right; margin-bottom: 12px; }
    @media print {
      .no-print { display: none !important; }
      @page { margin: 1cm; }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <button onclick="window.print()" style="padding:8px 18px; background:#1a1a2e; color:#fff; border:none; border-radius:6px; cursor:pointer; font-size:13px;">
      Print
    </button>
  </div>
  <h2>Weekly Activity &amp; Roster Term Plan</h2>
  <p>${escapeHtml(termLabel)}</p>
  <table>
    <thead>
      <tr>
        <th>Week</th><th>Date Range</th><th>Title</th>
        <th>Key Activities</th><th>Coordinator</th><th>Roster</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="footer">Generated on ${new Date().toLocaleString()}</div>
</body>
</html>`;
  };

  const openTermPlanWindow = async (autoPrint) => {
    if (!sessionTerm?.id) return;
    setPdfBusy(true);
    try {
      const res = await fetchTermPlan(sessionTerm.id, { perPage: 100 });
      const allWeeks = res?.status ? res.data : [];
      const html = buildTermPlanHtml(allWeeks).replace(
        '</body>',
        autoPrint ? '<script>window.onload = () => window.print();<\/script></body>' : '</body>',
      );
      const win = window.open('', '_blank');
      if (!win) {
        notify.error('Please allow pop-ups to preview or print the term plan.');
        return;
      }
      win.document.open();
      win.document.write(html);
      win.document.close();
    } catch (error) {
      notify.error('Could not open the term plan. Please try again.');
    } finally {
      setPdfBusy(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!sessionTerm?.id) return;
    setPdfBusy(true);
    try {
      const blob = await downloadTermPlanPdf(sessionTerm.id);
      const url = window.URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `term_plan_${sessionTerm?.term?.term_name || 'export'}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      notify.error('Could not generate the PDF. Please try again.');
    } finally {
      setPdfBusy(false);
    }
  };

  const weeksPlanned = stats?.weeks_planned || 0;
  const activityPlans = stats?.activity_plans || 0;
  const staffAssignments = stats?.staff_assignments || 0;
  const coordinatorsCount = stats?.coordinators || 0;
  const allWeeksPlanned = weeksPlanned > 0 && activityPlans === weeksPlanned;

  const statCards = [
    {
      key: 'weeks',
      count: weeksPlanned,
      label: 'Total Weeks',
      subtitle: 'All weeks generated for this term, planned or not.',
      icon: IconCalendar,
      colorIndex: 0,
    },
    {
      key: 'activities',
      count: activityPlans,
      label: 'Activity Plans',
      subtitle: 'Weeks that already have a title and a posted plan.',
      icon: IconListCheck,
      colorIndex: 2,
    },
    {
      key: 'assignments',
      count: staffAssignments,
      label: 'Staff Assignments',
      subtitle: 'Total duty-roster slots filled across every planned week.',
      icon: IconUsers,
      colorIndex: 1,
    },
    {
      key: 'coordinators',
      count: coordinatorsCount,
      label: 'Coordinators',
      subtitle: 'Distinct staff currently coordinating at least one week.',
      icon: IconUserCheck,
      colorIndex: 2,
    },
  ];

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          alignItems: { xs: 'flex-start', sm: 'center' },
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1.5,
          mb: 2,
        }}
      >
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
            <IconCalendar size={24} />
          </Box>
          <Box>
            <Typography sx={{ fontSize: { xs: 18, md: 22 }, fontWeight: 700 }}>Weekly Activity & Roster</Typography>
            <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
              Plan weekly school activities and assign duty staff for the term. Manage all weeks in a single table.
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexShrink: 0 }}>
          <Button
            variant="outlined"
            startIcon={<IconCopy size={16} />}
            onClick={() => setMigrateOpen(true)}
            disabled={!sessionTerm}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '10px' }}
          >
            Copy from Previous Term
          </Button>
          <Button
            variant="contained"
            color="success"
            startIcon={<IconPlus size={16} />}
            onClick={() => setConfirmAction({ type: 'reset' })}
            disabled={!sessionTerm}
            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '10px' }}
          >
            Create New Term Plan
          </Button>
        </Box>
      </Box>

      {!loading && !sessionTerm && (
        <Alert severity="info" sx={{ mb: 2 }}>
          No active session/term found. Set an active session/term on the Calendar Setup tab first.
        </Alert>
      )}

      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
          <Box
            sx={{
              borderRadius: '14px',
              p: '14px',
              height: '100%',
              boxSizing: 'border-box',
              bgcolor: isDark ? theme.palette.background.paper : '#ffffff',
              backgroundImage: isDark
                ? 'linear-gradient(135deg, rgba(217,119,6,0.18) 0%, transparent 65%)'
                : 'linear-gradient(135deg, #FEF3C7 0%, #ffffff 75%)',
              border: '1px solid',
              borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#94a3b8',
              borderTop: '3px solid',
              borderTopColor: '#D97706',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(255,255,255,0.08)' : '#FEF3C7',
                  color: isDark ? '#ffffff' : '#D97706',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <IconCalendar size={22} />
              </Box>
              {sessionTerm && (
                <Chip
                  label={sessionTerm.status === 'active' ? 'Active' : sessionTerm.status}
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: 10.5,
                    fontWeight: 700,
                    bgcolor: isDark ? 'rgba(22,163,74,0.18)' : '#DCFCE7',
                    color: '#16A34A',
                  }}
                />
              )}
            </Box>
            <Box>
              {loading ? (
                <>
                  <Skeleton variant="text" width="70%" height={22} />
                  <Skeleton variant="text" width="50%" height={16} />
                </>
              ) : (
                <>
                  <Typography sx={{ fontSize: 15, fontWeight: 800, lineHeight: 1.2 }}>
                    {sessionTerm?.term?.term_name || 'No active term'}
                  </Typography>
                  <Typography
                    sx={{ fontSize: 11.5, fontWeight: 500, color: isDark ? 'rgba(255,255,255,0.7)' : '#6B7280', mt: 0.25 }}
                  >
                    {sessionTerm?.session?.session_name || ''}
                  </Typography>
                </>
              )}
            </Box>
          </Box>
        </Grid>
        {statCards.map((card) => (
          <Grid size={{ xs: 12, sm: 6, md: 2.4 }} key={card.key}>
            <StatCard
              count={card.count}
              label={card.label}
              subtitle={card.subtitle}
              subtitleAfterValue
              reserveProgressRow={false}
              icon={card.icon}
              colorIndex={card.colorIndex}
              align="left"
              accent
              loading={loading || (tableLoading && !stats)}
            />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={1.5} alignItems="flex-start">
        <Grid size={{ xs: 12, lg: 8 }}>
          <ParentCard
            title={
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 1,
                  width: '100%',
                }}
              >
                <TextField
                  size="small"
                  placeholder="Search title, coordinator, staff..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <IconSearch size={16} />
                      </InputAdornment>
                    ),
                  }}
                  sx={{ width: 240, '& .MuiInputBase-root': { borderRadius: '8px' } }}
                />
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Tooltip title={dirtyCount === 0 ? 'No unsaved changes yet.' : `${dirtyCount} week(s) have unsaved changes.`}>
                    <span>
                      <Button
                        variant="contained"
                        size="small"
                        color="warning"
                        startIcon={<IconDeviceFloppy size={15} />}
                        onClick={() => saveAllDirty({ auto: false })}
                        disabled={dirtyCount === 0 || savingAll}
                        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px', whiteSpace: 'nowrap' }}
                      >
                        {savingAll ? 'Saving…' : `Save${dirtyCount ? ` (${dirtyCount})` : ''}`}
                      </Button>
                    </span>
                  </Tooltip>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<IconWand size={15} />}
                    onClick={openAutoFillPreview}
                    disabled={!sessionTerm || autoFillBusy}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 700,
                      borderRadius: '8px',
                      bgcolor: '#7C3AED',
                      '&:hover': { bgcolor: '#6D28D9' },
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Auto-Fill Roster
                  </Button>
                </Box>
              </Box>
            }
            sx={{
              '& .MuiCardHeader-root': { pb: 1, pt: 1.5, px: 1.75 },
              '& .MuiCardContent-root': { p: 1.75, pt: 1, '&:last-child': { pb: 1.5 } },
            }}
          >
            <TableContainer
              sx={{
                opacity: tableLoading && !firstPlanLoad ? 0.55 : 1,
                pointerEvents: tableLoading && !firstPlanLoad ? 'none' : 'auto',
                transition: 'opacity 0.15s ease',
              }}
            >
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: isDark ? 'rgba(99,102,241,0.16)' : '#E0E7FF' }}>
                    <TableCell sx={{ fontWeight: 700, fontSize: 11.5, px: 1 }}>Week</TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: 11.5, px: 1 }}>Date Range</TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: 11.5, px: 1 }}>Title (Week Focus)</TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: 11.5, px: 1, minWidth: 220 }}>
                      Key Activities for the Week (multiple entries)
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: 11.5, px: 1, minWidth: 170 }}>Coordinator</TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: 11.5, px: 1, minWidth: 200 }}>
                      Roster (Duty Staff)
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, fontSize: 11.5, px: 1 }} align="center">
                      Action
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading || firstPlanLoad ? (
                    Array.from({ length: rowsPerPage }).map((_, i) => (
                      <TableRow key={i}>
                        {Array.from({ length: 7 }).map((__, j) => (
                          <TableCell key={j} sx={{ px: 1 }}>
                            <Skeleton variant="text" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : weeks.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 3 }}>
                        <Typography color="textSecondary">
                          {debouncedSearch
                            ? 'No weeks match your search.'
                            : 'No weeks generated yet for this term. Generate weeks on the Calendar Setup tab first.'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    weeks.map((w) => (
                      <WeekPlanRow
                        key={w.wk_id}
                        week={w}
                        staffOptions={staffOptions}
                        draft={drafts[w.wk_id] || draftFromWeek(w)}
                        dirty={!draftsEqual(drafts[w.wk_id], savedSnapshots[w.wk_id])}
                        highlighted={w.wk_id === highlightedWeekTermId}
                        onDraftChange={(patch) => handleDraftChange(w.wk_id, patch)}
                        onPreviewEmail={handlePreviewEmail}
                        onRequestDelete={(activityId, weekLabel) =>
                          setConfirmAction({ type: 'deletePlan', activityId, weekLabel })
                        }
                      />
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>

            <Box
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1.5,
                px: 0.5,
                pt: 1.5,
              }}
            >
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                Showing {total === 0 ? 0 : (page - 1) * rowsPerPage + 1}–
                {Math.min(page * rowsPerPage, total)} of {total} weeks
              </Typography>
              <Pagination
                count={pageCount}
                page={page}
                onChange={(_, val) => setPage(val)}
                shape="rounded"
                color="primary"
                size="small"
                siblingCount={0}
                boundaryCount={1}
              />
              <FormControl size="small">
                <Select
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(e.target.value);
                    setPage(1);
                  }}
                  sx={{ fontSize: 12.5, '& .MuiSelect-select': { py: 0.5 } }}
                >
                  {ROWS_PER_PAGE_OPTIONS.map((n) => (
                    <MenuItem key={n} value={n} sx={{ fontSize: 12.5 }}>
                      Rows per page {n}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            <Box
              sx={{
                mt: 2,
                p: 1.5,
                borderRadius: '10px',
                border: '1px solid',
                borderColor: isDark ? 'rgba(217,119,6,0.4)' : '#FCD34D',
                bgcolor: isDark ? 'rgba(217,119,6,0.14)' : '#FEF3C7',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 1.5,
              }}
            >
              <IconSpeakerphone size={20} color="#D97706" />
              <Box sx={{ flexGrow: 1, minWidth: 220 }}>
                <Typography sx={{ fontWeight: 700, fontSize: 13 }}>Notify Staff of Their Roster Schedule</Typography>
                <Typography sx={{ fontSize: 11.5, color: isDark ? 'rgba(255,255,255,0.75)' : '#92400E' }}>
                  Emails every coordinator and duty staff their week(s) schedule (activities, duty role and
                  coordinator). <strong>In-app delivery isn&apos;t available yet</strong> — only Email actually
                  sends, regardless of the checkbox below.
                </Typography>
              </Box>
              <FormControlLabel
                control={<Checkbox size="small" checked={notifyEmail} onChange={(e) => setNotifyEmail(e.target.checked)} />}
                label={<Typography sx={{ fontSize: 12.5 }}>Email</Typography>}
              />
              <FormControlLabel
                control={<Checkbox size="small" checked={notifyInApp} disabled onChange={(e) => setNotifyInApp(e.target.checked)} />}
                label={<Typography sx={{ fontSize: 12.5 }}>In-App Notification</Typography>}
              />
              <Button
                variant="contained"
                size="small"
                disabled={actionBusy || !notifyEmail || !sessionTerm}
                startIcon={<IconSend size={15} />}
                onClick={() => setConfirmAction({ type: 'sendSchedule' })}
                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
              >
                Send Schedule
              </Button>
            </Box>

            <Alert
              icon={<IconCircleCheck size={18} />}
              severity={allWeeksPlanned ? 'success' : 'warning'}
              sx={{ mt: 1.5, borderRadius: '10px', alignItems: 'center' }}
              action={
                <Box sx={{ display: 'flex', gap: 0.75 }}>
                  <Button
                    size="small"
                    disabled={pdfBusy || !sessionTerm}
                    startIcon={<IconEye size={14} />}
                    onClick={() => openTermPlanWindow(false)}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 700,
                      color: '#D97706',
                      '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)' },
                    }}
                  >
                    Preview
                  </Button>
                  <Button
                    size="small"
                    disabled={pdfBusy || !sessionTerm}
                    startIcon={<IconPrinter size={14} />}
                    onClick={() => openTermPlanWindow(true)}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 700,
                      color: '#D97706',
                      '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)' },
                    }}
                  >
                    Print Term Plan
                  </Button>
                  <Button
                    size="small"
                    disabled={pdfBusy || !sessionTerm}
                    startIcon={<IconDownload size={14} />}
                    onClick={handleDownloadPdf}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 700,
                      color: '#D97706',
                      '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)' },
                    }}
                  >
                    Download PDF
                  </Button>
                </Box>
              }
            >
              <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#D97706' }}>
                {weeksPlanned === 0
                  ? 'No weeks generated yet for this term.'
                  : allWeeksPlanned
                    ? `All ${weeksPlanned} weeks are planned with activities and rosters.`
                    : `${activityPlans} of ${weeksPlanned} weeks are planned — the rest still need a plan.`}
              </Typography>
            </Alert>
          </ParentCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <TopStaffCard topStaff={topStaff} loading={insightsLoading} />
            <InsightsCard
              title="Key Insights (vs. Previous Term)"
              items={keyInsights}
              loading={insightsLoading}
            />
            <AISuggestionsCard suggestions={suggestions} loading={insightsLoading} />
          </Box>
        </Grid>
      </Grid>

      <TermMigrationModal
        open={migrateOpen}
        onClose={() => setMigrateOpen(false)}
        title="Copy Weekly Plans From Previous Term"
        description="Copies each week's posted plan (title, key activities, coordinator and duty roster) from the previous term onto the matching week here. A week already planned here is left untouched."
        migrateFn={migrateWeeklyPlans}
        onSuccess={refetch}
      />

      <ConfirmationDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={runConfirmedAction}
        severity={confirmAction?.type === 'reset' || confirmAction?.type === 'deletePlan' ? 'error' : 'warning'}
        confirmText={
          (confirmAction?.type === 'sendSchedule' && 'Send Schedule') ||
          (confirmAction?.type === 'deletePlan' && 'Delete Plan') ||
          'Reset Term Plan'
        }
        title={
          (confirmAction?.type === 'sendSchedule' && 'Send Schedule to All Assigned Staff') ||
          (confirmAction?.type === 'deletePlan' && 'Clear Week Plan') ||
          'Create New Term Plan'
        }
        message={
          (confirmAction?.type === 'sendSchedule' &&
            'This emails every week that already has a coordinator or duty roster assigned — for the whole term, not just the weeks shown on this page. Continue?') ||
          (confirmAction?.type === 'deletePlan' &&
            `This clears the plan for ${confirmAction?.weekLabel} — its title, key activities, coordinator and roster all go away. This cannot be undone. Continue?`) ||
          'This permanently clears every posted plan (title, key activities, coordinator and roster) for this term so you can start over. This cannot be undone. Continue?'
        }
      />

      <Dialog open={autoFillPreviewOpen} onClose={() => setAutoFillPreviewOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Auto-Fill Roster for Planned Weeks</DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: 13, color: 'text.secondary', mb: 1.5 }}>
            This fairly proposes a coordinator and duty roster (from active staff) for every planned week still
            missing one. Nothing is saved yet — review the proposal, then click the toolbar&apos;s Save button to
            keep it.
          </Typography>
          {autoFillPreviewData?.to_fill?.length > 0 && (
            <Box sx={{ mb: 1.25 }}>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#15803D' }}>
                Will be filled ({autoFillPreviewData.to_fill.length}):
              </Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                {autoFillPreviewData.to_fill.join(', ')}
              </Typography>
            </Box>
          )}
          {autoFillPreviewData?.already_assigned?.length > 0 && (
            <Box sx={{ mb: 1.25 }}>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'text.secondary' }}>
                Already fully assigned ({autoFillPreviewData.already_assigned.length}):
              </Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                {autoFillPreviewData.already_assigned.join(', ')}
              </Typography>
            </Box>
          )}
          {autoFillPreviewData?.no_title?.length > 0 && (
            <Box>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#D97706' }}>
                Will be skipped — no title yet ({autoFillPreviewData.no_title.length}):
              </Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                {autoFillPreviewData.no_title.join(', ')}. Set a Title (Week Focus) for these first, then re-run
                Auto-Fill.
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setAutoFillPreviewOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={confirmAutoFill}
            disabled={autoFillBusy || !autoFillPreviewData?.to_fill?.length}
            sx={{ textTransform: 'none', fontWeight: 700 }}
          >
            {autoFillBusy ? 'Filling…' : 'Auto-Fill Roster'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(emailPreviewHtml)} onClose={() => setEmailPreviewHtml(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Email Preview</DialogTitle>
        <DialogContent sx={{ p: 0 }}>
          <iframe
            title="Schedule email preview"
            srcDoc={emailPreviewHtml || ''}
            style={{ width: '100%', height: 420, border: 'none' }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setEmailPreviewHtml(null)} color="inherit">
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default WeeklyActivityRoster;
