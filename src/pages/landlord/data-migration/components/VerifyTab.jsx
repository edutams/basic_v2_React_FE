import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { IconCircleCheck, IconAlertTriangle, IconFileCheck, IconAlertCircle, IconListDetails } from '@tabler/icons-react';
import StatCard from '@/components/shared/StatCard';
import SectionPaper from '@/pages/tenant/data-migration/components/SectionPaper';
import { DATA_TYPE_BY_KEY } from '@/pages/tenant/data-migration/domainTypes';
import {
  fetchMigrationStatus,
  fetchMigrationHistory,
  checkDomainState,
  triggerMigration,
  retryDomain,
} from '@/api/landlord/dataMigration/dataMigrationApi';

const POLL_INTERVAL_MS = 5000;

// Same "has this genuinely stopped, not just mid self-chain handoff"
// reasoning as MigrateTab.jsx's own identical helper — see its comment for
// the full story (a real run sat at 'paused' for over a week with no way
// to unstick it from here either).
const STUCK_PAUSED_THRESHOLD_MS = 30000;

const isStuckPaused = (run) => {
  if (run?.status !== 'paused' || !run?.updated_at) {
    return false;
  }

  return Date.now() - new Date(run.updated_at).getTime() > STUCK_PAUSED_THRESHOLD_MS;
};

const statusChip = (status, dryRun) => {
  // A dry run that "completed" never wrote anything — showing it with the
  // same green "completed" chip a real run gets is exactly what made a
  // user read the Run History/Verify screen as "this data is already
  // migrated" when it wasn't (confirmed live, 2026-11-11). Dry runs get
  // their own distinct amber "Dry run" chip instead, regardless of status,
  // so the one thing a user glances at can never be mistaken for a real
  // completed migration.
  if (dryRun) {
    return <Chip size="small" label="Preview" sx={{ bgcolor: '#FEF3C7', color: '#B45309', fontWeight: 700, fontSize: 11, height: 22 }} />;
  }

  const map = {
    completed: { bg: '#DCFCE7', color: '#15803D' },
    failed: { bg: '#FEF2F2', color: '#DC2626' },
    running: { bg: '#DBEAFE', color: '#1D4ED8' },
    pending: { bg: '#F1F5F9', color: '#64748b' },
  };
  const style = map[status] || map.pending;

  return <Chip size="small" label={status || 'unknown'} sx={{ bgcolor: style.bg, color: style.color, fontWeight: 700, fontSize: 11, height: 22, textTransform: 'capitalize' }} />;
};

// Real incident, 2026-12-16: a user directly asked for this after seeing a
// wall of issues mixing genuinely harmless V1 duplicate records in with an
// actual coding bug, with nothing telling them apart. "Duplicate" means V1
// itself had the same record twice — nothing lost, safe to ignore.
// "Missing dependency" means re-running the thing it depends on (then this
// domain) will pick it up. "Needs a fix" is the one worth actually raising.
const ISSUE_CATEGORY_META = {
  duplicate: { label: 'Duplicate — safe to ignore', bg: '#F1F5F9', color: '#475569' },
  missing_dependency: { label: 'Missing dependency', bg: '#FEF3C7', color: '#B45309' },
  other: { label: 'Needs a fix', bg: '#FEF2F2', color: '#DC2626' },
};

const issueCategoryChip = (category) => {
  const meta = ISSUE_CATEGORY_META[category] || ISSUE_CATEGORY_META.other;

  return <Chip size="small" label={meta.label} sx={{ bgcolor: meta.bg, color: meta.color, fontWeight: 700, fontSize: 11, height: 22 }} />;
};

const VerifyTab = ({ tenantId, selectedDomains, onStartNewRun }) => {
  const [runsByDomain, setRunsByDomain] = useState({});
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmNewRun, setConfirmNewRun] = useState(false);
  // migration-hardening Step 2/3 — the reconciled MigrationDomainState per
  // domain, once "Check now" has actually been run for it this session.
  // Not fetched up front for every domain on load — reconciliation
  // re-scans all of V1, so it's deliberately only ever run on demand.
  const [domainStates, setDomainStates] = useState({});
  const [busyDomain, setBusyDomain] = useState(null);
  const [fillGapsDomain, setFillGapsDomain] = useState(null);
  const [fillGapsStarted, setFillGapsStarted] = useState({});

  // Polls, rather than a one-shot fetch-on-mount — confirmed live,
  // 2026-12-16: a domain that was still genuinely stuck/progressing in the
  // background (a batchable run between batches, or a freshly-clicked
  // "Retry"/"Fill gaps") never updated on this screen at all unless you
  // left and came back, which read as "is this even updated?" when it
  // simply never re-fetched after its first load.
  useEffect(() => {
    let stopped = false;

    const poll = async () => {
      try {
        const [statusResults, historyRes] = await Promise.all([
          Promise.all(selectedDomains.map((domain) => fetchMigrationStatus(tenantId, domain))),
          fetchMigrationHistory(tenantId),
        ]);

        if (stopped) {
          return;
        }

        const byDomain = {};
        statusResults.forEach((res, i) => {
          byDomain[selectedDomains[i]] = res?.data;
        });
        setRunsByDomain(byDomain);
        setHistory(historyRes?.data?.data || []);
      } catch {
        // Swallowed — a transient failed poll just tries again next tick.
      } finally {
        if (!stopped) {
          setLoading(false);
        }
      }
    };

    setLoading(true);
    poll();
    const interval = setInterval(poll, POLL_INTERVAL_MS);

    return () => {
      stopped = true;
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantId, selectedDomains]);

  // Same manual circuit-breaker MigrateTab.jsx's own identical handler
  // uses — reusable here too, since a domain can sit genuinely stuck at
  // 'paused' with nothing redispatching it regardless of which screen
  // you're looking at it from.
  const handleRetry = async (domain) => {
    setBusyDomain(domain);
    try {
      await retryDomain(tenantId, domain);
    } finally {
      setBusyDomain(null);
    }
  };

  const handleCheckNow = async (domain) => {
    setBusyDomain(domain);
    try {
      const res = await checkDomainState(tenantId, domain);
      setDomainStates((prev) => ({ ...prev, [domain]: res?.data }));
    } finally {
      setBusyDomain(null);
    }
  };

  const handleFillGaps = async (domain) => {
    setFillGapsDomain(null);
    setBusyDomain(domain);
    try {
      // Always keep_v2 — Fill gaps only ever creates rows whose V1 id has
      // no link yet; it never updates or deletes an existing row, which is
      // exactly why this needs only a simple confirmation, not the
      // super_admin+reason gate always_v1/update_if_changed requires.
      await triggerMigration(tenantId, { domain, dryRun: false, conflictStrategy: 'keep_v2' });
      setFillGapsStarted((prev) => ({ ...prev, [domain]: true }));
    } finally {
      setBusyDomain(null);
    }
  };

  const runs = selectedDomains.map((domain) => runsByDomain[domain]).filter(Boolean);
  const totalMigrated = runs.reduce((sum, run) => sum + (run.migrated_count || 0), 0);
  const totalSkipped = runs.reduce((sum, run) => sum + (run.skipped_count || 0), 0);
  const totalErrors = runs.reduce((sum, run) => sum + (run.error_count || 0), 0);
  const anyFailed = runs.some((run) => run.status === 'failed');
  // The most recent run for a domain can be a dry run — fetchMigrationStatus()
  // returns whichever run that was, dry or real, with nothing in the shape
  // itself flagging it. Without this check the banner below said "Migration
  // complete" / "Every eligible record copied cleanly" off a dry run that
  // never wrote anything, which read as the data already being migrated
  // (confirmed live, 2026-11-11, directly from a user's own Review &
  // Configure dry run).
  const anyDryRun = runs.some((run) => run.dry_run);

  const allIssues = selectedDomains.flatMap((domain) => {
    const run = runsByDomain[domain];
    return (run?.issues || []).map((issue) => ({ ...issue, domain }));
  });

  const issueCategoryCounts = allIssues.reduce((counts, issue) => {
    const category = issue.category || 'other';
    counts[category] = (counts[category] || 0) + 1;
    return counts;
  }, {});

  return (
    <Box>
      <SectionPaper sx={{ mb: 1.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: '10px',
              bgcolor: anyFailed ? '#FEF2F2' : anyDryRun ? '#FEF3C7' : '#DCFCE7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            {anyFailed ? (
              <IconAlertTriangle size={22} color="#DC2626" />
            ) : anyDryRun ? (
              <IconListDetails size={22} color="#B45309" />
            ) : (
              <IconCircleCheck size={22} color="#16A34A" />
            )}
          </Box>
          <Box>
            <Typography sx={{ fontSize: 17, fontWeight: 800 }}>
              {anyFailed ? 'Migration finished with errors' : anyDryRun ? 'Dry run complete — nothing written yet' : 'Migration complete'}
            </Typography>
            <Typography sx={{ fontSize: 12.5, color: '#64748b' }}>
              {anyDryRun
                ? 'This was a preview only. Nothing in V2 has changed — run it again without "dry run" to actually copy this data.'
                : totalErrors > 0
                  ? `${totalErrors} record${totalErrors === 1 ? '' : 's'} couldn't be copied — see "Items to follow up" below.`
                  : 'Every eligible record copied cleanly.'}
            </Typography>
          </Box>
        </Box>
      </SectionPaper>

      <Grid container spacing={1.5} sx={{ mb: 1.5 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <StatCard align="left" icon={IconFileCheck} colorIndex={1} loading={loading} count={totalMigrated.toLocaleString()} label={anyDryRun ? 'Would copy (dry run)' : 'Copied'}
            reserveProgressRow={false}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <StatCard align="left" icon={IconListDetails} colorIndex={2} loading={loading} count={totalSkipped.toLocaleString()} label="Skipped" subtitle="Already in V2 or unresolved"
            reserveProgressRow={false}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <StatCard align="left" icon={IconAlertCircle} colorIndex={4} accent loading={loading} count={totalErrors.toLocaleString()} label="Not copied" subtitle="Need a fix in V1"
            reserveProgressRow={false}
          />
        </Grid>
      </Grid>

      <Grid container spacing={1.5}>
        <Grid size={{ xs: 12, md: 8 }}>
          <SectionPaper title="Results by data type">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontSize: 11, fontWeight: 700, color: '#94a3b8' }}>DATA TYPE</TableCell>
                  <TableCell align="right" sx={{ fontSize: 11, fontWeight: 700, color: '#94a3b8' }}>COPIED</TableCell>
                  <TableCell align="right" sx={{ fontSize: 11, fontWeight: 700, color: '#94a3b8' }}>ELIGIBLE</TableCell>
                  <TableCell sx={{ fontSize: 11, fontWeight: 700, color: '#94a3b8' }}>STATUS</TableCell>
                  <TableCell sx={{ fontSize: 11, fontWeight: 700, color: '#94a3b8' }}>RECONCILED</TableCell>
                  <TableCell sx={{ fontSize: 11, fontWeight: 700, color: '#94a3b8' }} />
                </TableRow>
              </TableHead>
              <TableBody>
                {selectedDomains.map((domain) => {
                  const run = runsByDomain[domain];
                  const state = domainStates[domain];
                  const isBusy = busyDomain === domain;

                  return (
                    <TableRow key={domain}>
                      <TableCell sx={{ fontSize: 13 }}>{DATA_TYPE_BY_KEY[domain]?.name || domain}</TableCell>
                      <TableCell align="right" sx={{ fontSize: 13 }}>{(run?.migrated_count || 0).toLocaleString()}</TableCell>
                      <TableCell align="right" sx={{ fontSize: 13 }}>{(run?.eligible_count || 0).toLocaleString()}</TableCell>
                      <TableCell>
                        {statusChip(run?.status, run?.dry_run)}
                        {run?.status === 'running' && run?.current_step_label && (
                          <Typography sx={{ fontSize: 11, color: '#2563EB', mt: 0.25 }}>
                            {run.current_step_label}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell sx={{ fontSize: 12.5 }}>
                        {state ? (
                          <Chip
                            size="small"
                            label={state.status}
                            sx={{
                              bgcolor: state.status === 'completed' ? '#DCFCE7' : '#FEF3C7',
                              color: state.status === 'completed' ? '#15803D' : '#B45309',
                              fontWeight: 700,
                              fontSize: 11,
                              height: 22,
                              textTransform: 'capitalize',
                            }}
                          />
                        ) : (
                          <Typography sx={{ fontSize: 12, color: '#94a3b8' }}>Not checked yet</Typography>
                        )}
                        {fillGapsStarted[domain] && (
                          <Typography sx={{ fontSize: 11, color: '#2563EB', mt: 0.25 }}>
                            Filling gaps — check again shortly.
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                          {(run?.status === 'failed' || isStuckPaused(run)) && (
                            <Button
                              size="small"
                              color="warning"
                              onClick={() => handleRetry(domain)}
                              disabled={isBusy}
                              sx={{ textTransform: 'none', fontSize: 11.5, fontWeight: 700, minWidth: 0, px: 1 }}
                            >
                              {isBusy ? '…' : 'Retry'}
                            </Button>
                          )}
                          <Button
                            size="small"
                            onClick={() => handleCheckNow(domain)}
                            disabled={isBusy}
                            sx={{ textTransform: 'none', fontSize: 11.5, fontWeight: 600, minWidth: 0, px: 1 }}
                          >
                            {isBusy ? '…' : 'Check now'}
                          </Button>
                          <Button
                            size="small"
                            onClick={() => setFillGapsDomain(domain)}
                            disabled={isBusy}
                            sx={{ textTransform: 'none', fontSize: 11.5, fontWeight: 600, minWidth: 0, px: 1 }}
                          >
                            {state?.status === 'completed' ? 'Check & fill gaps' : 'Fill gaps'}
                          </Button>
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </SectionPaper>

          <SectionPaper title={`Items to follow up (${allIssues.length})`} sx={{ mt: 1.5 }}>
            {allIssues.length === 0 ? (
              <Typography sx={{ fontSize: 13, color: '#64748b' }}>Nothing to follow up on.</Typography>
            ) : (
              <>
                <Typography sx={{ fontSize: 12.5, color: '#64748b', mb: 1 }}>
                  {[
                    issueCategoryCounts.duplicate ? `${issueCategoryCounts.duplicate} duplicate (V1 had the same record twice — nothing lost, safe to ignore)` : null,
                    issueCategoryCounts.missing_dependency ? `${issueCategoryCounts.missing_dependency} waiting on another data type — re-run that one, then this one, to pick these up` : null,
                    issueCategoryCounts.other ? `${issueCategoryCounts.other} that need a real fix` : null,
                  ].filter(Boolean).join(' · ')}
                </Typography>
                {/* Scrolls within a fixed height instead of pushing the page
                    out indefinitely — a domain with hundreds of per-row
                    issues (duplicate-key clashes, unresolved links, etc.)
                    used to make this list just keep growing the page forever. */}
                <Box sx={{ maxHeight: 420, overflow: 'auto' }}>
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontSize: 11, fontWeight: 700, color: '#94a3b8' }}>DATA TYPE</TableCell>
                        <TableCell sx={{ fontSize: 11, fontWeight: 700, color: '#94a3b8' }}>ISSUE</TableCell>
                        <TableCell sx={{ fontSize: 11, fontWeight: 700, color: '#94a3b8' }}>REASON</TableCell>
                        <TableCell sx={{ fontSize: 11, fontWeight: 700, color: '#94a3b8' }}>SEVERITY</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {allIssues.map((issue, idx) => (
                        <TableRow key={`${issue.domain}-${issue.source_table}-${issue.source_id}-${idx}`}>
                          <TableCell sx={{ fontSize: 13 }}>{DATA_TYPE_BY_KEY[issue.domain]?.name || issue.domain}</TableCell>
                          <TableCell sx={{ fontSize: 13 }}>{issue.message}</TableCell>
                          <TableCell sx={{ fontSize: 12.5 }}>{issueCategoryChip(issue.category)}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, textTransform: 'capitalize', color: issue.issue_type === 'error' ? '#DC2626' : '#D97706' }}>
                            {issue.issue_type}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Box>
              </>
            )}
          </SectionPaper>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <SectionPaper
              title="Run it again"
              subtitle="Adding a data type you didn't migrate the first time? Start a fresh pass from Review & configure — it only fills in what's missing, never changes or removes what's already there."
            >
              <Button variant="contained" onClick={() => setConfirmNewRun(true)} sx={{ textTransform: 'none', fontWeight: 700 }}>
                Start a new run
              </Button>
            </SectionPaper>

            <SectionPaper title="Run history">
              {history.length === 0 ? (
                <Typography sx={{ fontSize: 12.5, color: '#64748b' }}>No runs yet.</Typography>
              ) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                  {history.slice(0, 8).map((run) => (
                    <Box key={run.id} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                          {DATA_TYPE_BY_KEY[run.domain]?.name || run.domain}
                        </Typography>
                        <Typography sx={{ fontSize: 12, color: '#64748b' }}>
                          {run.started_at ? new Date(run.started_at).toLocaleString() : '—'}
                        </Typography>
                      </Box>
                      {statusChip(run.status, run.dry_run)}
                    </Box>
                  ))}
                </Box>
              )}
            </SectionPaper>
          </Box>
        </Grid>
      </Grid>

      <Dialog open={confirmNewRun} onClose={() => setConfirmNewRun(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconAlertTriangle size={20} color="#2563EB" />
          Start a new run?
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: 13.5 }}>
            This takes you back to Review & configure for another pass. It only fills in what's missing — nothing
            already migrated is changed or duplicated.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirmNewRun(false)} sx={{ textTransform: 'none', fontWeight: 600 }}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              setConfirmNewRun(false);
              onStartNewRun();
            }}
            variant="contained"
            sx={{ textTransform: 'none', fontWeight: 700 }}
          >
            Yes, start a new run
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(fillGapsDomain)} onClose={() => setFillGapsDomain(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconCircleCheck size={20} color="#16A34A" />
          Fill gaps for {DATA_TYPE_BY_KEY[fillGapsDomain]?.name || fillGapsDomain}?
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: 13.5 }}>
            This only creates records that are missing in V2 — it never changes or removes anything already there.
            Safe to run anytime, including on a domain that already shows "Completed."
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setFillGapsDomain(null)} sx={{ textTransform: 'none', fontWeight: 600 }}>
            Cancel
          </Button>
          <Button onClick={() => handleFillGaps(fillGapsDomain)} variant="contained" sx={{ textTransform: 'none', fontWeight: 700 }}>
            Yes, fill gaps
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default VerifyTab;
