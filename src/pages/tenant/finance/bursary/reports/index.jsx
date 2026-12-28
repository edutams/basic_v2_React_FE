import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  FormControl,
  Grid,
  MenuItem,
  Select,
  Switch,
  Typography,
  useTheme,
} from '@mui/material';
import { IconChartBar, IconCalendar } from '@tabler/icons-react';
import PageContainer from '@/components/container/PageContainer';
import { fetchBursarySessionTerms } from '@/api/tenant/bursary/bursarySettingsApi';
import { fetchBursaryReportsOverview } from '@/api/tenant/bursary/bursaryReportsApi';
import { useNotification } from 'src/hooks/useNotification';
import StatsRow from './components/StatsRow';
import RevenueTrajectoryCard from './components/RevenueTrajectoryCard';
import FeesCollectionsCard from './components/FeesCollectionsCard';
import IntelligenceInsightCard from './components/IntelligenceInsightCard';
import SearchStudentCard from './components/SearchStudentCard';
import ClassCollectionCard from './components/ClassCollectionCard';
import TermRevenueSummaryCard from './components/TermRevenueSummaryCard';
import { deriveSessionTermOptions } from './constants';

const BursaryReports = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const notify = useNotification();

  const [sessionTerms, setSessionTerms] = useState([]);
  const [compareTerms, setCompareTerms] = useState(true);
  const [previousTermId, setPreviousTermId] = useState(null);
  const [currentTermId, setCurrentTermId] = useState(null);
  const [userPickedTerms, setUserPickedTerms] = useState(false);

  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const syncingFromServer = useRef(false);

  const { termSelectOptions, sessionOptions, termNameOptions } = useMemo(
    () => deriveSessionTermOptions(sessionTerms),
    [sessionTerms]
  );

  const defaultCardSessionTerm = useMemo(
    () => sessionTerms.find((st) => st.id === overview?.current_term_id) ?? null,
    [sessionTerms, overview]
  );

  // Session/term reference list — shared by the page-level Previous/Current
  // Term selects and both cards' own per-card filters. Fetched once.
  useEffect(() => {
    fetchBursarySessionTerms()
      .then((res) => setSessionTerms(res.data ?? []))
      .catch(() => notify('Failed to load sessions/terms', 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Overview: stats, revenue trajectory, (current-term) fees/class
  // breakdown, term summary and insights — one request. Refetches whenever
  // the page-level term selection or the compare toggle changes. On first
  // load, current/previous term ids are omitted so the backend resolves
  // them from the bursary's own active-term setting; the response then
  // tells us what it picked, so the Select widgets can reflect it.
  useEffect(() => {
    // This run is just us syncing currentTermId/previousTermId from the
    // server's own defaults (below) — not a real filter change, so skip
    // re-fetching with what would be an identical request.
    if (syncingFromServer.current) {
      syncingFromServer.current = false;
      return;
    }

    setOverviewLoading(true);
    fetchBursaryReportsOverview({
      currentTermId: userPickedTerms ? currentTermId : undefined,
      previousTermId: userPickedTerms ? previousTermId : undefined,
      compare: compareTerms,
    })
      .then((res) => {
        setOverview(res.data);
        if (!userPickedTerms) {
          syncingFromServer.current = true;
          setCurrentTermId(res.data.current_term_id);
          setPreviousTermId(res.data.previous_term_id);
        }
      })
      .catch(() => notify('Failed to load bursary reports overview', 'error'))
      .finally(() => setOverviewLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPickedTerms, currentTermId, previousTermId, compareTerms]);

  const currentTerm = termSelectOptions.find((t) => t.id === currentTermId);
  const previousTerm = termSelectOptions.find((t) => t.id === previousTermId);

  return (
    <PageContainer title="Bursary Reports" description="Revenue, collections, class performance and fee insights for informed decision making.">
      <Box sx={{ mt: 1, overflowX: 'hidden' }}>
        {/* ===================== Header ===================== */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            alignItems: { xs: 'flex-start', md: 'center' },
            justifyContent: 'space-between',
            gap: 2,
            mb: 2.5,
          }}
        >
          <Box sx={{ display: 'flex', gap: 1.5 }}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: '12px',
                bgcolor: '#9333EA',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <IconChartBar size={24} />
            </Box>
            <Box>
              <Typography sx={{ fontSize: { xs: 18, md: 22 }, fontWeight: 700 }}>
                Bursary Reports
              </Typography>
              <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
                Revenue, collections, class performance and fee insights for informed decision making.
              </Typography>
            </Box>
          </Box>

          <Box
            sx={{
              display: 'flex',
              flexWrap: 'nowrap',
              alignItems: 'center',
              gap: 1.5,
              width: { xs: '100%', md: 'auto' },
              overflowX: { xs: 'auto', md: 'visible' },
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
              <Typography sx={{ fontSize: 13, fontWeight: 600, color: 'text.secondary' }}>
                Compare Terms
              </Typography>
              <Switch
                size="small"
                checked={compareTerms}
                onChange={(e) => setCompareTerms(e.target.checked)}
                color="secondary"
              />
            </Box>

            <FormControl size="small" sx={{ minWidth: 190, flexShrink: 0 }} disabled={!compareTerms}>
              <Select
                value={previousTermId ?? ''}
                onChange={(e) => {
                  setUserPickedTerms(true);
                  setPreviousTermId(e.target.value);
                }}
                startAdornment={<IconCalendar size={15} style={{ marginRight: 6 }} />}
                sx={{
                  borderRadius: '8px',
                  fontSize: 13,
                  fontWeight: 600,
                  bgcolor: isDark ? 'rgba(255,255,255,0.06)' : '#F3F4F6',
                  '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
                }}
                renderValue={(val) => (
                  <Box component="span" sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, overflow: 'hidden' }}>
                    <Box component="span" sx={{ color: 'text.secondary', fontWeight: 500, flexShrink: 0 }}>
                      Previous Term:
                    </Box>
                    <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {termSelectOptions.find((t) => t.id === val)?.label ?? ''}
                    </Box>
                  </Box>
                )}
              >
                {termSelectOptions.map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 190, flexShrink: 0 }}>
              <Select
                value={currentTermId ?? ''}
                onChange={(e) => {
                  setUserPickedTerms(true);
                  setCurrentTermId(e.target.value);
                }}
                startAdornment={<IconCalendar size={15} style={{ marginRight: 6 }} />}
                sx={{
                  borderRadius: '8px',
                  fontSize: 13,
                  fontWeight: 600,
                  bgcolor: isDark ? 'rgba(255,255,255,0.06)' : '#F3F4F6',
                  '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
                }}
                renderValue={(val) => (
                  <Box component="span" sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, overflow: 'hidden' }}>
                    <Box component="span" sx={{ color: 'text.secondary', fontWeight: 500, flexShrink: 0 }}>
                      Current Term:
                    </Box>
                    <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {termSelectOptions.find((t) => t.id === val)?.label ?? ''}
                    </Box>
                  </Box>
                )}
              >
                {termSelectOptions.map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </Box>

        {/* ===================== Stat cards ===================== */}
        <StatsRow stats={overview?.stats} loading={overviewLoading} />

        {/* ===================== Middle row ===================== */}
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid size={{ xs: 12, lg: 5 }}>
            <RevenueTrajectoryCard
              data={overview?.revenue_trajectory ?? []}
              currentTermLabel={currentTerm?.label}
              previousTermLabel={previousTerm?.label}
              showPrevious={compareTerms}
              loading={overviewLoading}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
            <FeesCollectionsCard
              sessionTerms={sessionTerms}
              sessionOptions={sessionOptions}
              termOptions={termNameOptions}
              defaultSessionId={defaultCardSessionTerm?.session_id}
              defaultTermId={defaultCardSessionTerm?.term_id}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <IntelligenceInsightCard
              insights={overview?.insights}
              recommendation={overview?.recommendation}
              loading={overviewLoading}
            />
          </Grid>
        </Grid>

        {/* ===================== Bottom row ===================== */}
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 3 }}>
            <SearchStudentCard />
          </Grid>
          <Grid size={{ xs: 12, lg: 5 }}>
            <ClassCollectionCard
              sessionTerms={sessionTerms}
              sessionOptions={sessionOptions}
              termOptions={termNameOptions}
              defaultSessionId={defaultCardSessionTerm?.session_id}
              defaultTermId={defaultCardSessionTerm?.term_id}
            />
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }}>
            <TermRevenueSummaryCard rows={overview?.term_revenue_summary} loading={overviewLoading} />
          </Grid>
        </Grid>
      </Box>
    </PageContainer>
  );
};

export default BursaryReports;
