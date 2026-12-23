import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Paper,
  Avatar,
  Typography,
  Chip,
  Grid,
  Skeleton,
  IconButton,
  Divider,
  Stack,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  useTheme,
} from '@mui/material';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  IconArrowLeft,
  IconMail,
  IconPhone,
  IconMapPin,
  IconUsers,
  IconSchool,
  IconCake,
  IconId,
  IconBriefcase,
  IconAlertCircle,
  IconWallet,
  IconReceipt,
  IconHistory,
  IconBuildingBank,
} from '@tabler/icons';
import staffApi from '@/api/tenant/staffs/staffApi';
import learnerApi from '@/api/tenant/learners/learnerApi';
import parentApi from '@/api/tenant/guardians/parentApi';
import LearnerProfileOverview from './LearnerProfileOverview';
import StaffProfileOverview from './StaffProfileOverview';
import ParentProfileOverview from './ParentProfileOverview';
import { encodeLinkParams, decodeLinkParams } from '@/utils/scoreLinks';

const money = (amount) => `₦${(Number(amount) || 0).toLocaleString('en-NG')}`;
const titleCase = (s) => (s ? s.replace(/^\w/, (c) => c.toUpperCase()) : s);
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : null);

// House semantic palette — matches TeacherOverviewPanel / ParentOverviewPanel / LearnerOverviewPanel.
const HUE = {
  blue: '#2563EB',
  green: '#16A34A',
  purple: '#7C3AED',
  red: '#DC2626',
  amber: '#D97706',
  teal: '#0D9488',
};

const TYPE_META = {
  staff: { label: 'Staff', fetch: (id) => staffApi.getProfile(id) },
  learner: { label: 'Learner', fetch: (id) => learnerApi.getProfile(id) },
  parent: { label: 'Parent', fetch: (id) => parentApi.getProfile(id) },
};

const TABS = {
  staff: ['Overview', 'Classes & Subjects', 'Contacts', 'Status History'],
  learner: ['Overview', 'Guardians', 'Financials'],
  parent: ['Overview', 'Wards', 'Wallet'],
};

const IconBadge = ({ icon, color, size = 26 }) => (
  <Box
    sx={{
      width: size,
      height: size,
      borderRadius: 1,
      bgcolor: `${color}1A`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    }}
  >
    {React.cloneElement(icon, { size: Math.round(size * 0.54), color })}
  </Box>
);

const InfoRow = ({ icon, label, value, color = HUE.blue }) =>
  value ? (
    <Stack direction="row" spacing={1.25} alignItems="flex-start" sx={{ mb: 1.25 }}>
      <IconBadge icon={icon} color={color} />
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: 11, color: 'text.secondary', lineHeight: 1.2 }}>{label}</Typography>
        <Typography sx={{ fontSize: 13.5, fontWeight: 600, wordBreak: 'break-word' }}>{value}</Typography>
      </Box>
    </Stack>
  ) : null;

const SectionCard = ({ title, icon, color = HUE.blue, children, sx }) => (
  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, borderColor: 'divider', mb: 2, ...sx }}>
    {title && (
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
        {icon && <IconBadge icon={icon} color={color} size={22} />}
        <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: 13.5 }}>
          {title}
        </Typography>
      </Stack>
    )}
    {children}
  </Paper>
);

const StatPill = ({ icon, label, value, color = HUE.blue }) => (
  <Box sx={{ flex: 1, minWidth: 128, bgcolor: `${color}14`, borderRadius: 1.5, p: 1.25 }}>
    <Stack direction="row" spacing={0.6} alignItems="center">
      <Box sx={{ color, display: 'flex' }}>{React.cloneElement(icon, { size: 14 })}</Box>
      <Typography sx={{ fontSize: 10.5, fontWeight: 700, color, opacity: 0.85 }}>{label}</Typography>
    </Stack>
    <Typography sx={{ fontSize: 16, fontWeight: 800, color, mt: 0.35 }}>{value}</Typography>
  </Box>
);

const ListRow = ({ icon, color = HUE.blue, title, subtitle, trailing, onClick }) => (
  <Stack
    direction="row"
    spacing={1.25}
    alignItems="center"
    onClick={onClick}
    sx={{
      p: 1,
      border: '1px solid',
      borderColor: 'divider',
      borderRadius: 1.5,
      cursor: onClick ? 'pointer' : 'default',
      '&:hover': onClick ? { borderColor: color, bgcolor: `${color}0A` } : undefined,
    }}
  >
    {icon && <IconBadge icon={icon} color={color} />}
    <Box sx={{ minWidth: 0, flex: 1 }}>
      <Typography sx={{ fontSize: 13, fontWeight: 700, lineHeight: 1.3 }} noWrap>
        {title}
      </Typography>
      {subtitle && (
        <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }} noWrap>
          {subtitle}
        </Typography>
      )}
    </Box>
    {trailing && <Box sx={{ flexShrink: 0 }}>{trailing}</Box>}
  </Stack>
);

const EmptyNote = ({ children }) => <Typography sx={{ fontSize: 13, color: 'text.disabled' }}>{children}</Typography>;

/**
 * Shared, type-agnostic profile view — reached from the admin dashboard's
 * global-search results. One page, branching on `:type`, with its own tab
 * set per type, rather than three near-duplicate ones. Secondary data
 * (financial summary, wallet overview, status history) is fetched
 * alongside the core profile on mount — a profile view is a deliberate,
 * low-frequency navigation target, so there's no need to defer these
 * behind tab-switch to save a request.
 */
const UserProfilePage = () => {
  const { type } = useParams();
  const [searchParams] = useSearchParams();
  const id = decodeLinkParams(searchParams.get('t')).id || '';
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [profile, setProfile] = useState(null);
  const [extra, setExtra] = useState(null); // financial summary / wallet overview / status history
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState(0);
  const [extraLoading, setExtraLoading] = useState(true);

  const meta = TYPE_META[type];

  const load = useCallback(() => {
    // Learner profiles are fetched entirely by LearnerProfileOverview
    // itself (its own consolidated endpoint) — skip the generic
    // profile/financial-summary fetch below for that type.
    if (type === 'learner') {
      setLoading(false);
      return;
    }
    if (!meta) {
      setLoading(false);
      setError(true);
      return;
    }
    setLoading(true);
    setError(false);
    setTab(0);
    setExtra(null);
    setExtraLoading(true);

    meta
      .fetch(id)
      .then((res) => {
        const data = res.data?.data || null;
        setProfile(data);
        if (!data) {
          setExtraLoading(false);
          return;
        }

        // A failed secondary fetch (e.g. the wallet service being down)
        // is handled on its own and must never blank out an already-loaded
        // primary profile — each section simply shows its own empty state.
        const secondary =
          type === 'learner'
            ? learnerApi.getFinancialSummary(id).then((r) => setExtra(r.data?.data || null))
            : type === 'parent'
              ? parentApi.getWalletOverview(id).then((r) => setExtra(r.data?.data || null))
              : type === 'staff'
                ? staffApi.getStatusHistory(id).then((r) => setExtra(r.data || null))
                : null;

        if (secondary) {
          secondary.catch(() => {}).finally(() => setExtraLoading(false));
        } else {
          setExtraLoading(false);
        }
      })
      .catch(() => {
        setError(true);
        setExtraLoading(false);
      })
      .finally(() => setLoading(false));
  }, [meta, id, type]);

  useEffect(() => {
    load();
  }, [load]);

  // Learner, staff and parent profiles each use their own dedicated,
  // richer overview page (matching visual language, content tailored
  // to the role) instead of this generic tab layout below, which is
  // now unused but kept as reference until those pages are wired to
  // real data.
  if (type === 'learner') {
    return <LearnerProfileOverview learnerId={id} />;
  }
  if (type === 'staff') {
    return <StaffProfileOverview staffId={id} />;
  }
  if (type === 'parent') {
    return <ParentProfileOverview parentId={id} />;
  }

  const statusValue = profile?.status || profile?.account_status || profile?.enrolment_status;
  const isActive = ['active', 'student'].includes(statusValue);
  const tabs = TABS[type] || [];

  const statPills = (
    <>
      {type === 'learner' && extra?.summary && (
        <>
          <StatPill
            icon={<IconReceipt />}
            label="Total Owed"
            value={money(extra.summary.total_outstanding)}
            color={extra.summary.total_outstanding > 0 ? HUE.red : HUE.green}
          />
          <StatPill icon={<IconWallet />} label="Total Paid" value={money(extra.summary.total_paid)} color={HUE.green} />
          <StatPill icon={<IconBuildingBank />} label="Collection Rate" value={`${extra.summary.collection_rate}%`} color={HUE.blue} />
          <StatPill
            icon={<IconUsers />}
            label="Guardians Linked"
            value={profile.guardians_count ?? profile.guardians?.length ?? 0}
            color={HUE.purple}
          />
        </>
      )}
      {type === 'parent' && (
        <>
          <StatPill
            icon={<IconWallet />}
            label="Wallet Balance"
            value={extra?.parent?.wallet ? money(extra.parent.wallet.balance) : 'Not set up'}
            color={extra?.parent?.wallet ? HUE.green : HUE.blue}
          />
          <StatPill icon={<IconUsers />} label="Wards Linked" value={profile.wards_count ?? profile.wards?.length ?? 0} color={HUE.purple} />
          <StatPill
            icon={<IconReceipt />}
            label="Total Paid (All Wards)"
            value={money((extra?.wards || []).reduce((sum, w) => sum + (Number(w.total_paid) || 0), 0))}
            color={HUE.green}
          />
        </>
      )}
      {type === 'staff' && (
        <>
          <StatPill icon={<IconSchool />} label="Classes" value={profile.classes?.length || 0} color={HUE.purple} />
          <StatPill icon={<IconBriefcase />} label="Subjects" value={profile.subjects?.length || 0} color={HUE.blue} />
          <StatPill icon={<IconBriefcase />} label="Appointed" value={fmtDate(profile.date_of_appointment) || '—'} color={HUE.amber} />
        </>
      )}
    </>
  );

  return (
    <Box>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2.5 }}>
        <IconButton onClick={() => navigate(-1)} size="small">
          <IconArrowLeft size={20} />
        </IconButton>
        <Typography variant="h6" fontWeight={800} sx={{ fontSize: 18 }}>
          {meta?.label || 'User'} Profile
        </Typography>
      </Stack>

      {loading && (
        <Grid container spacing={2}>
          <Grid item xs={12} md={4} lg={4}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: '100%' }}>
              <Stack direction="row" spacing={2} alignItems="center">
                <Skeleton variant="circular" width={56} height={56} />
                <Box sx={{ flex: 1 }}>
                  <Skeleton width="70%" height={24} />
                  <Skeleton width="45%" height={18} />
                </Box>
              </Stack>
              <Skeleton sx={{ mt: 2.5 }} height={60} />
              <Skeleton sx={{ mt: 1 }} height={60} />
            </Paper>
          </Grid>
          <Grid item xs={12} md={8} lg={8}>
            <Skeleton height={36} width="50%" />
            <Skeleton sx={{ mt: 2 }} height={140} />
            <Skeleton sx={{ mt: 2 }} height={140} />
          </Grid>
        </Grid>
      )}

      {!loading && (error || !profile) && (
        <Paper variant="outlined" sx={{ p: 4, borderRadius: 2, textAlign: 'center' }}>
          <IconAlertCircle size={32} color={HUE.red} />
          <Typography sx={{ mt: 1.5, fontWeight: 700 }}>Profile not found</Typography>
          <Typography sx={{ fontSize: 13, color: 'text.secondary', mt: 0.5 }}>
            This user's profile couldn't be loaded — they may have been removed.
          </Typography>
        </Paper>
      )}

      {!loading && !error && profile && (
        <Grid container spacing={2}>
          {/* ───────── Left: identity sidebar ───────── */}
          <Grid item xs={12} md={4} lg={4}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, borderColor: 'divider', height: '100%' }}>
              <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
                <Avatar src={profile.avatar || ''} sx={{ width: 56, height: 56, fontSize: 20, fontWeight: 700 }}>
                  {profile.name?.charAt(0)?.toUpperCase() || '?'}
                </Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontSize: 16, fontWeight: 800 }}>{profile.name}</Typography>
                  <Stack direction="row" spacing={0.75} sx={{ mt: 0.5 }} flexWrap="wrap" useFlexGap>
                    <Chip
                      size="small"
                      label={
                        type === 'staff'
                          ? profile.role || profile.staff_type || 'Staff'
                          : type === 'learner'
                            ? profile.class_name || 'Learner'
                            : titleCase(profile.relationship || 'Parent/Guardian')
                      }
                      sx={{
                        height: 20,
                        bgcolor: isDark ? 'rgba(99,102,241,0.16)' : '#EEF2FF',
                        color: theme.palette.primary.main,
                        fontWeight: 600,
                        fontSize: 10.5,
                      }}
                    />
                    {statusValue && (
                      <Chip
                        size="small"
                        label={titleCase(statusValue)}
                        sx={{
                          height: 20,
                          bgcolor: isActive ? '#DCFCE7' : '#FEE2E2',
                          color: isActive ? '#166534' : '#991B1B',
                          fontWeight: 600,
                          fontSize: 10.5,
                        }}
                      />
                    )}
                  </Stack>
                </Box>
              </Stack>

              {type === 'staff' && (profile.is_class_teacher || profile.is_subject_teacher) && (
                <Stack direction="row" spacing={0.75} sx={{ mt: 1.25 }} flexWrap="wrap" useFlexGap>
                  {profile.is_class_teacher && <Chip size="small" label="Class Teacher" sx={{ height: 20, fontSize: 10.5, fontWeight: 600 }} />}
                  {profile.is_subject_teacher && <Chip size="small" label="Subject Teacher" sx={{ height: 20, fontSize: 10.5, fontWeight: 600 }} />}
                </Stack>
              )}

              <Divider sx={{ my: 2 }} />

              <Stack spacing={1}>{statPills}</Stack>
            </Paper>
          </Grid>

          {/* ───────── Right: tabs + content ───────── */}
          <Grid item xs={12} md={8} lg={8}>
            <Paper variant="outlined" sx={{ px: 1, borderRadius: 2, borderColor: 'divider', mb: 2 }}>
              <Tabs
                value={tab}
                onChange={(_e, v) => setTab(v)}
                variant="scrollable"
                scrollButtons="auto"
                sx={{
                  minHeight: 36,
                  '& .MuiTab-root': { minHeight: 36, px: 1.25, fontSize: '0.78rem', fontWeight: 600, textTransform: 'none' },
                }}
              >
                {tabs.map((t) => (
                  <Tab key={t} label={t} />
                ))}
              </Tabs>
            </Paper>

            {/* ───────── Overview (all types) ───────── */}
            {tab === 0 && (
              <SectionCard title="Contact Information" icon={<IconId />} color={HUE.blue}>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <InfoRow icon={<IconId />} label="ID" value={profile.staff_id || profile.admission_no} color={HUE.blue} />
                    <InfoRow icon={<IconMail />} label="Email" value={profile.email} color={HUE.green} />
                    <InfoRow icon={<IconPhone />} label="Phone" value={profile.phone} color={HUE.blue} />
                    <InfoRow icon={<IconUsers />} label="Gender" value={titleCase(profile.gender)} color={HUE.purple} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <InfoRow icon={<IconMapPin />} label="Address" value={profile.address} color={HUE.green} />
                    <InfoRow icon={<IconCake />} label="Date of Birth" value={fmtDate(profile.date_of_birth)} color={HUE.amber} />
                    {type === 'staff' && (
                      <>
                        <InfoRow icon={<IconBriefcase />} label="Date of Appointment" value={fmtDate(profile.date_of_appointment)} color={HUE.blue} />
                        <InfoRow icon={<IconBriefcase />} label="Confirmation Date" value={fmtDate(profile.confirmation_date)} color={HUE.amber} />
                      </>
                    )}
                    {type === 'learner' && <InfoRow icon={<IconSchool />} label="Current Class" value={profile.class_name} color={HUE.purple} />}
                    {type === 'parent' && (
                      <>
                        <InfoRow icon={<IconId />} label="Title" value={profile.title} color={HUE.blue} />
                        <InfoRow icon={<IconBriefcase />} label="Occupation" value={profile.occupation} color={HUE.teal} />
                        <InfoRow icon={<IconUsers />} label="Marital Status" value={titleCase(profile.marital_status)} color={HUE.purple} />
                      </>
                    )}
                  </Grid>
                </Grid>
              </SectionCard>
            )}

            {/* ───────── Staff: Classes & Subjects ───────── */}
            {type === 'staff' && tab === 1 && (
              <>
                <SectionCard title="Class Assignments" icon={<IconSchool />} color={HUE.purple}>
                  {profile.classes?.length > 0 ? (
                    <Grid container spacing={1}>
                      {profile.classes.map((c) => (
                        <Grid item xs={12} sm={6} key={c.id}>
                          <ListRow icon={<IconSchool />} color={HUE.purple} title={c.class_name} />
                        </Grid>
                      ))}
                    </Grid>
                  ) : (
                    <EmptyNote>No class assignments this term.</EmptyNote>
                  )}
                </SectionCard>
                <SectionCard title="Subjects Taught" icon={<IconBriefcase />} color={HUE.blue}>
                  {profile.subjects?.length > 0 ? (
                    <Grid container spacing={1}>
                      {profile.subjects.map((s) => (
                        <Grid item xs={12} sm={6} key={s.id}>
                          <ListRow icon={<IconBriefcase />} color={HUE.blue} title={s.subject_name} subtitle={s.class_name} />
                        </Grid>
                      ))}
                    </Grid>
                  ) : (
                    <EmptyNote>No subject assignments this term.</EmptyNote>
                  )}
                </SectionCard>
              </>
            )}

            {/* ───────── Staff: Contacts (emergency + guarantor) ───────── */}
            {type === 'staff' && tab === 2 && (
              <>
                <SectionCard title="Emergency Contact" icon={<IconAlertCircle />} color={HUE.red}>
                  {profile.emergency_contact?.name ? (
                    <>
                      <InfoRow icon={<IconUsers />} label="Name" value={profile.emergency_contact.name} color={HUE.red} />
                      <InfoRow icon={<IconPhone />} label="Phone" value={profile.emergency_contact.phone} color={HUE.red} />
                      <InfoRow icon={<IconMapPin />} label="Address" value={profile.emergency_contact.address} color={HUE.red} />
                      <InfoRow icon={<IconId />} label="Relationship" value={profile.emergency_contact.relationship} color={HUE.red} />
                    </>
                  ) : (
                    <EmptyNote>No emergency contact on file.</EmptyNote>
                  )}
                </SectionCard>
                <SectionCard title="Guarantor" icon={<IconUsers />} color={HUE.teal}>
                  {profile.guarantor?.name ? (
                    <>
                      <InfoRow icon={<IconUsers />} label="Name" value={profile.guarantor.name} color={HUE.teal} />
                      <InfoRow icon={<IconPhone />} label="Phone" value={profile.guarantor.phone} color={HUE.teal} />
                      <InfoRow icon={<IconMapPin />} label="Address" value={profile.guarantor.address} color={HUE.teal} />
                    </>
                  ) : (
                    <EmptyNote>No guarantor on file.</EmptyNote>
                  )}
                </SectionCard>
              </>
            )}

            {/* ───────── Staff: Status History ───────── */}
            {type === 'staff' && tab === 3 && (
              <SectionCard title="Status History" icon={<IconHistory />} color={HUE.purple}>
                {extraLoading ? (
                  <Skeleton height={60} />
                ) : extra?.data?.length > 0 ? (
                  <Stack spacing={1}>
                    {extra.data.map((h) => (
                      <ListRow
                        key={h.id}
                        icon={<IconHistory />}
                        color={HUE.purple}
                        title={`${titleCase(h.previous_status)} → ${titleCase(h.new_status)}`}
                        subtitle={`${h.reason ? `${h.reason} · ` : ''}by ${h.changed_by} on ${fmtDate(h.changed_at)}`}
                      />
                    ))}
                  </Stack>
                ) : (
                  <EmptyNote>No status changes recorded.</EmptyNote>
                )}
              </SectionCard>
            )}

            {/* ───────── Learner: Guardians ───────── */}
            {type === 'learner' && tab === 1 && (
              <SectionCard title={`Guardians${profile.guardians_count ? ` (${profile.guardians_count})` : ''}`} icon={<IconUsers />} color={HUE.blue}>
                {profile.guardians?.length > 0 ? (
                  <Stack spacing={1}>
                    {profile.guardians.map((g) => (
                      <ListRow
                        key={g.user_id}
                        icon={<IconUsers />}
                        color={HUE.blue}
                        title={g.name}
                        subtitle={`${titleCase(g.relationship || 'Guardian')}${g.phone ? ` · ${g.phone}` : ''}${g.email ? ` · ${g.email}` : ''}`}
                        onClick={() => navigate(`/profile/parent?t=${encodeLinkParams({ id: g.user_id })}`)}
                      />
                    ))}
                  </Stack>
                ) : (
                  <EmptyNote>No guardians linked yet.</EmptyNote>
                )}
              </SectionCard>
            )}

            {/* ───────── Learner: Financials ───────── */}
            {type === 'learner' && tab === 2 && (
              <>
                <SectionCard title="Outstanding Invoices" icon={<IconReceipt />} color={HUE.amber}>
                  {extraLoading ? (
                    <Skeleton height={80} />
                  ) : extra?.invoices?.length > 0 ? (
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell sx={{ fontSize: 10.5, fontWeight: 700, color: 'text.secondary' }}>ITEM</TableCell>
                            <TableCell sx={{ fontSize: 10.5, fontWeight: 700, color: 'text.secondary' }}>TERM</TableCell>
                            <TableCell sx={{ fontSize: 10.5, fontWeight: 700, color: 'text.secondary' }} align="right">
                              EXPECTED
                            </TableCell>
                            <TableCell sx={{ fontSize: 10.5, fontWeight: 700, color: 'text.secondary' }} align="right">
                              PAID
                            </TableCell>
                            <TableCell sx={{ fontSize: 10.5, fontWeight: 700, color: 'text.secondary' }} align="right">
                              BALANCE
                            </TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {extra.invoices.map((inv) => (
                            <TableRow key={inv.invoice_id}>
                              <TableCell sx={{ fontSize: 12.5 }}>{inv.payment_item}</TableCell>
                              <TableCell sx={{ fontSize: 12.5 }}>
                                {inv.term_name} {inv.session_name}
                              </TableCell>
                              <TableCell sx={{ fontSize: 12.5 }} align="right">
                                {money(inv.schedule_amount)}
                              </TableCell>
                              <TableCell sx={{ fontSize: 12.5 }} align="right">
                                {money(inv.paid_amount)}
                              </TableCell>
                              <TableCell sx={{ fontSize: 12.5, fontWeight: 700, color: inv.balance > 0 ? HUE.red : HUE.green }} align="right">
                                {money(inv.balance)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  ) : (
                    <EmptyNote>No invoices on file.</EmptyNote>
                  )}
                </SectionCard>
                <SectionCard title="Recent Transactions" icon={<IconReceipt />} color={HUE.green}>
                  {extraLoading ? (
                    <Skeleton height={60} />
                  ) : extra?.transactions?.length > 0 ? (
                    <Stack spacing={1}>
                      {extra.transactions.slice(0, 10).map((tx) => (
                        <ListRow
                          key={tx.transaction_id}
                          icon={<IconReceipt />}
                          color={HUE.green}
                          title={tx.payment_item}
                          subtitle={`${fmtDate(tx.trans_date)} · ${tx.payment_type} · ${titleCase(tx.status?.toLowerCase())}`}
                          trailing={
                            <Typography sx={{ fontSize: 13.5, fontWeight: 700, color: HUE.green }}>{money(tx.amount_paid)}</Typography>
                          }
                        />
                      ))}
                    </Stack>
                  ) : (
                    <EmptyNote>No payment transactions yet.</EmptyNote>
                  )}
                </SectionCard>
              </>
            )}

            {/* ───────── Parent: Wards ───────── */}
            {type === 'parent' && tab === 1 && (
              <SectionCard title={`Wards${profile.wards_count ? ` (${profile.wards_count})` : ''}`} icon={<IconSchool />} color={HUE.green}>
                {profile.wards?.length > 0 ? (
                  <Stack spacing={1}>
                    {profile.wards.map((w) => (
                      <ListRow
                        key={w.user_id}
                        icon={<IconSchool />}
                        color={HUE.green}
                        title={w.name}
                        subtitle={`${w.admission_no}${w.class_name ? ` · ${w.class_name}` : ''}`}
                        onClick={() => navigate(`/profile/learner?t=${encodeLinkParams({ id: w.user_id })}`)}
                      />
                    ))}
                  </Stack>
                ) : (
                  <EmptyNote>No wards linked yet.</EmptyNote>
                )}
              </SectionCard>
            )}

            {/* ───────── Parent: Wallet ───────── */}
            {type === 'parent' && tab === 2 && (
              <>
                <SectionCard title="Wallet" icon={<IconWallet />} color={HUE.blue}>
                  {extraLoading ? (
                    <Skeleton height={80} />
                  ) : extra?.parent?.wallet ? (
                    <Grid container spacing={2}>
                      <Grid item xs={12} sm={6}>
                        <InfoRow icon={<IconWallet />} label="Balance" value={money(extra.parent.wallet.balance)} color={HUE.blue} />
                        <InfoRow icon={<IconReceipt />} label="Total Inflow" value={money(extra.parent.wallet.total_inflow)} color={HUE.green} />
                        <InfoRow icon={<IconReceipt />} label="Total Outflow" value={money(extra.parent.wallet.total_outflow)} color={HUE.red} />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <InfoRow icon={<IconBuildingBank />} label="Bank" value={extra.parent.wallet.bank_name} color={HUE.teal} />
                        <InfoRow icon={<IconId />} label="Account Number" value={extra.parent.wallet.account_number} color={HUE.blue} />
                        <InfoRow icon={<IconId />} label="Account Name" value={extra.parent.wallet.account_name} color={HUE.blue} />
                      </Grid>
                    </Grid>
                  ) : (
                    <EmptyNote>This parent hasn't set up a wallet yet.</EmptyNote>
                  )}
                </SectionCard>
                <SectionCard title="Payments by Ward" icon={<IconReceipt />} color={HUE.green}>
                  {extraLoading ? (
                    <Skeleton height={60} />
                  ) : extra?.wards?.length > 0 ? (
                    <Stack spacing={1}>
                      {extra.wards.map((w) => (
                        <ListRow
                          key={w.id}
                          icon={<IconSchool />}
                          color={HUE.green}
                          title={w.name}
                          subtitle={`${w.admission_no} · ${w.class_label}`}
                          trailing={<Typography sx={{ fontSize: 13.5, fontWeight: 700, color: HUE.green }}>{money(w.total_paid)}</Typography>}
                        />
                      ))}
                    </Stack>
                  ) : (
                    <EmptyNote>No ward payment history yet.</EmptyNote>
                  )}
                </SectionCard>
              </>
            )}
          </Grid>
        </Grid>
      )}
    </Box>
  );
};

export default UserProfilePage;
