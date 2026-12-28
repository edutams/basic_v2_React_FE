import React, { useState } from 'react';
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
import StatsRow from './components/StatsRow';
import RevenueTrajectoryCard from './components/RevenueTrajectoryCard';
import FeesCollectionsCard from './components/FeesCollectionsCard';
import IntelligenceInsightCard from './components/IntelligenceInsightCard';
import SearchStudentCard from './components/SearchStudentCard';
import ClassCollectionCard from './components/ClassCollectionCard';
import TermRevenueSummaryCard from './components/TermRevenueSummaryCard';
import {
  DUMMY_TERMS,
  DUMMY_STATS,
  DUMMY_REVENUE_TRAJECTORY,
  DUMMY_FEES_COLLECTIONS,
  DUMMY_INSIGHTS,
  DUMMY_INSIGHT_RECOMMENDATION,
  DUMMY_SEARCH_RESULT,
  DUMMY_CLASS_COLLECTION,
  DUMMY_TERM_REVENUE_SUMMARY,
} from './constants';

// ─────────────────────────────────────────────────────────────────────────
// DESIGN REVIEW BUILD — every number on this page is dummy data from
// ./constants.js, matching the approved mockup. No API calls are wired up
// yet, on purpose: this is for visual sign-off first. Once approved, each
// section's dummy data gets swapped for a real endpoint (one per section,
// following the pattern already used by BursaryOfficerDashboard).
// ─────────────────────────────────────────────────────────────────────────
const BursaryReports = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [compareTerms, setCompareTerms] = useState(true);
  const [previousTermId, setPreviousTermId] = useState(DUMMY_TERMS[1].id);
  const [currentTermId, setCurrentTermId] = useState(DUMMY_TERMS[0].id);

  const previousTerm = DUMMY_TERMS.find((t) => t.id === previousTermId);
  const currentTerm = DUMMY_TERMS.find((t) => t.id === currentTermId);

  return (
    <PageContainer title="Bursary Reports" description="Revenue, collections, class performance and fee insights for informed decision making.">
      <Box sx={{ mt: 1 }}>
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
                value={previousTermId}
                onChange={(e) => setPreviousTermId(e.target.value)}
                startAdornment={<IconCalendar size={15} style={{ marginRight: 6 }} />}
                sx={{
                  borderRadius: '8px',
                  fontSize: 13,
                  fontWeight: 600,
                  bgcolor: isDark ? 'rgba(255,255,255,0.06)' : '#F3F4F6',
                  '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
                }}
                renderValue={(val) => (
                  <Box component="span">
                    <Box component="span" sx={{ color: 'text.secondary', fontWeight: 500, mr: 0.5 }}>
                      Previous Term
                    </Box>
                  </Box>
                )}
              >
                {DUMMY_TERMS.map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 190, flexShrink: 0 }}>
              <Select
                value={currentTermId}
                onChange={(e) => setCurrentTermId(e.target.value)}
                startAdornment={<IconCalendar size={15} style={{ marginRight: 6 }} />}
                sx={{
                  borderRadius: '8px',
                  fontSize: 13,
                  fontWeight: 600,
                  bgcolor: isDark ? 'rgba(255,255,255,0.06)' : '#F3F4F6',
                  '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
                }}
                renderValue={() => (
                  <Box component="span">
                    <Box component="span" sx={{ color: 'text.secondary', fontWeight: 500, mr: 0.5 }}>
                      Current Term
                    </Box>
                  </Box>
                )}
              >
                {DUMMY_TERMS.map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </Box>

        {/* ===================== Stat cards ===================== */}
        <StatsRow stats={DUMMY_STATS} />

        {/* ===================== Middle row ===================== */}
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid size={{ xs: 12, lg: 5 }}>
            <RevenueTrajectoryCard
              data={DUMMY_REVENUE_TRAJECTORY}
              currentTermLabel={currentTerm?.label}
              previousTermLabel={previousTerm?.label}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
            <FeesCollectionsCard rows={DUMMY_FEES_COLLECTIONS} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <IntelligenceInsightCard insights={DUMMY_INSIGHTS} recommendation={DUMMY_INSIGHT_RECOMMENDATION} />
          </Grid>
        </Grid>

        {/* ===================== Bottom row ===================== */}
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 3 }}>
            <SearchStudentCard result={DUMMY_SEARCH_RESULT} />
          </Grid>
          <Grid size={{ xs: 12, lg: 6 }}>
            <ClassCollectionCard rows={DUMMY_CLASS_COLLECTION} />
          </Grid>
          <Grid size={{ xs: 12, lg: 3 }}>
            <TermRevenueSummaryCard rows={DUMMY_TERM_REVENUE_SUMMARY} />
          </Grid>
        </Grid>
      </Box>
    </PageContainer>
  );
};

export default BursaryReports;
