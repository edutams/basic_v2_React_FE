import React, { useState } from 'react';
import {
  Box,
  Card,
  Typography,
  Stack,
  MenuItem,
  TextField,
  Divider,
  Skeleton,
  Tooltip,
} from '@mui/material';
import { CalendarTodayOutlined } from '@mui/icons-material';
import ReusableGaugeChart from '@/components/shared/charts/ReusableGaugeChart';
import AcademicOverview from './AcademicOverview';
import AcademicPerformanceModal from './AcademicPerformanceModal';

const cardSx = {
  borderRadius: '8px',
  border: '1px solid',
  borderColor: 'divider',
  boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
  bgcolor: 'background.paper',
};

const SUBJECT_COLORS = [
  '#10B981',
  '#3B82F6',
  '#8B5CF6',
  '#F59E0B',
  '#06B6D4',
  '#F43F5E',
  '#84CC16',
  '#6366F1',
];

// Fixed pixel heights the bars area and the rotated-label area below it are
// built around — the gridlines are positioned as percentages of
// BAR_AREA_HEIGHT only, while the scroll container is BAR_AREA_HEIGHT +
// LABEL_AREA_HEIGHT tall so a label rotated below a bar has real room to
// sit in rather than being clipped by the container's overflowY: 'hidden'
// (needed to keep overflowX: 'auto' scrolling without a vertical scrollbar).
const BAR_AREA_HEIGHT = 135;
const LABEL_AREA_HEIGHT = 24;

// Session + Term filter — two separate dropdowns (session first, term
// second) instead of one combined "2025/2026 · 1st Term" select, same split
// pattern as the Parent Dashboard's Academic Overview filter.
const SessionTermFilter = ({
  sessions,
  sessionId,
  onSessionChange,
  terms,
  termId,
  onTermChange,
}) => {
  const selectSx = {
    minWidth: 76,
    '& .MuiInputBase-input': { fontSize: '0.7rem', fontWeight: 600, py: 0.5 },
    '& .MuiOutlinedInput-notchedOutline': { borderColor: 'divider' },
  };

  return (
    <Stack direction="row" spacing={0.5}>
      <TextField
        select
        size="small"
        value={sessionId || ''}
        onChange={(e) => onSessionChange(e.target.value)}
        sx={selectSx}
        SelectProps={{ MenuProps: { PaperProps: { sx: { maxHeight: 260 } } } }}
      >
        {sessions.map((s) => (
          <MenuItem key={s.id} value={s.id} sx={{ fontSize: '0.75rem' }}>
            {s.session_name}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        size="small"
        value={String(termId || '')}
        onChange={(e) => onTermChange(e.target.value)}
        disabled={terms.length === 0}
        sx={selectSx}
        SelectProps={{ MenuProps: { PaperProps: { sx: { maxHeight: 260 } } } }}
      >
        {terms.map((t) => (
          <MenuItem key={t.id} value={String(t.id)} sx={{ fontSize: '0.75rem' }}>
            {t.term_name}
          </MenuItem>
        ))}
      </TextField>
    </Stack>
  );
};

// Per-card skeletons
const CardSkeleton = ({ rows = 3 }) => (
  <Stack spacing={1}>
    <Skeleton variant="text" width="45%" height={16} />
    <Skeleton variant="rounded" height={110} sx={{ width: '100%' }} />
    {Array.from({ length: rows }).map((_, i) => (
      <Skeleton key={i} variant="text" width={`${70 - i * 12}%`} height={12} />
    ))}
  </Stack>
);

// Days in the Term — driven by real backend data:
//   total_school_days  – total weekdays in the term (from week_terms config)
//   days_passed        – school days elapsed so far (excl. weekends & past holidays)
//   term_end_date      – formatted end date of the last configured week
//   present / absent / late – learner's personal attendance counts
const DaysInTermCard = ({ attendance = {}, loading = false }) => {
  const absent = Number(attendance.absent || 0);
  const late = Number(attendance.late || 0);

  // All derived from the reusable getTermDayStats() backend helper.
  const schoolDays = Number(attendance.total_school_days || 0);
  const daysPassed = Number(attendance.days_passed || 0);
  const daysSpent = Number(attendance.days_spent || daysPassed);
  const daysRemaining = Number(attendance.days_remaining || Math.max(0, schoolDays - daysPassed));
  const termEndDate = attendance.term_end_date || '';
  const percentageCompleted = schoolDays > 0 ? Math.round((daysPassed / schoolDays) * 100) : 0;

  return (
    <Card
      elevation={0}
      sx={{
        ...cardSx,
        flex: { xs: '1 1 100%', md: 1 },
        p: '12px 14px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <Box>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.75}>
          <Typography fontWeight="700" sx={{ fontSize: '0.85rem', color: 'text.primary' }}>
            Days in the Term
          </Typography>
        </Stack>

        {loading ? (
          <CardSkeleton rows={3} />
        ) : schoolDays === 0 ? (
          <Typography
            sx={{ fontSize: '0.72rem', color: 'text.secondary', py: 4, textAlign: 'center' }}
          >
            No school days configured for this term yet.
          </Typography>
        ) : (
          <>
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: -0.5 }}>
              <ReusableGaugeChart
                value={percentageCompleted}
                label="Completed"
                height={300}
                width={250}
                colorRanges={[{ from: 0, to: 100, color: '#16a34a' }]}
              />
            </Box>

            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-around"
              sx={{ mt: 1.25, py: 0.5 }}
            >
              <Stack alignItems="center" spacing={0.4} sx={{ flex: 1 }}>
                <Typography fontWeight="800" sx={{ fontSize: 18, color: '#16a34a', lineHeight: 1 }}>
                  {schoolDays}
                </Typography>
                <Typography
                  sx={{
                    fontSize: '0.58rem',
                    color: 'text.secondary',
                    textAlign: 'center',
                    lineHeight: 1.2,
                    fontWeight: 600,
                  }}
                >
                  Total School Days
                </Typography>
              </Stack>

              <Divider orientation="vertical" flexItem sx={{ borderColor: 'divider', my: 0.5 }} />

              <Stack alignItems="center" spacing={0.4} sx={{ flex: 1 }}>
                <Typography fontWeight="800" sx={{ fontSize: 18, color: '#2563EB', lineHeight: 1 }}>
                  {daysSpent}
                </Typography>
                <Typography
                  sx={{
                    fontSize: '0.58rem',
                    color: 'text.secondary',
                    textAlign: 'center',
                    lineHeight: 1.2,
                    fontWeight: 600,
                  }}
                >
                  Days Spent
                </Typography>
              </Stack>

              <Divider orientation="vertical" flexItem sx={{ borderColor: 'divider', my: 0.5 }} />

              <Stack alignItems="center" spacing={0.4} sx={{ flex: 1 }}>
                <Typography fontWeight="800" sx={{ fontSize: 18, color: '#8B5CF6', lineHeight: 1 }}>
                  {daysRemaining}
                </Typography>
                <Typography
                  sx={{
                    fontSize: '0.58rem',
                    color: 'text.secondary',
                    textAlign: 'center',
                    lineHeight: 1.2,
                    fontWeight: 600,
                  }}
                >
                  Days Remaining
                </Typography>
              </Stack>

              <Divider orientation="vertical" flexItem sx={{ borderColor: 'divider', my: 0.5 }} />

              <Stack alignItems="center" spacing={0.4} sx={{ flex: 1 }}>
                <Typography fontWeight="800" sx={{ fontSize: 18, color: '#e11d48', lineHeight: 1 }}>
                  {absent + late}
                </Typography>
                <Typography
                  sx={{
                    fontSize: '0.58rem',
                    color: 'text.secondary',
                    textAlign: 'center',
                    lineHeight: 1.2,
                    fontWeight: 600,
                  }}
                >
                  Absent Days
                </Typography>
              </Stack>
            </Stack>

            <Box
              sx={{
                mt: 1.25,
                bgcolor: 'action.hover',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '6px',
                px: 1.25,
                py: 0.75,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 0.75,
              }}
            >
              <CalendarTodayOutlined sx={{ fontSize: 14, color: '#16a34a' }} />
              <Typography sx={{ fontSize: '0.7rem', color: 'text.primary', fontWeight: 600 }}>
                Term Ends: {termEndDate || 'N/A'}
              </Typography>
            </Box>
          </>
        )}
      </Box>
    </Card>
  );
};

const Analytics = ({
  academics = {},
  attendance = {},
  loading = false,
  sessions = [],
  academicSessionId = '',
  onAcademicSessionChange = () => {},
  academicTerms = [],
  academicTermId = '',
  onAcademicTermChange = () => {},
  onCardClick,
}) => {
  const subjects = Array.isArray(academics.subjects) ? academics.subjects : [];
  const [detailedResultsOpen, setDetailedResultsOpen] = useState(false);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {/* ─── ROW 1: Academic Performance & Days in the Term ─── */}
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems="stretch">
        {/* Academic Performance */}
        <Card
          elevation={0}
          sx={{
            ...cardSx,
            flex: { xs: '1 1 100%', md: 1.45 },
            p: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <Box>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
              <Box>
                <Typography
                  fontWeight="700"
                  sx={{ fontSize: '0.88rem', color: 'text.primary', lineHeight: 1.2 }}
                >
                  Academic Performance
                </Typography>
                <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', mt: 0.1 }}>
                  Your performance across all subjects
                </Typography>
              </Box>
              <SessionTermFilter
                sessions={sessions}
                sessionId={academicSessionId}
                onSessionChange={onAcademicSessionChange}
                terms={academicTerms}
                termId={academicTermId}
                onTermChange={onAcademicTermChange}
              />
            </Stack>

            {loading ? (
              <CardSkeleton rows={4} />
            ) : subjects.length === 0 ? (
              <Typography
                sx={{ fontSize: '0.72rem', color: 'text.secondary', py: 4, textAlign: 'center' }}
              >
                No results recorded for this term yet.
              </Typography>
            ) : (
              <Box sx={{ position: 'relative', pt: 0.5, pb: 0.5 }}>
                <Box
                  sx={{
                    position: 'relative',
                    height: BAR_AREA_HEIGHT + LABEL_AREA_HEIGHT,
                    ml: 3.5,
                  }}
                >
                  {/* Gridlines — positioned as percentages of BAR_AREA_HEIGHT
                      only, via this fixed-height overlay, so adding room
                      below for the rotated labels doesn't stretch them. */}
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: BAR_AREA_HEIGHT,
                    }}
                  >
                    {[100, 75, 50, 25, 0].map((val, idx) => (
                      <Box
                        key={val}
                        sx={{
                          position: 'absolute',
                          top: `${idx * 25}%`,
                          left: 0,
                          right: 0,
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <Typography
                          sx={{
                            position: 'absolute',
                            left: -30,
                            fontSize: '0.62rem',
                            color: 'text.secondary',
                            fontWeight: 500,
                          }}
                        >
                          {val}%
                        </Typography>
                        <Box
                          sx={{
                            width: '100%',
                            borderTop: '1px dashed #F3F4F6',
                          }}
                        />
                      </Box>
                    ))}
                  </Box>

                  {/* Horizontally scrollable so each subject's bar/label gets
                      fixed, readable width instead of all of them being
                      squeezed to fit the card — with more than a handful of
                      subjects, squeezed labels run into each other. Tall
                      enough (bars + label area) that overflowY: 'hidden'
                      never clips the rotated code label below each bar. */}
                  <Box
                    sx={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: BAR_AREA_HEIGHT + LABEL_AREA_HEIGHT,
                      overflowX: 'auto',
                      overflowY: 'hidden',
                    }}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'flex-end',
                        height: BAR_AREA_HEIGHT,
                        width: 'fit-content',
                        minWidth: '100%',
                        justifyContent: subjects.length <= 8 ? 'space-around' : 'flex-start',
                        gap: subjects.length <= 8 ? 0 : 1,
                        px: 0.5,
                      }}
                    >
                      {subjects.map((subj, index) => {
                        const color = SUBJECT_COLORS[index % SUBJECT_COLORS.length];
                        const code = subj.code || subj.subject;
                        return (
                          <Tooltip
                            key={subj.subject}
                            title={`${subj.subject}: ${Math.round(Number(subj.score || 0))}%`}
                            placement="top"
                            arrow
                          >
                            <Box
                              sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                height: '100%',
                                justifyContent: 'flex-end',
                                flexShrink: 0,
                                width: 36,
                                position: 'relative',
                                cursor: 'pointer',
                              }}
                            >
                              <Typography
                                fontWeight="700"
                                sx={{
                                  fontSize: '0.62rem',
                                  color: 'text.secondary',
                                  mb: 0.2,
                                }}
                              >
                                {Math.round(Number(subj.score || 0))}%
                              </Typography>

                              <Box
                                sx={{
                                  width: 16,
                                  height: `${Math.min(100, Number(subj.score || 0))}%`,
                                  bgcolor: color,
                                  borderRadius: '3px 3px 0 0',
                                  transition: 'height 0.3s ease',
                                  '&:hover': { opacity: 0.8 },
                                }}
                              />

                              {/* Rotated subject-code label — the full
                                  subject name only shows on hover (Tooltip
                                  above), since many names are too long to
                                  fit under a bar. */}
                              <Box
                                sx={{
                                  position: 'absolute',
                                  top: '100%',
                                  left: 0,
                                  right: 0,
                                  display: 'flex',
                                  justifyContent: 'center',
                                  mt: 0.25,
                                }}
                              >
                                <Typography
                                  noWrap
                                  sx={{
                                    fontSize: '0.62rem',
                                    color: 'text.secondary',
                                    fontWeight: 600,
                                    transform: 'rotate(-45deg)',
                                    transformOrigin: 'top center',
                                    maxWidth: 56,
                                  }}
                                >
                                  {code}
                                </Typography>
                              </Box>
                            </Box>
                          </Tooltip>
                        );
                      })}
                    </Box>
                  </Box>
                </Box>
              </Box>
            )}
          </Box>

          <Box>
            <Divider sx={{ mt: 1.5, mb: 0.75, borderColor: 'divider' }} />
            <Typography
              onClick={() => setDetailedResultsOpen(true)}
              sx={{
                fontSize: '0.72rem',
                color: '#2563EB',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-block',
                '&:hover': { textDecoration: 'underline' },
              }}
            >
              View detailed results →
            </Typography>
          </Box>
        </Card>

        {/* Days in the Term — always the active/current session term, no filter */}
        <DaysInTermCard attendance={attendance} loading={loading} />
      </Stack>

      {/* ─── ROW 2: Academic Overview (spans full width) ─── */}
      <AcademicOverview data={academics} onCardClick={onCardClick} />

      <AcademicPerformanceModal
        open={detailedResultsOpen}
        onClose={() => setDetailedResultsOpen(false)}
        sessionTermId={academicTermId}
      />
    </Box>
  );
};

export default Analytics;
