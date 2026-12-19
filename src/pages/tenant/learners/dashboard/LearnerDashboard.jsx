import React, { useState, useEffect } from 'react';
import { Box } from '@mui/material';
import PageContainer from '@/components/container/PageContainer';
import tenantApi from '@/api/tenant/tenant_api';
import {
  fetchTenantSessions,
  fetchSessionTerms,
  fetchActiveTenantSessionTerm,
} from '@/api/tenant/session-term/sessionTermApi';

import StatCards from './component/statcard';
import Analytics from './component/analytics';
import RightPanel from './component/rightpanel';
import QuickActions from './component/quickactions';
import LearnerBreakdownModal from './component/LearnerBreakdownModal';

/**
 * Fetches a section once a session term is available — the request is
 * dependent on the term, so sections render skeletons until one is set.
 * Each section passes its own term id, so changing a card's dropdown only
 * refetches that card and never the rest of the page.
 */
const useSection = (path, sessionTermId) => {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionTermId) {
      return;
    }
    let mounted = true;
    setLoading(true);
    tenantApi
      .get(path, { params: { session_term_id: sessionTermId } })
      .then((res) => {
        if (mounted) setData(res.data?.status ? res.data.data : {});
      })
      .catch(() => {
        if (mounted) setData({});
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, sessionTermId]);

  return { data, loading };
};

const LearnerDashboard = () => {
  // The active session/term drives every section except Academic
  // Performance, which keeps its own session + term filter (two separate
  // dropdowns — session first, term second) so switching it only refetches
  // that one card. "Days in the Term" has no filter of its own anymore: it
  // always reflects the active (current) session term, like every other
  // non-dropdown section here.
  const [defaultTermId, setDefaultTermId] = useState('');

  const [sessions, setSessions] = useState([]);
  const [academicSessionId, setAcademicSessionId] = useState('');
  const [academicTerms, setAcademicTerms] = useState([]);
  const [academicTermId, setAcademicTermId] = useState('');

  useEffect(() => {
    let mounted = true;
    Promise.all([fetchTenantSessions({ pagination: false }), fetchActiveTenantSessionTerm()])
      .then(([sessionsRes, activeRes]) => {
        if (!mounted) return;
        setSessions(sessionsRes?.data || []);

        const active = activeRes?.data;
        const activeTermId = active?.id ? String(active.id) : '';
        setDefaultTermId(activeTermId);
        setAcademicTermId(activeTermId);
        if (active?.session_id) {
          setAcademicSessionId(active.session_id);
        }
      })
      .catch((err) => console.error('Failed to fetch session terms:', err));
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Terms cascade from the selected session, same pattern as the Parent
  // Dashboard's Academic Overview session/term filter. Falls back to the
  // session's first term if the previously-selected one isn't in the new list.
  useEffect(() => {
    if (!academicSessionId) {
      setAcademicTerms([]);
      return;
    }
    let mounted = true;
    fetchSessionTerms(academicSessionId)
      .then((res) => {
        if (!mounted) return;
        const list = res?.data || [];
        setAcademicTerms(list);
        setAcademicTermId((prev) => (list.some((t) => String(t.id) === String(prev)) ? prev : String(list[0]?.id || '')));
      })
      .catch((err) => console.error('Failed to fetch terms for session:', err));
    return () => {
      mounted = false;
    };
  }, [academicSessionId]);

  // Every section waits for a session term before fetching (dependent fetch).
  // Non-dropdown sections (stat cards, assignments, attendance, notifications,
  // events) use the active term; only Academic Performance uses its own
  // session/term filter.
  const overview = useSection('/dashboard/learner/overview', defaultTermId);
  const academics = useSection('/dashboard/learner/academic-performance', academicTermId);
  const attendance = useSection('/dashboard/learner/attendance', defaultTermId);
  const assignments = useSection('/dashboard/learner/assignments', defaultTermId);

  // Stat-card breakdown modal — holds the clicked card type.
  const [breakdownType, setBreakdownType] = useState(null);

  return (
    <PageContainer title="Student Dashboard" description="Student portal">
      {/* Top Stat Cards Section (Wallet card wider) */}
      <StatCards
        overview={overview.data}
        loading={overview.loading}
        onCardClick={setBreakdownType}
      />

      {/* Main Grid: Left Analytics vs Right Side Sidebar Panel */}
      <Box
        sx={{
          display: 'flex',
          gap: 2,
          alignItems: 'stretch',
          flexDirection: { xs: 'column', lg: 'row' },
        }}
      >
        {/* Main Content Area (Analytics: Academic & Days-in-Term side-by-side; Academic Overview full width) */}
        <Box sx={{ flex: '1 1 0', minWidth: 0, width: { xs: '100%', lg: 'auto' } }}>
          <Analytics
            academics={academics.data}
            attendance={attendance.data}
            assignments={assignments.data}
            loading={academics.loading || attendance.loading || assignments.loading}
            sessions={sessions}
            academicSessionId={academicSessionId}
            onAcademicSessionChange={setAcademicSessionId}
            academicTerms={academicTerms}
            academicTermId={academicTermId}
            onAcademicTermChange={setAcademicTermId}
            onCardClick={setBreakdownType}
          />
        </Box>

        {/* Right Sidebar (Quick Actions + Activity Log) */}
        <Box
          sx={{
            width: { xs: '100%', lg: 320 },
            flexShrink: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
          }}
        >
          <QuickActions />
          <RightPanel />
        </Box>
      </Box>

      {/* Stat-card breakdown modal — its own term dropdown defaults to the
          active term (the same term the stat cards reflect), and the learner
          can switch terms inside the modal. */}
      <LearnerBreakdownModal
        open={Boolean(breakdownType)}
        type={breakdownType}
        overview={overview.data}
        academicOverview={academics.data}
        sessionTerm={defaultTermId}
        onClose={() => setBreakdownType(null)}
      />
    </PageContainer>
  );
};

export default LearnerDashboard;
