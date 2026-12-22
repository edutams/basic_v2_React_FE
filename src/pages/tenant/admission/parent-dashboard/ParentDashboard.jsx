import React, { useState, useEffect } from 'react';
import { Box } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import PageContainer from '@/components/container/PageContainer';
import AdmissionBatchModal from '@/components/tenant/admission/AdmissionBatchModal';
import useAuth from '@/hooks/useAuth';
import {
  getParentWards,
  getParentBatches,
  getParentFinance,
  getSessionTermWeeks,
} from '@/api/tenant/admission/admissionApi';
import {
  fetchActiveSessionTerm,
  fetchSessionTermsBySession,
} from '@/api/tenant/curriculum/tenantCurriculumApi';

import MyWards from './component/my-wards';
import QuickActions from './component/quick-actions';
import AcademicOverview from './component/academic-overview';
import ParentWalletAccount from './component/parent-wallet-account';
import TermCalendar from './component/term-calendar';
import ActivityLogs from './component/activity-logs';

const fmtDate = (d) => {
  if (!d) return '';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return String(d);
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const ParentDashboard2 = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [admissionModalOpen, setAdmissionModalOpen] = useState(false);

  const [sessionTerms, setSessionTerms] = useState([]);
  const [termsReady, setTermsReady] = useState(false);
  const [termInfo, setTermInfo] = useState(null);

  const [wards, setWards] = useState([]);
  const [selectedWard, setSelectedWard] = useState(null);

  const [batches, setBatches] = useState(null);
  const [finance, setFinance] = useState(null);
  const [loadingWards, setLoadingWards] = useState(true);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        // Only the current session's own terms (every term in it, active or
        // not — the parent should still be able to pick a past term within
        // the current session) — the Academic Overview dropdown was
        // previously fed every session_term this tenant has ever had
        // (fetchSessionTerms(), unscoped across every session ever).
        // Resolve the active session first, then ask for just that
        // session's terms.
        const active = await fetchActiveSessionTerm();
        const sessionId = active?.status ? active?.data?.session_id : null;
        if (!sessionId) return;

        const res = await fetchSessionTermsBySession(sessionId, false);
        if (!mounted || !res?.status) return;

        setSessionTerms(
          (res.data || []).map((st) => ({
            id: st.id,
            label: `${st.session?.session_name || ''} ${st.term?.term_name || ''}`.trim(),
          })),
        );

        if (mounted) {
          setTermsReady(true);
        }
      } catch (err) {
        console.error('Failed to load session terms:', err);
      }
    };
    load();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const active = await fetchActiveSessionTerm();
        if (!mounted || !active?.status || !active?.data?.session_term_id) return;
        const { session_name, term_name, session_term_id } = active.data;

        const weeksRes = await getSessionTermWeeks(session_term_id);
        const weeks = (weeksRes?.data || []).filter((w) => w.start_date && w.end_date);
        if (!mounted || weeks.length === 0) return;

        const starts = weeks.map((w) => new Date(w.start_date).getTime());
        const ends = weeks.map((w) => new Date(w.end_date).getTime());
        const first = Math.min(...starts);
        const last = Math.max(...ends);
        // WeekManagementController::getWeeks() nests this under `stats`,
        // not a top-level `school_days_count` — reading the wrong key was
        // why this always showed 0.
        const schoolDays = weeksRes?.stats?.total_school_days ?? 0;

        setTermInfo({
          termName: `${session_name || ''} ${term_name || ''}`.trim(),
          daysCount: `${schoolDays} School Days`,
          startDate: fmtDate(
            weeks.find((w) => new Date(w.start_date).getTime() === first)?.start_date,
          ),
          endDate: fmtDate(weeks.find((w) => new Date(w.end_date).getTime() === last)?.end_date),
        });
      } catch (err) {
        console.error('Failed to load term calendar:', err);
      }
    };
    load();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!termsReady) return;
    let mounted = true;
    setLoadingWards(true);
    getParentWards()
      .then((res) => {
        if (mounted) setWards(res.data);
      })
      .catch((err) => console.error('Failed to load parent wards:', err))
      .finally(() => {
        if (mounted) setLoadingWards(false);
      });
    return () => {
      mounted = false;
    };
  }, [termsReady]);

  useEffect(() => {
    if (!termsReady) return;
    let mounted = true;
    getParentBatches()
      .then((res) => {
        if (mounted && res?.status) setBatches(res.data);
      })
      .catch((err) => console.error('Failed to load open batches:', err));
    return () => {
      mounted = false;
    };
  }, [termsReady]);

  useEffect(() => {
    if (!termsReady) return undefined;
    let mounted = true;

    (async () => {
      const active = await fetchActiveSessionTerm();
      const sessionTermId = active?.status ? active?.data?.session_term_id : null;
      getParentFinance(sessionTermId)
        .then((res) => {
          if (mounted && res?.status) setFinance(res.data);
        })
        .catch((err) => console.error('Failed to load parent finance:', err));
    })();

    return () => {
      mounted = false;
    };
  }, [termsReady]);

  useEffect(() => {
    if (!wards.length) {
      setSelectedWard(null);
      return;
    }
    const stillThere = wards.some(
      (w) => w.id === selectedWard?.id && w.class === selectedWard?.class,
    );
    if (!stillThere) setSelectedWard(wards[0]);
  }, [wards]);

  const handleApply = (batch, draft) => {
    setAdmissionModalOpen(false);
    navigate('/admission/new-application', {
      state: { batch, ward: draft, resumeApplication: true },
    });
  };

  return (
    <PageContainer title="Parent Dashboard" description="Parent Portal Overview">
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', lg: 'row' },
          gap: 1.5,
          alignItems: 'flex-start',
          pt: 1,
        }}
      >
        {/* Left Main Column */}
        <Box
          sx={{
            flex: '1 1 0',
            minWidth: 0,
            width: { xs: '100%', lg: 'auto' },
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
          }}
        >
          <MyWards
            wards={wards}
            loading={loadingWards}
            selectedWard={selectedWard}
            onSelectWard={setSelectedWard}
            onWalletCreated={(wardId, walletData) =>
              setWards((prev) =>
                prev.map((w) =>
                  w.id === wardId
                    ? {
                        ...w,
                        walletAccount: walletData.account_number,
                        walletAccountName: walletData.account_name,
                        walletBankName: walletData.bank_name,
                        walletBalance: walletData.balance,
                      }
                    : w,
                ),
              )
            }
          />

          <QuickActions
            onApplyAdmission={() => setAdmissionModalOpen(true)}
            hasOpenBatches={batches?.has_open_batches}
          />

          <AcademicOverview
            wards={wards}
            selectedWard={selectedWard}
            onSelectWard={setSelectedWard}
            sessionTerms={sessionTerms}
          />
        </Box>

        {/* Right Sidebar Column */}
        <Box
          sx={{
            width: { xs: '100%', lg: 340 },
            flexShrink: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
          }}
        >
          <ParentWalletAccount
            totalPayable={finance?.outstanding}
            accountNumber={finance?.walletAccount}
            accountName={finance?.walletAccountName}
            bankName={finance?.walletBankName}
            walletBalance={finance?.walletBalance}
            parentName={[user?.fname, user?.lname].filter(Boolean).join(' ')}
            onWalletCreated={(walletData) =>
              setFinance((prev) => ({
                ...prev,
                walletAccount: walletData.account_number,
                walletAccountName: walletData.account_name,
                walletBankName: walletData.bank_name,
                walletBalance: walletData.balance,
              }))
            }
          />
          <TermCalendar {...termInfo} />
          <ActivityLogs />
        </Box>
      </Box>

      {/* Admission Application Modal */}
      <AdmissionBatchModal
        open={admissionModalOpen}
        onClose={() => setAdmissionModalOpen(false)}
        onApply={handleApply}
      />
    </PageContainer>
  );
};

export default ParentDashboard2;
