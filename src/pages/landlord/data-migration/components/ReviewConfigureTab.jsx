import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  Link,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import { IconArrowLeft, IconAlertTriangle } from '@tabler/icons-react';
import SectionPaper from '@/pages/tenant/data-migration/components/SectionPaper';
import {
  DATA_TYPES,
  DATA_TYPE_BY_KEY,
  SETTLED_RUN_STATUSES,
  dependencyNames,
} from '@/pages/tenant/data-migration/domainTypes';
import {
  triggerMigration,
  fetchMigrationStatus,
  fetchMigrationSummary,
  fetchCompletedDomains,
  startPlan,
} from '@/api/landlord/dataMigration/dataMigrationApi';

// migration-hardening Step 3 item 2 — always_v1/update_if_changed can
// overwrite or delete real, already-migrated V2 data; the backend now
// rejects either from anyone but a platform super_admin, with a required
// reason. A normal migration never needs them — keep_v2 already means
// "fill in anything missing, never touch what's there" — so this screen
// doesn't offer a general choice. The one exception is the super-admin-only
// "force re-check" toggle further down, which switches the whole screen to
// update_if_changed specifically so an already-migrated domain can be
// re-selected and re-synced against newer V1 data — see isSuperAdmin below.
const CONFLICT_STRATEGY = 'keep_v2';
const FORCE_RERUN_STRATEGY = 'update_if_changed';

// Same localStorage key AuthContext already writes at login (see
// AgentContext/auth.jsx) — there's no role surfaced through the
// PermissionContext today, only flat permission strings, so this reads the
// one place roles actually live. The backend is the real authority
// regardless (DataMigrationController::trigger()/startPlan() both reject
// update_if_changed/always_v1 from anyone without the super_admin role) —
// this only decides whether to show the control at all.
const isSuperAdmin = () => {
  try {
    return JSON.parse(localStorage.getItem('roles') || '[]').includes('super_admin');
  } catch {
    return false;
  }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// Widened from 2s — confirmed live, 2026-11-11: a dry run across several
// domains routinely outlasted the old 2s/150-attempt window, and at 2s
// that meant 150+ requests just to find out it was still running. A
// slower interval over the same real-world wait cuts request volume
// without losing responsiveness (nobody's watching closely enough to
// notice the difference between a 2s and 4s refresh).
const POLL_INTERVAL_MS = 4000;

/** Rough, conservative estimate only — labeled "~" everywhere it's shown,
 * never claimed as exact. Based on how fast the domains built so far
 * actually ran against real V1 data (sessions/classes/subjects/staff:
 * low hundreds of records in a few seconds), not a real benchmark across
 * every domain yet. */
const RECORDS_PER_SECOND_ESTIMATE = 50;

const estimateDuration = (recordCount) => {
  if (!recordCount) {
    return null;
  }
  const seconds = Math.max(5, Math.ceil(recordCount / RECORDS_PER_SECOND_ESTIMATE));
  if (seconds < 60) {
    return `~${seconds} second${seconds === 1 ? '' : 's'}`;
  }
  const minutes = Math.ceil(seconds / 60);
  return `~${minutes} minute${minutes === 1 ? '' : 's'}`;
};
// Safety cap, not a tuning knob: if something never settles (a stalled
// queue worker, a genuinely huge domain), this stops hammering the server
// forever — confirmed live, 2026-11-10, that an unbounded loop here is a
// real problem, not a hypothetical one. Giving up here no longer shows an
// alarming "failed" message (see the catch block below) — Run History is
// reachable at any time now, so this is just "stop watching from this
// screen," not a dead end.
const MAX_POLL_ATTEMPTS = 90; // ~6 minutes at POLL_INTERVAL_MS

const ReviewConfigureTab = ({
  tenantId,
  school,
  selectedDomains,
  setSelectedDomains,
  dependencyGraph = {},
  onBack,
  onContinue,
  onViewRunHistory,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [summary, setSummary] = useState(null);
  // Which domains have a completed REAL run — null until loaded, so a row
  // isn't shown as blocked for a split second before this arrives.
  const [completedDomains, setCompletedDomains] = useState(null);
  // Per-domain duplicate/missing_dependency/other issue counts, so "Some
  // data didn't fully migrate" can say why instead of just looking like a
  // bug — mirrors VerifyTab's issue categorization.
  const [issueReasons, setIssueReasons] = useState({});
  const [dryRunResults, setDryRunResults] = useState({});
  const [dryRunLoading, setDryRunLoading] = useState(false);
  const [dryRunError, setDryRunError] = useState('');
  const [dryRunTimedOut, setDryRunTimedOut] = useState(false);
  const [hasRunDryRun, setHasRunDryRun] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState('');
  // Which action is pending confirmation — 'dry_run' | 'migrate' | null —
  // rather than two separate dialogs, since every action the admin clicks
  // here needs the same "confirm before it happens" treatment.
  const [confirmAction, setConfirmAction] = useState(null);

  // Super-admin-only escape hatch for "V1 has new/changed data since this
  // school was already migrated" — off by default, and only ever rendered
  // for a super_admin (see isSuperAdmin() above), so this never changes
  // behavior for a normal migration.
  const canForceRerun = isSuperAdmin();
  const [forceRerunMode, setForceRerunMode] = useState(false);
  const [forceRerunReason, setForceRerunReason] = useState('');
  const forceRerunReasonValid = !forceRerunMode || forceRerunReason.trim().length >= 10;
  const conflictStrategy = forceRerunMode ? FORCE_RERUN_STRATEGY : CONFLICT_STRATEGY;

  // A row's dependencies are satisfied once every domain in its waitsFor
  // list has a completed REAL run (a dry run never counts) — mirrors
  // MigrationRun::unsatisfiedDependencies() server-side exactly, so the UI
  // never offers something the backend would reject anyway. Returns []
  // (nothing blocking) until completedDomains has actually loaded, so a
  // row isn't shown as blocked for a split second on first render.
  //
  // completedDomains[key] is `true`, the string `'incomplete'`, or `false`
  // (see completedDomains() endpoint's own docblock) — `!completedDomains[key]`
  // is only true for the `false` case, since a non-empty string is always
  // truthy in JS. That's deliberate, not an oversight: changed 2026-11-17,
  // directly requested — a dependency that's genuinely attempted (even if
  // not perfectly reconciled) already satisfies this check with no extra
  // code needed here; only the chip label below needs to tell "Migrated"
  // apart from "Some data didn't fully migrate".
  const unsatisfiedDependencies = (row) =>
    completedDomains
      ? (dependencyGraph[row.key] || []).filter((key) => !completedDomains[key])
      : [];

  // "Some data didn't fully migrate" read as a bug on its own — directly
  // flagged, 2026-12-17: most of the time it's just V1 having duplicate
  // records (nothing lost) or a row waiting on another domain to migrate
  // first, not a real problem. Mirrors VerifyTab's issue categorization.
  const describeIssueReasons = (domainKey) => {
    const counts = issueReasons[domainKey];

    if (!counts) {
      return 'Some records in V1 didn’t carry over cleanly.';
    }

    const parts = [];

    if (counts.duplicate > 0) {
      parts.push(`${counts.duplicate} duplicate record${counts.duplicate === 1 ? '' : 's'} in V1 — nothing lost, safe to ignore`);
    }

    if (counts.missing_dependency > 0) {
      parts.push(`${counts.missing_dependency} waiting on another data type — re-run that one, then this one`);
    }

    if (counts.other > 0) {
      parts.push(`${counts.other} that may need a real fix`);
    }

    return parts.length > 0 ? parts.join(' · ') : 'Some records in V1 didn’t carry over cleanly.';
  };

  // A domain that already has a completed REAL run is never selectable —
  // confirmed live, 2026-11-14: nothing stopped an already-finished
  // domain from being re-checked (or left checked) and re-triggered,
  // which wipes its real progress and migrates it again from scratch for
  // no reason. A genuine need to redo one (e.g. "fixed something in V1")
  // is an explicit, separate action, not a plain checkbox anyone could
  // tick by accident — that explicit action is forceRerunMode below, which
  // only a super_admin can ever turn on, and only re-syncs changed/new V1
  // records (update_if_changed), never wipes what's already in V2.
  const isRowSelectable = (row) =>
    row.available &&
    unsatisfiedDependencies(row).length === 0 &&
    (forceRerunMode || !completedDomains?.[row.key]);

  const toggleDomain = (key) => {
    const row = DATA_TYPE_BY_KEY[key];
    if (row && !isRowSelectable(row)) {
      return;
    }
    setSelectedDomains((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const availableDomainKeys = DATA_TYPES.filter((row) => isRowSelectable(row)).map(
    (row) => row.key,
  );
  const allAvailableSelected =
    availableDomainKeys.length > 0 &&
    availableDomainKeys.every((key) => selectedDomains.includes(key));
  const someAvailableSelected = availableDomainKeys.some((key) => selectedDomains.includes(key));

  const toggleAllDomains = () => {
    setSelectedDomains(allAvailableSelected ? [] : availableDomainKeys);
  };

  useEffect(() => {
    fetchMigrationSummary(tenantId)
      .then((res) => {
        if (res?.status) {
          setSummary(res.data);
        }
      })
      .catch(() => {
        // Non-fatal — the estimate just won't show if this fails; the
        // dry run itself doesn't depend on it.
      });

    fetchCompletedDomains(tenantId)
      .then((res) => {
        if (res?.status) {
          setCompletedDomains(res.data);
          setIssueReasons(res.issue_reasons || {});
        }
      })
      .catch(() => {
        // Non-fatal — rows just won't be dependency-gated if this fails,
        // same fallback posture as the summary fetch above.
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantId]);

  // Prunes any already-selected domain that's no longer actually
  // selectable the moment completedDomains loads or changes — confirmed
  // live, 2026-11-11: a domain selected before this status was known (or
  // before another domain's dependency was satisfied) stayed selected in
  // state forever even once its checkbox rendered as disabled/"Locked",
  // since disabling the checkbox only blocks NEW selections — it never
  // reconciles one already sitting in selectedDomains. The confirm-dry-run
  // dialog (and the actual trigger loop) read selectedDomains directly, so
  // a stale locked domain kept showing up there as if it would really run.
  // isRowSelectable() now excludes a completed domain outright (see its
  // own comment above), so this same pass also continuously keeps a
  // completed domain out of selectedDomains — no separate one-time pass
  // needed for that case anymore.
  useEffect(() => {
    if (!completedDomains) {
      return;
    }

    setSelectedDomains((prev) =>
      prev.filter((key) => {
        const row = DATA_TYPE_BY_KEY[key];
        return row && isRowSelectable(row);
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completedDomains, forceRerunMode]);

  const selectedRecordEstimate = selectedDomains.reduce(
    (sum, domain) => sum + (summary?.[domain]?.in_v1 || 0),
    0,
  );
  const dryRunEstimate = estimateDuration(selectedRecordEstimate);

  // DATA_TYPES is already listed in dependency order (STAGE2_PLAN.md §12 —
  // e.g. Classes before Subjects, Subjects before Results). Selecting
  // several dependent domains together and firing them all at once (the
  // old Promise.all below) meant a later domain's job could start, and
  // even finish, before an earlier one it depends on had actually
  // committed anything — confirmed live, 2026-11-11: a dry run of
  // Classes+Subjects together left every Subjects row unable to find the
  // Programme Classes was supposed to have just created, since nothing
  // from one domain's job is guaranteed to exist yet when a sibling
  // domain's own separate job starts. Each domain here now runs to
  // completion (triggered, then polled until settled) before the next
  // one is even triggered.
  const orderByDependency = (domains) => {
    const order = DATA_TYPES.map((t) => t.key);
    return [...domains].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  };

  const pollUntilSettled = async (domains) => {
    // migration-hardening Step 4 — purely read-only now. A batchable
    // domain used to sit at 'paused' until THIS screen fired another
    // trigger() to continue it; the self-chaining job now does that
    // entirely on its own (MigrateTenantDataJob redispatches itself the
    // moment one batch finishes), regardless of dry_run — so all this
    // loop needs to do is keep checking until every domain settles.
    for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
      // Each domain's status check fails independently — see
      // MigrateTab.jsx's own identical fix for why: one domain erroring
      // used to reject the whole Promise.all, freezing every other,
      // perfectly fine domain's display along with it.
      const results = await Promise.all(
        domains.map((domain) =>
          fetchMigrationStatus(tenantId, domain)
            .then((res) => res?.data)
            .catch(() => null),
        ),
      );
      const byDomain = {};
      results.forEach((data, i) => {
        byDomain[domains[i]] = data;
      });
      setDryRunResults((prev) => ({ ...prev, ...byDomain }));

      const allSettled = domains.every((domain) =>
        SETTLED_RUN_STATUSES.includes(byDomain[domain]?.status),
      );
      if (allSettled) {
        return byDomain;
      }

      // A batch-aware domain (BatchableDomainMigrator) parks at
      // status=paused between batches — the self-chaining job
      // (MigrateTenantDataJob) redispatches itself to continue, entirely
      // on its own, regardless of dry_run. Nothing here needs to ask it
      // to continue; this loop only ever watches.
      await sleep(POLL_INTERVAL_MS);
    }

    const timeoutError = new Error(
      'This is taking longer than this screen watches for — it may well still be finishing in the background. Check Run History below rather than waiting here.',
    );
    timeoutError.isTimeout = true;
    throw timeoutError;
  };

  const runDryRun = async () => {
    setConfirmAction(null);

    if (selectedDomains.length === 0) {
      return;
    }

    setDryRunLoading(true);
    setDryRunError('');
    setDryRunTimedOut(false);
    setHasRunDryRun(false);
    setStartError('');

    try {
      for (const domain of orderByDependency(selectedDomains)) {
        await triggerMigration(tenantId, {
          domain,
          dryRun: true,
          conflictStrategy,
          reason: forceRerunMode ? forceRerunReason.trim() : undefined,
        });
        await pollUntilSettled([domain]);
      }
      setHasRunDryRun(true);
    } catch (err) {
      // pollUntilSettled() throws a plain Error (no `.response`) when
      // polling itself times out — that message ("still running, check
      // Run history") is the useful one; a real backend failure carries
      // `err.response.data.message` instead. Checking only the axios
      // shape meant a polling-timeout (confirmed live with the fuller
      // 17-domain dry run: easily longer than the ~2 minute poll window)
      // silently showed the generic "failed" message instead, making an
      // in-progress run look like an outright failure.
      setDryRunTimedOut(Boolean(err?.isTimeout));
      setDryRunError(err?.response?.data?.message || err?.message || 'Failed to run the dry run.');
    } finally {
      setDryRunLoading(false);
    }
  };

  const startMigration = async () => {
    setConfirmAction(null);
    setStarting(true);
    setStartError('');

    try {
      // migration-hardening Step 4 — ONE call creates ONE plan covering
      // every selected domain; the server itself works out which ones can
      // start immediately and which must wait for a dependency also in
      // this selection, then cascades into the rest entirely on its own
      // (DataMigrationService::createPlan()/advancePlan()) — this screen
      // no longer orders, filters, or waits for anything itself.
      //
      // Filtered against completedDomains again here, not just relying on
      // isRowSelectable() having kept selectedDomains clean — this is the
      // one place that actually wipes and redoes real data, so it gets
      // its own belt-and-braces check rather than trusting state alone.
      // forceRerunMode is the one deliberate exception: that's the whole
      // point of the toggle — re-include a domain already marked done so
      // it gets re-synced (update_if_changed) against newer V1 data.
      const domainsToMigrate = forceRerunMode
        ? selectedDomains
        : selectedDomains.filter((domain) => !completedDomains?.[domain]);

      await startPlan(tenantId, {
        selectedDomains: domainsToMigrate,
        conflictStrategy,
        reason: forceRerunMode ? forceRerunReason.trim() : undefined,
      });
      onContinue();
    } catch (err) {
      setStartError(
        err?.response?.data?.message || err?.message || 'Failed to start the migration.',
      );
    } finally {
      setStarting(false);
    }
  };

  // Falls back to the scan-time V1 count (summary) when a domain has no
  // dry-run result at all — confirmed live, 2026-11-13: dry run is no
  // longer a required step before migrating, so the confirm-migration
  // dialog's "records to be copied" can't assume dryRunResults is
  // populated. Errors stay 0 in that fallback case, correctly — there's
  // genuinely no error count to show until the real run actually runs.
  const totals = selectedDomains.reduce(
    (acc, domain) => {
      const run = dryRunResults[domain];

      if (!run) {
        return { eligible: acc.eligible + (summary?.[domain]?.in_v1 || 0), errors: acc.errors };
      }

      return {
        eligible: acc.eligible + (run.eligible_count || 0),
        errors: acc.errors + (run.error_count || 0),
      };
    },
    { eligible: 0, errors: 0 },
  );

  const allIssues = selectedDomains.flatMap((domain) => {
    const run = dryRunResults[domain];
    return (run?.issues || []).map((issue) => ({ ...issue, domain }));
  });

  return (
    <Box>
      <Link
        component="button"
        onClick={onBack}
        underline="none"
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.5,
          fontSize: 13,
          fontWeight: 600,
          mb: 1,
        }}
      >
        <IconArrowLeft size={15} /> Back to scan
      </Link>

      {canForceRerun && (
        <Box
          sx={{
            mb: 1.5,
            p: 1.5,
            border: '1px solid',
            borderColor: forceRerunMode ? '#F59E0B' : isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0',
            borderRadius: 1.5,
            bgcolor: forceRerunMode
              ? isDark
                ? 'rgba(245,158,11,0.08)'
                : '#FFFBEB'
              : 'transparent',
          }}
        >
          <FormControlLabel
            control={
              <Switch
                checked={forceRerunMode}
                onChange={(e) => setForceRerunMode(e.target.checked)}
                size="small"
              />
            }
            label={
              <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                Force re-check already-migrated data
              </Typography>
            }
          />
          {forceRerunMode && (
            <Box sx={{ mt: 1 }}>
              <Alert severity="warning" sx={{ mb: 1.5, fontSize: 12.5 }}>
                Already-"Migrated" domains can now be selected below. This re-syncs them against V1
                — new or changed V1 records are pulled in, but nothing already in V2 is overwritten
                or deleted.
              </Alert>
              <TextField
                fullWidth
                size="small"
                label="Reason (required, min. 10 characters)"
                value={forceRerunReason}
                onChange={(e) => setForceRerunReason(e.target.value)}
                error={forceRerunReason.length > 0 && !forceRerunReasonValid}
                helperText={
                  forceRerunReason.length > 0 && !forceRerunReasonValid
                    ? 'Please explain why this re-check is needed.'
                    : ' '
                }
              />
            </Box>
          )}
        </Box>
      )}

      <Grid container spacing={1.5}>
        <Grid size={{ xs: 12, md: 8 }}>
          <SectionPaper
            title="Step 1 — Pick what to migrate, then run a dry run"
            subtitle="A dry run checks every record and tells you exactly what would happen — nothing is written to V2 yet. Always run this before the real migration."
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                py: 1,
                borderBottom: '1px solid',
                borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9',
              }}
            >
              <Checkbox
                size="small"
                checked={allAvailableSelected}
                indeterminate={!allAvailableSelected && someAvailableSelected}
                disabled={availableDomainKeys.length === 0}
                onChange={toggleAllDomains}
              />
              <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>
                {allAvailableSelected ? 'Deselect all' : 'Select all'}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column' }}>
              {DATA_TYPES.map((row, index) => {
                const blocked = unsatisfiedDependencies(row);
                const selectable = isRowSelectable(row);

                return (
                  <Box
                    key={row.key}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      py: 1,
                      opacity: selectable ? 1 : 0.5,
                      borderBottom: index === DATA_TYPES.length - 1 ? 'none' : '1px solid',
                      borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9',
                    }}
                  >
                    <Checkbox
                      size="small"
                      checked={selectable && selectedDomains.includes(row.key)}
                      disabled={!selectable}
                      onChange={() => toggleDomain(row.key)}
                    />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>{row.name}</Typography>
                      <Typography sx={{ fontSize: 12, color: '#64748b' }}>
                        {(dependencyGraph[row.key] || []).length
                          ? `Waits for ${dependencyNames(dependencyGraph[row.key])}`
                          : 'No dependencies'}
                      </Typography>
                      {row.available && blocked.length > 0 && (
                        <Typography
                          sx={{ fontSize: 11.5, color: '#D97706', fontWeight: 600, mt: 0.25 }}
                        >
                          Migrate {dependencyNames(blocked)} for real first (a dry run doesn&apos;t
                          count) — this unlocks automatically once that&apos;s done.
                        </Typography>
                      )}
                      {row.note && (
                        <Typography
                          sx={{ fontSize: 11.5, color: '#94a3b8', fontStyle: 'italic', mt: 0.25 }}
                        >
                          {row.note}
                        </Typography>
                      )}
                      {completedDomains?.[row.key] === 'incomplete' && (
                        <Typography
                          sx={{ fontSize: 11.5, color: '#C2410C', mt: 0.25 }}
                        >
                          {describeIssueReasons(row.key)}
                        </Typography>
                      )}
                    </Box>
                    {!row.available && (
                      <Chip
                        size="small"
                        label="Coming soon"
                        sx={{ fontSize: 11, fontWeight: 700 }}
                      />
                    )}
                    {row.available && blocked.length > 0 && (
                      <Chip
                        size="small"
                        label="Locked"
                        sx={{ fontSize: 11, fontWeight: 700, bgcolor: '#FEF3C7', color: '#B45309' }}
                      />
                    )}
                    {row.available &&
                      blocked.length === 0 &&
                      completedDomains?.[row.key] === true && (
                        <Chip
                          size="small"
                          label="Migrated"
                          sx={{
                            fontSize: 11,
                            fontWeight: 700,
                            bgcolor: '#DCFCE7',
                            color: '#15803D',
                          }}
                        />
                      )}
                    {/* Changed 2026-11-17, directly requested: a domain whose real run finished but reconciliation
                      found some gap remaining no longer blocks anything downstream (see domainTypes.js/backend's
                      own unsatisfiedDependencies()) — it just needs its own distinct, non-alarming label instead
                      of silently looking identical to "Migrated". */}
                    {row.available &&
                      blocked.length === 0 &&
                      completedDomains?.[row.key] === 'incomplete' && (
                        <Chip
                          size="small"
                          label="Some data didn't fully migrate"
                          sx={{
                            fontSize: 11,
                            fontWeight: 700,
                            bgcolor: '#FFEDD5',
                            color: '#C2410C',
                          }}
                        />
                      )}
                    {row.available &&
                      blocked.length === 0 &&
                      completedDomains &&
                      !completedDomains[row.key] &&
                      !dryRunResults[row.key] && (
                        <Chip
                          size="small"
                          label="Ready to migrate"
                          sx={{
                            fontSize: 11,
                            fontWeight: 700,
                            bgcolor: '#DBEAFE',
                            color: '#1D4ED8',
                          }}
                        />
                      )}
                    {row.available &&
                      dryRunResults[row.key] &&
                      (() => {
                        const run = dryRunResults[row.key];
                        const migrated = run.migrated_count || 0;
                        // The scan total (known up front, from Connect & Scan)
                        // is a far steadier denominator than eligible_count —
                        // that column is only finalized once a non-batched
                        // migrator's run fully completes, and only grows
                        // batch-by-batch for a batched one, so showing it alone
                        // while running just read as "0" the whole time.
                        const total = summary?.[row.key]?.in_v1 || run.eligible_count || 0;

                        return (
                          <Typography sx={{ fontSize: 13, fontWeight: 700, flexShrink: 0 }}>
                            {total > 0
                              ? `${migrated.toLocaleString()} of ${total.toLocaleString()}`
                              : migrated.toLocaleString()}
                          </Typography>
                        );
                      })()}
                  </Box>
                );
              })}
            </Box>

            {dryRunError && (
              <Alert
                severity={dryRunTimedOut ? 'warning' : 'error'}
                sx={{ mt: 1.5 }}
                action={
                  dryRunTimedOut && onViewRunHistory ? (
                    <Button color="inherit" size="small" onClick={onViewRunHistory}>
                      View Run History
                    </Button>
                  ) : undefined
                }
              >
                {dryRunError}
              </Alert>
            )}

            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1,
                mt: 2,
                flexWrap: 'wrap',
              }}
            >
              <Box>
                <Typography sx={{ fontSize: 12.5, color: '#64748b' }}>
                  {dryRunLoading
                    ? 'Running dry run — checking what would happen, nothing is written yet…'
                    : `${selectedDomains.length} of ${DATA_TYPES.filter((r) => r.available).length} available data types selected`}
                </Typography>
                {!dryRunLoading && dryRunEstimate && (
                  <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#2563EB', mt: 0.25 }}>
                    Estimated time: {dryRunEstimate} ({selectedRecordEstimate.toLocaleString()}{' '}
                    records)
                  </Typography>
                )}
              </Box>
              <Button
                variant="contained"
                onClick={() => setConfirmAction('dry_run')}
                disabled={
                  dryRunLoading ||
                  starting ||
                  selectedDomains.length === 0 ||
                  !forceRerunReasonValid
                }
                sx={{ textTransform: 'none', fontWeight: 700, flexShrink: 0 }}
              >
                {dryRunLoading ? 'Checking…' : hasRunDryRun ? 'Run dry run again' : 'Run dry run'}
              </Button>
            </Box>
          </SectionPaper>

          {hasRunDryRun && (
            <SectionPaper
              title={`Needs attention (${allIssues.length})`}
              subtitle="Records that couldn't be resolved during the dry run — nothing has been written yet."
              sx={{ mt: 1.5 }}
            >
              {allIssues.length === 0 ? (
                <Typography sx={{ fontSize: 13, color: '#64748b' }}>
                  Nothing flagged — every eligible record resolved cleanly.
                </Typography>
              ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontSize: 11, fontWeight: 700, color: '#94a3b8' }}>
                        DATA TYPE
                      </TableCell>
                      <TableCell sx={{ fontSize: 11, fontWeight: 700, color: '#94a3b8' }}>
                        ISSUE
                      </TableCell>
                      <TableCell sx={{ fontSize: 11, fontWeight: 700, color: '#94a3b8' }}>
                        SEVERITY
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {allIssues.map((issue, idx) => (
                      <TableRow
                        key={`${issue.domain}-${issue.source_table}-${issue.source_id}-${idx}`}
                      >
                        <TableCell sx={{ fontSize: 13 }}>{issue.domain}</TableCell>
                        <TableCell sx={{ fontSize: 13 }}>{issue.message}</TableCell>
                        <TableCell
                          sx={{
                            fontSize: 12.5,
                            textTransform: 'capitalize',
                            color: issue.issue_type === 'error' ? '#DC2626' : '#D97706',
                          }}
                        >
                          {issue.issue_type}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </SectionPaper>
          )}
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <SectionPaper
              title="Step 2 — Start the real migration"
              // A dry run is no longer required before this unlocks —
              // confirmed live, 2026-11-13: dry run runs through the
              // exact same batching/queue mechanism as a real run (no
              // faster, no safer in that respect), and conflict_strategy
              // 'keep_v2' already makes a real run idempotent — it only
              // fills in what's missing, never overwrites existing V2
              // data. Dependency ordering (e.g. Classes & arms before
              // Students) is still enforced server-side regardless
              // (DataMigrationService::createPendingRun() checks
              // MigrationRun::unsatisfiedDependencies() unconditionally,
              // for dry AND real runs alike) — this change only removes
              // the extra UI gate, not that safety check.
              subtitle={
                hasRunDryRun
                  ? 'Review the dry run above, then start the real migration when ready.'
                  : 'You can start the real migration directly, or run a dry run first (Step 1) to preview it.'
              }
              sx={{
                bgcolor: hasRunDryRun ? (isDark ? 'rgba(37,99,235,0.1)' : '#EFF6FF') : undefined,
                borderColor: hasRunDryRun
                  ? isDark
                    ? 'rgba(37,99,235,0.3)'
                    : '#BFDBFE'
                  : undefined,
              }}
            >
              {hasRunDryRun && (
                <Typography sx={{ fontSize: 12.5, mb: 1.5 }}>
                  Last dry run:{' '}
                  <Typography component="span" sx={{ fontWeight: 700 }}>
                    {totals.errors} errors
                  </Typography>
                  , {totals.eligible.toLocaleString()} records would be copied.
                </Typography>
              )}

              {startError && (
                <Alert severity="error" sx={{ mb: 1.5 }}>
                  {startError}
                </Alert>
              )}

              <Button
                fullWidth
                variant="contained"
                onClick={() => setConfirmAction('migrate')}
                disabled={
                  selectedDomains.length === 0 ||
                  dryRunLoading ||
                  starting ||
                  !forceRerunReasonValid
                }
                sx={{ textTransform: 'none', fontWeight: 700 }}
              >
                {starting ? 'Starting…' : 'Start migration'}
              </Button>
            </SectionPaper>
          </Box>
        </Grid>
      </Grid>

      <Dialog
        open={confirmAction === 'dry_run'}
        onClose={() => setConfirmAction(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconAlertTriangle size={20} color="#2563EB" />
          Confirm dry run
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: 13.5, mb: 1.5 }}>
            This checks every record for <strong>{school?.tenant_name || tenantId}</strong> and
            reports what would happen. It does not write anything to V2 — completely safe to run as
            many times as you like.
          </Typography>
          <Typography sx={{ fontSize: 13, mb: 1 }}>
            <strong>Data types:</strong>{' '}
            {selectedDomains.map((d) => DATA_TYPE_BY_KEY[d]?.name || d).join(', ')}
          </Typography>
          {dryRunEstimate && (
            <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#2563EB' }}>
              Estimated time: {dryRunEstimate} ({selectedRecordEstimate.toLocaleString()} records)
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setConfirmAction(null)}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Cancel
          </Button>
          <Button
            onClick={runDryRun}
            variant="contained"
            sx={{ textTransform: 'none', fontWeight: 700 }}
          >
            Yes, run dry run
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={confirmAction === 'migrate'}
        onClose={() => setConfirmAction(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconAlertTriangle size={20} color="#D97706" />
          Confirm migration
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: 13.5, mb: 1.5 }}>
            You're about to copy real data from V1 into V2 for{' '}
            <strong>{school?.tenant_name || tenantId}</strong>. This writes to the live database —
            it is not a preview.
          </Typography>
          {forceRerunMode && (
            <Alert severity="warning" sx={{ mb: 1.5, fontSize: 12.5 }}>
              Force re-check is on — this includes domains already marked "Migrated" and re-syncs
              them against V1 (new/changed records only; nothing in V2 is overwritten or deleted).
              Reason: "{forceRerunReason.trim()}"
            </Alert>
          )}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mb: 1.5 }}>
            <Typography sx={{ fontSize: 13 }}>
              <strong>Data types:</strong>{' '}
              {selectedDomains.map((d) => DATA_TYPE_BY_KEY[d]?.name || d).join(', ')}
            </Typography>
            <Typography sx={{ fontSize: 13 }}>
              <strong>Records to be copied:</strong> {totals.eligible.toLocaleString()}
            </Typography>
            {estimateDuration(totals.eligible) && (
              <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#2563EB' }}>
                Estimated time: {estimateDuration(totals.eligible)}
              </Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setConfirmAction(null)}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Cancel
          </Button>
          <Button
            onClick={startMigration}
            variant="contained"
            sx={{ textTransform: 'none', fontWeight: 700 }}
          >
            Yes, start migration
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ReviewConfigureTab;
