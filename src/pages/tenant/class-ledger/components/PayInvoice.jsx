import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import PageContainer from '@/components/container/PageContainer';
import { decodeLinkParams } from '@/utils/scoreLinks';
import Breadcrumb from '@/layouts/landlord/shared/breadcrumb/Breadcrumb';
import Radio from '@mui/material/Radio';

import {
  Typography,
  Paper,
  Box,
  Avatar,
  Button,
  Switch,
  useTheme,
  Alert,
  Checkbox,
  TextField,
  CircularProgress,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  Stack,
  IconButton,
  FormControl,
  Select,
  MenuItem,
  FormControlLabel,
} from '@mui/material';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

import { getStudentSchedule, createStudentWallet } from '@/api/tenant/bursary/classLedger';
import {
  fetchActiveSessionTerm,
  fetchStudentOptionalPayments,
  saveStudentOptionalPayments,
} from '@/api/tenant/bursary/bursarySettingsApi';
import { fetchActiveTenantSessionTerm } from '@/api/tenant/session-term/sessionTermApi';

import PrintInvoiceModal from '@/components/tenant/bursary/payment-shedule/PrintInvoiceModal';
import { usePermissions } from '@/context/TenantContext/permissions';
import { createPendingPayment } from '@/api/tenant/bursary/bursaryPayment';
import { useNotification } from '@/hooks/useNotification';
import { makePayment } from '@/utils/paymentGateway';

const BCrumb = [
  { to: '/', title: 'Home' },
  { title: 'Bursary' },
  { to: '/class-ledger', title: 'Class Ledger' },
  { title: 'Invoice' },
];

/* ================= COMPONENT ================= */
const PayInvoice = () => {
  const { can } = usePermissions();
  const notify = useNotification();

  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [searchParams] = useSearchParams();
  const { invoiceId, user_id } = decodeLinkParams(searchParams.get('t'));
  const navigate = useNavigate();

  /* DATA STATE */
  const [studentInfo, setStudentInfo] = useState(null);
  const [sessionInfo, setSessionInfo] = useState(null);
  const [invoiceInfo, setInvoiceInfo] = useState(null);
  const [compFees, setCompFees] = useState([]);
  const [optFees, setOptFees] = useState([]);
  const [installmentalSetting, setInstallmentalSetting] = useState('percentage');

  /* SESSION / CLASS / CATEGORY IDs (for optional payments modal) */
  const [sessionTermId, setSessionTermId] = useState(null);
  const [classId, setClassId] = useState(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');

  /* UI STATE */
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dataLoaded, setDataLoaded] = useState(false);

  const [optionalEnabled, setOptionalEnabled] = useState(true);
  const [printModalOpen, setPrintModalOpen] = useState(false);

  const [owingInfo, setOwingInfo] = useState(null);
  const [activeSessionInfo, setActiveSessionInfo] = useState({ session: '', term: '' });

  /* ── Optional Payment Modal State ── */
  const [optionalModalOpen, setOptionalModalOpen] = useState(false);
  const [optionalPaymentList, setOptionalPaymentList] = useState([]);
  const [loadingOptionalPayments, setLoadingOptionalPayments] = useState(false);
  const [selectedOptionalIds, setSelectedOptionalIds] = useState(new Set());
  const [savedOptionalIds, setSavedOptionalIds] = useState(new Set());
  /* How many of each selected variant — e.g. "School Bag: Large" x3.
     Keyed by option_id; a selected option with no entry here defaults to 1. */
  const [optionalQuantities, setOptionalQuantities] = useState({});

  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState('');
  /* Guards against a double-click firing two overlapping payment-gateway
     widgets — the SDK popup takes a moment to open, and a second click in
     that window would invoke it a second time, which looks like the page
     has frozen. */
  const [submittingPayment, setSubmittingPayment] = useState(false);

  // The learner's own wallet — comes straight off getStudentSchedule()'s
  // student_info.wallet (staff can't use getParentPaymentWallets(), which
  // is scoped to the calling guardian's own wards, not an arbitrary
  // student a bursar is viewing). null until createStudentWallet() is
  // called, either automatically detected here or via the button below.
  const [learnerWallet, setLearnerWallet] = useState(null);
  const [creatingWallet, setCreatingWallet] = useState(false);
  const walletsLoading = loading;

  useEffect(() => {
    setLearnerWallet(studentInfo?.wallet || null);
  }, [studentInfo]);

  const availableWallets = learnerWallet
    ? [
        {
          id: user_id,
          label: "Learner's Wallet",
          name: studentInfo?.name || '',
          balance: learnerWallet.balance,
          wallet_no: learnerWallet.account_number,
          bank_name: learnerWallet.bank_name,
        },
      ]
    : [];

  const handleCreateWallet = async () => {
    if (!user_id || creatingWallet) return;
    setCreatingWallet(true);
    try {
      const res = await createStudentWallet(user_id);
      if (res?.status && res.data) {
        setLearnerWallet(res.data);
        setSelectedWallet(user_id);
        notify.success(res.message || 'Wallet created successfully');
      } else {
        notify.error(
          res?.message || 'Unable to create a wallet right now. Please try again shortly.',
        );
      }
    } catch (err) {
      notify.error(
        err.response?.data?.message ||
          'Unable to create a wallet right now. Please try again shortly.',
      );
    } finally {
      setCreatingWallet(false);
    }
  };

  /* ACTIONS */
  const handleCompCheckChange = (id, checked) => {
    setCompFees((prev) => prev.map((f) => (f.id === id ? { ...f, checked } : f)));
  };

  const handleOptCheckChange = (id, checked) => {
    setOptFees((prev) => prev.map((f) => (f.id === id ? { ...f, checked } : f)));
  };

  const handleAllCompCheckChange = (checked) => {
    setCompFees((prev) => prev.map((f) => ({ ...f, checked })));
  };

  const handleAllOptCheckChange = (checked) => {
    setOptFees((prev) => prev.map((f) => ({ ...f, checked })));
  };

  /* INSTALLMENT CHANGE HANDLER — triggers payable recalculation */
  const handleInstallmentChange = (feeId, value) => {
    setCompFees((prev) =>
      prev.map((f) => {
        if (f.id !== feeId) return f;
        const selectedInst = (f.installments || []).find((inst) => inst.id === Number(value));
        const installmentPct = selectedInst ? Number(selectedInst.inst1) || 100 : 100;

        // Apply installment % to the API payable (already has discount/penalty)
        const basePayable = Number(f.balance || 0); // balance already = amount - discount + penalty
        const payable = Math.max(0, basePayable * (installmentPct / 100));

        return {
          ...f,
          installment_id: selectedInst?.id || null,
          installment_inst1: selectedInst ? String(selectedInst.inst1) : '',
          installment_inst2: selectedInst ? String(selectedInst.inst2 ?? '') : '',
          payable,
        };
      }),
    );
  };

  /* CUSTOM AMOUNT CHANGE HANDLER — triggers payable recalculation */
  const handleCustomAmountChange = (feeId, rawVal, type = 'comp') => {
    const setter = type === 'comp' ? setCompFees : setOptFees;
    setter((prev) =>
      prev.map((f) => {
        if (f.id !== feeId) return f;
        // f.balance is already net of this fee's discount/penalty (backend:
        // balance = (amount - discount + penalty) - paid), so a custom
        // amount — already capped at that net balance — must not have
        // discount/penalty subtracted from it again; payable is just the
        // clamped custom amount itself.
        const max = Number(f.balance || f.amount || 0);
        const custom = Math.min(Number(rawVal) || 0, max);
        const payable = Math.max(0, custom);
        return { ...f, custom_amount: custom, payable };
      }),
    );
  };

  /* COMPUTATIONS — use the stored payable from each fee row */
  const compTotal = compFees.reduce(
    (acc, f) => (f.checked ? acc + Number(f.payable || 0) : acc),
    0,
  );
  const optTotal = optionalEnabled
    ? optFees.reduce((acc, f) => {
        if (!f.checked) return acc;
        return acc + Number(f.payable || f.balance || f.amount || 0);
      }, 0)
    : 0;
  const grandTotal = compTotal + optTotal;

  const format = (n) => new Intl.NumberFormat('en-NG').format(n || 0);

  /* ── Optional Payment Modal Handlers ── */
  const handleOpenOptionalModal = async () => {
    if (!sessionTermId || !classId || !selectedCategoryId) {
      setError(
        'Session/term, class, or category information not loaded yet. Please refresh the page.',
      );
      return;
    }

    setOptionalModalOpen(true);

    try {
      setLoadingOptionalPayments(true);
      const res = await fetchStudentOptionalPayments({
        sessionTermId,
        classId,
        categoryId: selectedCategoryId,
      });
      const list = Array.isArray(res?.data) ? res.data : [];
      setOptionalPaymentList(list);

      /* Use persisted savedOptionalIds as the source of truth for pre-selection */
      const preSelected = new Set([...savedOptionalIds]);
      setSelectedOptionalIds(preSelected);
      setOptionalQuantities((prev) => {
        const next = {};
        preSelected.forEach((id) => {
          next[id] = prev[id] || 1;
        });
        return next;
      });
    } catch (err) {
      console.error('Failed to load optional payments', err);
      setOptionalPaymentList([]);
    } finally {
      setLoadingOptionalPayments(false);
    }
  };

  const handleCloseOptionalModal = () => {
    setOptionalModalOpen(false);
    setOptionalPaymentList([]);
    setSelectedOptionalIds(new Set());
  };

  const handleToggleOptionalItem = (optionId) => {
    setSelectedOptionalIds((prev) => {
      const next = new Set(prev);
      next.has(optionId) ? next.delete(optionId) : next.add(optionId);
      return next;
    });
    setOptionalQuantities((prev) => {
      if (prev[optionId]) {
        const { [optionId]: _removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [optionId]: 1 };
    });
  };

  const handleOptionalQuantityChange = (optionId, quantity) => {
    const safeQuantity = Math.max(1, Math.floor(Number(quantity)) || 1);
    setOptionalQuantities((prev) => ({ ...prev, [optionId]: safeQuantity }));
  };

  const handleToggleAllOptional = () => {
    const allIds = new Set();
    optionalPaymentList.forEach((group) => {
      group.options.forEach((opt) => allIds.add(opt.option_id));
    });
    setSelectedOptionalIds((prev) => {
      const isAllSelected = prev.size === allIds.size && [...allIds].every((id) => prev.has(id));

      if (isAllSelected) {
        setOptionalQuantities({});
        return new Set();
      }

      setOptionalQuantities((prevQty) => {
        const next = { ...prevQty };
        allIds.forEach((id) => {
          next[id] = next[id] || 1;
        });
        return next;
      });

      return allIds;
    });
  };

  const handleAddOptionalPayments = async () => {
    if (invoiceId == null || !user_id) return;
    const optionPaymentIds = [...selectedOptionalIds];
    const options = optionPaymentIds.map((optionId) => ({
      option_id: optionId,
      quantity: optionalQuantities[optionId] || 1,
    }));
    handleCloseOptionalModal();

    try {
      const res = await saveStudentOptionalPayments({
        invoice_number: Number(invoiceId),
        user_id,
        options,
      });
      if (res?.success) {
        /* Immediately persist the saved IDs so they show checked on modal reopen */
        setSavedOptionalIds((prev) => new Set([...prev, ...optionPaymentIds]));
        await fetchInvoiceData();
      } else {
        setError(res?.message || 'Failed to save optional payments.');
      }
    } catch (err) {
      console.error('Failed to save optional payments', err);
      setError(err?.response?.data?.message || 'An error occurred while saving optional payments.');
    }
  };

  const allOptionalItems = optionalPaymentList.flatMap((g) => g.options);
  const allOptionalSelected =
    allOptionalItems.length > 0 &&
    allOptionalItems.every((opt) => selectedOptionalIds.has(opt.option_id));

  const totalSelectedOptionalAmount = allOptionalItems
    .filter((opt) => selectedOptionalIds.has(opt.option_id))
    .reduce(
      (sum, opt) => sum + (Number(opt.amount) || 0) * (optionalQuantities[opt.option_id] || 1),
      0,
    );

  /* ───────────────────────────────────────────── */
  /* DATA FETCHING                                */
  /* ───────────────────────────────────────────── */
  const fetchInvoiceData = useCallback(async () => {
    // invoiceId can be the legitimate number 0 — only bail when it's
    // genuinely absent, not just falsy. Still has to clear the loading
    // state on the way out, or a student with no invoice assigned at all
    // (no schedule generated for them yet) gets stuck on the spinner
    // forever instead of seeing a real message.
    if (invoiceId == null || !user_id) {
      setLoading(false);
      setError(
        'No invoice found for this student — no fee schedule has been generated for them yet.',
      );
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await getStudentSchedule({ invoiceNumber: invoiceId, userId: user_id });

      if (!res.success || !res.data) {
        setError(res.message || 'Failed to load invoice data');
        return;
      }

      const { data } = res;

      setStudentInfo(data.student_info);
      setSessionInfo(data.session_info);
      setActiveSessionInfo(data.active_session_info ?? data.session_info);
      setInvoiceInfo(data.invoice_info);
      setOwingInfo(data.owing_info || null);
      setInstallmentalSetting(data.installmental_setting || 'percentage');

      const targetSessionTermId =
        data.owing_info?.owing_status === 'owing'
          ? data.owing_info.owing_session_term_id
          : data.session_info.session_term_id;

      setSessionTermId(targetSessionTermId);
      setClassId(data.student_info?.class_id);
      setSelectedCategoryId(String(data.invoice_info?.bursary_payment_category_id || ''));

      /* Map compulsory fees — all values come straight from API; payable
         pre-set from API. getStudentSchedule() already excludes
         fully-settled invoices server-side (balance <= 0), so every row
         here genuinely still needs payment — nothing to filter client-side. */
      const mappedComp = (data.compulsory_data || []).map((item) => {
        // Drop entries that carry neither percentage — the system
        // (100%-in-one-go) option collapses to this once the first
        // installment has already been paid, since it then means exactly
        // the same thing as the schedule's own "remaining %" entry below
        // (both resolve to "pay 100% of the current balance"); keeping
        // both would show a confusing, unlabelled duplicate.
        const instList = (item.installments || []).filter((i) => i.inst1 || i.inst2);
        /* Auto-preselect the first installment if none is already set */
        const defaultInst = !item.installment_id && instList.length > 0 ? instList[0] : null;
        const instId = item.installment_id || defaultInst?.id || null;
        const inst1 = defaultInst
          ? String(defaultInst.inst1)
          : item.installment_inst1 !== undefined
            ? String(item.installment_inst1)
            : '';
        const inst2 = defaultInst
          ? String(defaultInst.inst2 ?? '')
          : item.installment_inst2 !== undefined
            ? String(item.installment_inst2)
            : '';

        /* Recalculate payable based on the preselected installment percentage */
        const balance = Number(item.balance || 0);
        const installmentPct = defaultInst ? Number(defaultInst.inst1) || 100 : 100;
        const calculatedPayable = Math.max(0, balance * (installmentPct / 100));

        return {
          id: item.id,
          bursary_schedule_id: item.bursary_schedule_id,
          description: item.description,
          amount: Number(item.amount || 0),
          paid_amount: Number(item.paid_amount || 0),
          balance,
          /* Use calculated payable when preselecting an installment, otherwise API value */
          payable: defaultInst ? calculatedPayable : Number(item.payable || 0),
          discount_amount: Number(item.discount_amount || 0),
          penalty_amount: Number(item.penalty_amount || 0),
          rev_code: item.rev_code,
          fee_bearer: item.fee_bearer,
          checked: false,
          installment_id: instId,
          installment_inst1: inst1,
          installment_inst2: inst2,
          installments: instList,
          /* custom_amount defaults to balance for the custom-amount mode */
          custom_amount: Number(item.balance || item.amount || 0),
        };
      });
      setCompFees(mappedComp);

      /* Map optional fees — getStudentSchedule() already excludes
         fully-settled invoices server-side, same as compulsory above. */
      const mappedOpt = (data.optional_data || []).map((item) => ({
        id: item.id,
        bursary_schedule_id: item.bursary_schedule_id,
        description: item.description,
        amount: Number(item.amount || 0),
        paid_amount: Number(item.paid_amount || 0),
        balance: Number(item.balance || 0),
        payable: Number(item.payable || item.balance || 0),
        discount_amount: Number(item.discount_amount || 0),
        penalty_amount: Number(item.penalty_amount || 0),
        optionsPool: item.options || [],
        selectedOptions: item.selected_options || [],
        rev_code: item.rev_code,
        fee_bearer: item.fee_bearer,
        checked: false,
        custom_amount: Number(item.balance || item.amount || 0),
      }));
      setOptFees(mappedOpt);

      /* Sync savedOptionalIds (and their saved quantities) from API response
         so pre-selection, including "x3", persists across modal reopens. */
      const selectedIds = new Set();
      const selectedQuantities = {};
      mappedOpt.forEach((fee) => {
        (fee.selectedOptions || []).forEach((opt) => {
          if (opt.option_id) {
            selectedIds.add(opt.option_id);
            selectedQuantities[opt.option_id] = Number(opt.quantity) || 1;
          }
        });
      });
      setSavedOptionalIds(selectedIds);
      setOptionalQuantities((prev) => ({ ...selectedQuantities, ...prev }));

      setDataLoaded(true);
    } catch (err) {
      console.error(err);
      setError('Failed to load invoice data');
    } finally {
      setLoading(false);
    }
  }, [invoiceId, user_id]);

  // The bursary-specific active term (fetchActiveSessionTerm) 404s whenever
  // it hasn't been explicitly configured yet — the common case for a fresh
  // setup (see BursarySetup.jsx's loadSessionTerms) — so that must fall
  // back to the school's actual active session/term instead of blocking
  // this page outright.
  useEffect(() => {
    const init = async () => {
      try {
        let active = null;

        const sessionRes = await fetchActiveSessionTerm().catch(() => null);
        if (sessionRes?.status && sessionRes.data) {
          active = {
            session_id: sessionRes.data.session_id,
            term_id: sessionRes.data.term_id,
            session: sessionRes.data.session_name || '',
            term: sessionRes.data.term_name || '',
          };
        } else {
          const tenantRes = await fetchActiveTenantSessionTerm();
          if (tenantRes?.status && tenantRes.data) {
            active = {
              session_id: tenantRes.data.session_id,
              term_id: tenantRes.data.term_id,
              session: tenantRes.data.session?.session_name || '',
              term: tenantRes.data.term?.term_name || '',
            };
          }
        }

        if (active) {
          setSessionInfo(active);
          await fetchInvoiceData();
        } else {
          setLoading(false);
          setError('No active session/term found. Please configure bursary settings first.');
        }
      } catch (err) {
        console.error('Failed to fetch active session:', err);
        setError('Failed to load session/term information');
        setLoading(false);
      }
    };
    init();
  }, [fetchInvoiceData]);

  useEffect(() => {
    const handler = () => {
      notify.success('Payment successful and confirmed!');
      fetchInvoiceData();
    };
    window.addEventListener('paymentCompleted', handler);
    return () => window.removeEventListener('paymentCompleted', handler);
  }, [fetchInvoiceData]);

  /* ── Smart wallet default ── */
  /* Once there's something to pay, auto-pick the first wallet that can
     actually cover it — saves the parent a step, and never overrides a
     choice they've already made themselves. */
  useEffect(() => {
    if (selectedWallet || grandTotal <= 0) return;
    const sufficient = availableWallets.find((w) => w.balance >= grandTotal);
    setSelectedWallet(sufficient?.id || availableWallets[0]?.id || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grandTotal]);

  /* ── Pay Now ── */
  const handlePayNow = async () => {
    if (grandTotal <= 0) {
      notify.error('Please select at least one item to pay');
      return;
    }

    if (submittingPayment) return; // already in flight — ignore repeat clicks
    setSubmittingPayment(true);

    const payload = [];

    compFees.forEach((fee) => {
      if (fee.checked && Number(fee.payable || 0) > 0) {
        payload.push({
          bursary_schedule_id: fee.bursary_schedule_id || fee.id,
          user_id,
          session_term_id: sessionInfo?.session_term_id,
          amount: fee.amount,
          instValue: fee.payable,
          paymentname: {
            name: fee.description || fee.payment_name,
            rev_code: fee.rev_code,
          },
          fee_bearer: fee.fee_bearer,
          checked: true,
          fname: studentInfo?.name?.split(' ')[0] || '',
          lname: studentInfo?.name?.split(' ').slice(1).join(' ') || '',
          payment_type: 'ONLINE',
        });
      }
    });

    optFees.forEach((fee) => {
      if (fee.checked && Number(fee.payable || 0) > 0) {
        payload.push({
          bursary_schedule_id: fee.bursary_schedule_id || fee.id,
          user_id,
          session_term_id: sessionInfo?.session_term_id,
          amount: fee.amount,
          instValue: fee.payable,
          paymentname: {
            name: fee.description || fee.payment_name,
            rev_code: fee.rev_code,
          },
          fee_bearer: fee.fee_bearer,
          checked: true,
          fname: studentInfo?.name?.split(' ')[0] || '',
          lname: studentInfo?.name?.split(' ').slice(1).join(' ') || '',
          payment_type: 'ONLINE',
        });
      }
    });

    if (payload.length === 0) {
      notify.info('No valid items selected for payment');
      setSubmittingPayment(false);
      return;
    }

    try {
      const res = await createPendingPayment({ schedules: payload, payer_user_id: selectedWallet });
      // console.log('Full API response:', res?.success);
      // console.log('SkoolPay on window:', window.SkoolPay);
      if (res?.success) {
        notify.success('Payment initiated successfully!');

        // Trigger Payment Gateway Directly ===
        const paymentData = res?.data;
        const hash = res.xpress;
        const gatewayCode = res.gateway_code;
        const pubKey = res.pub_key;

        const data = paymentData.map((item) => ({
          ...item,
          gateway_code: gatewayCode,
          pub_key: pubKey,
          hash: hash,
        }));

        makePayment(data, hash);
        // fetchInvoiceData();
      }
    } catch (err) {
      console.error(err);
      notify.error(err.response?.data?.message || 'Payment initiation failed');
    } finally {
      setSubmittingPayment(false);
    }
  };

  /* SECTION HEADER BLOCK */
  /* Renders just the colored title strip — no border/radius/margin of its
     own. It's meant to sit flush on top of a content Box inside a single
     outer Paper (see the two "section" wrappers below), so the bar and its
     fees read as one attached panel instead of two floating boxes. */
  const renderHeaderBlock = ({ title, borderLeftColor, icon, action }) => (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { xs: 'stretch', sm: 'center' },
        justifyContent: 'space-between',
        p: 1.5,
        gap: { xs: 1.5, sm: 0 },
        bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'white',
        borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`,
        borderLeft: `5px solid ${borderLeftColor}`,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 34,
            height: 34,
            borderRadius: '8px',
            border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0'}`,
            bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc',
            color: isDark ? '#cbd5e1' : '#64748b',
          }}
        >
          {icon}
        </Box>
        <Typography variant="subtitle1" fontWeight={700} color={isDark ? '#f1f5f9' : '#334155'}>
          {title}
        </Typography>
      </Box>
      <Box>{action}</Box>
    </Box>
  );

  /* ───────────────────────────────────────────── */
  /* LOADING / ERROR SCREEN                       */
  /* ───────────────────────────────────────────── */
  if (loading && !dataLoaded) {
    return (
      <PageContainer title="Pay Invoice">
        <Breadcrumb title="Pay Invoice" items={BCrumb} />
        <Box
          sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}
        >
          <CircularProgress size={40} />
        </Box>
      </PageContainer>
    );
  }

  if (error && !dataLoaded) {
    return (
      <PageContainer title="Pay Invoice">
        <Breadcrumb title="Pay Invoice" items={BCrumb} />
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: 400,
            px: 2,
          }}
        >
          <Paper
            elevation={0}
            sx={{
              maxWidth: 440,
              width: '100%',
              textAlign: 'center',
              borderRadius: 3,
              p: { xs: 3, sm: 4 },
              border: '1px solid',
              borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0',
            }}
          >
            <Box
              sx={{
                width: 64,
                height: 64,
                borderRadius: '50%',
                bgcolor: isDark ? 'rgba(239,68,68,0.12)' : '#fef2f2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mx: 'auto',
                mb: 2,
              }}
            >
              <ReceiptLongOutlinedIcon sx={{ fontSize: 32, color: 'error.main' }} />
            </Box>
            <Typography variant="h6" fontWeight={700} gutterBottom>
              No Invoice Found
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {error}
            </Typography>
          </Paper>
        </Box>
      </PageContainer>
    );
  }

  const studentName = studentInfo?.name || 'Unknown Student';
  const studentLearnerId = studentInfo?.user_id || '—';
  const studentClassName = studentInfo?.class_name || '—';
  const studentGender = studentInfo?.gender || '';
  const studentArm = studentInfo?.class_arm || '';
  const invoiceNumber = invoiceInfo?.invoice_number || '';
  const breadcrumbTitle = `Pay Invoice${invoiceNumber ? ` #${invoiceNumber}` : ''}`;

  const BCrumbLive = [
    { to: '/', title: 'Home' },
    { title: 'Bursary' },
    { to: '/class-ledger', title: 'Class Ledger' },
    { title: breadcrumbTitle },
  ];

  /* ── Convenience: quick "N of M selected" counters ── */
  const compSelectedCount = compFees.filter((f) => f.checked).length;
  const optSelectedCount = optFees.filter((f) => f.checked).length;

  /* ── Intelligence: flag a wallet that can't cover the current total ── */
  const selectedWalletObj = availableWallets.find((w) => w.id === selectedWallet);
  const insufficientBalance =
    grandTotal > 0 && !!selectedWalletObj && selectedWalletObj.balance < grandTotal;

  return (
    <PageContainer title={breadcrumbTitle}>
      <Breadcrumb title={breadcrumbTitle} items={BCrumbLive} />
      <Box sx={{ pb: 4 }}>
        {/* HEADER — Student Info */}
        <Box sx={{ mb: 2, mt: 1.5 }}>
          <Paper
            elevation={0}
            sx={{
              p: 1.5,
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justifyContent: 'space-between',
              alignItems: { xs: 'flex-start', sm: 'center' },
              gap: 1.5,
              bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`,
              borderRadius: '12px',
              boxShadow: isDark ? 'none' : '0 1px 3px rgba(0,0,0,0.04)',
            }}
          >
            {/* LEFT: Student Profile Row */}
            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', width: '100%' }}>
              <Avatar sx={{ width: 44, height: 44 }}>
                <PersonOutlineIcon sx={{ fontSize: 24 }} />
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
                  <Typography variant="subtitle1" fontWeight={800} color="text.primary" noWrap>
                    {studentName}
                  </Typography>
                  {studentGender && (
                    <Chip
                      label={
                        studentGender.toLowerCase() === 'male'
                          ? 'Male'
                          : studentGender.toLowerCase() === 'female'
                            ? 'Female'
                            : studentGender
                      }
                      size="small"
                      color={
                        studentGender.toLowerCase() === 'male'
                          ? 'info'
                          : studentGender.toLowerCase() === 'female'
                            ? 'secondary'
                            : 'default'
                      }
                      variant="outlined"
                      sx={{ fontWeight: 700 }}
                    />
                  )}
                </Stack>
                <Typography
                  variant="body2"
                  fontWeight={600}
                  color="text.secondary"
                  noWrap
                  sx={{ display: 'block' }}
                >
                  ID {studentLearnerId} &nbsp;·&nbsp; {studentClassName} &nbsp; {studentArm}{' '}
                  &nbsp;·&nbsp;
                  {activeSessionInfo.session} {activeSessionInfo.term}
                </Typography>
              </Box>
            </Box>

            {/* Print + Back — top right, extreme end */}
            <Stack direction="row" spacing={1} sx={{ flexShrink: 0, flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                size="small"
                color="inherit"
                onClick={() => setPrintModalOpen(true)}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Print
              </Button>
              <Button
                variant="outlined"
                size="small"
                onClick={() => navigate('/class-ledger')}
                startIcon={<ArrowBackIcon fontSize="small" />}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Back
              </Button>
            </Stack>
          </Paper>
        </Box>

        {/* ══════════════════════════════════════════════ */}
        {/* CHECKOUT LAYOUT — fees (left) + sticky summary (right) */}
        {/* Reversed column order on mobile puts the summary/pay panel   */}
        {/* first, so totals and the wallet picker are visible without   */}
        {/* scrolling all the way down.                                 */}
        {/* ══════════════════════════════════════════════ */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column-reverse', lg: 'row' },
            alignItems: 'flex-start',
            gap: 2.5,
          }}
        >
          {/* ── LEFT: Fee tables ── */}
          <Box sx={{ flex: 1, minWidth: 0, width: '100%' }}>
            {/* ERROR ALERT */}
            {error && (
              <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
                {error}
              </Alert>
            )}

            {/* OWING WARNING */}
            {owingInfo?.owing_status === 'owing' && (
              <Alert severity="error" sx={{ mb: 2, fontSize: '1.05rem' }}>
                <strong>Outstanding Balance Detected</strong>
                <br />
                You need to pay for the previous term you owe{' '}
                <strong>{owingInfo.owing_session_label}</strong> before you can pay for this term.
              </Alert>
            )}

            {/* ══════════════════════════════════════════════ */}
            {/* COMPULSORY PAYMENT                           */}
            {/* No table here on purpose — a 9-column money table forced a  */}
            {/* horizontal scroll in the narrower checkout column. Each fee */}
            {/* is a self-contained card instead, so it wraps and never    */}
            {/* needs a scrollbar to read an amount. The header bar and    */}
            {/* the fee list share one outer Paper — no gap between them — */}
            {/* so they read as a single attached panel.                   */}
            {/* ══════════════════════════════════════════════ */}
            <Paper
              variant="outlined"
              sx={{
                borderRadius: '10px',
                overflow: 'hidden',
                mb: 3,
                borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0',
              }}
            >
              {renderHeaderBlock({
                title: `Compulsory Payment${owingInfo?.owing_session_label ? ` - ${owingInfo.owing_session_label}` : ''}`,
                borderLeftColor: '#10b981',
                icon: <ReceiptLongOutlinedIcon fontSize="small" />,
                action: (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary">
                      Subtotal ₦{format(compTotal)}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        color={isDark ? '#94a3b8' : '#475569'}
                      >
                        Select All
                      </Typography>
                      <Checkbox
                        size="small"
                        checked={compFees.length > 0 && compFees.every((f) => f.checked)}
                        indeterminate={
                          compFees.some((f) => f.checked) && !compFees.every((f) => f.checked)
                        }
                        onChange={(e) => handleAllCompCheckChange(e.target.checked)}
                        sx={{ p: 0.5 }}
                      />
                    </Box>
                  </Box>
                ),
              })}

              <Box
                sx={{
                  p: 1.5,
                  bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                }}
              >
                {compFees.length === 0 ? (
                  <Typography
                    variant="body1"
                    color="text.secondary"
                    sx={{ textAlign: 'center', py: 2.5 }}
                  >
                    No compulsory fees found for this invoice.
                  </Typography>
                ) : (
                  <Stack spacing={1}>
                    {compFees.map((fee, idx) => (
                      <Paper
                        key={fee.id}
                        variant="outlined"
                        onClick={() => handleCompCheckChange(fee.id, !fee.checked)}
                        sx={{
                          p: 0.75,
                          borderRadius: 2,
                          cursor: 'pointer',
                          borderColor: fee.checked
                            ? 'success.main'
                            : isDark
                              ? 'rgba(255,255,255,0.1)'
                              : '#e2e8f0',
                          bgcolor: fee.checked
                            ? isDark
                              ? 'rgba(16,185,129,0.12)'
                              : '#ecfdf5'
                            : isDark
                              ? 'rgba(255,255,255,0.03)'
                              : '#ffffff',
                        }}
                      >
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            flexWrap: { xs: 'wrap', sm: 'nowrap' },
                          }}
                        >
                          <Checkbox
                            size="small"
                            checked={fee.checked}
                            onChange={(e) => handleCompCheckChange(fee.id, e.target.checked)}
                            onClick={(e) => e.stopPropagation()}
                            sx={{ p: 0.5 }}
                          />

                          {/* Description + amount breakdown — stacked so the
                              breakdown (now spelling out Discount/Penalty in
                              full) wraps instead of truncating money info */}
                          <Box
                            sx={{
                              display: 'flex',
                              flexDirection: 'column',
                              minWidth: 0,
                              flex: '1 1 200px',
                            }}
                          >
                            <Typography variant="body2" fontWeight={700} color="text.primary">
                              {idx + 1}. {fee.description}
                            </Typography>
                            <Box
                              sx={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                rowGap: 0.25,
                                columnGap: 1,
                                mt: 0.25,
                              }}
                            >
                              <Typography
                                variant="body2"
                                fontWeight={600}
                                color="text.secondary"
                                sx={{ fontSize: '0.9375rem' }}
                              >
                                ₦{format(fee.amount)}
                              </Typography>
                              <Typography
                                variant="body2"
                                fontWeight={600}
                                color="text.secondary"
                                sx={{ fontSize: '0.9375rem' }}
                              >
                                Paid ₦{format(fee.paid_amount)}
                              </Typography>
                              <Typography
                                variant="body2"
                                fontWeight={700}
                                color={fee.balance > 0 ? 'error.main' : 'success.main'}
                                sx={{ fontSize: '0.9375rem' }}
                              >
                                Bal ₦{format(fee.balance)}
                              </Typography>
                              {fee.discount_amount > 0 && (
                                <Typography
                                  variant="body2"
                                  fontWeight={600}
                                  color="info.main"
                                  sx={{ fontSize: '0.9375rem' }}
                                >
                                  Discount ₦{format(fee.discount_amount)}
                                </Typography>
                              )}
                              {fee.penalty_amount > 0 && (
                                <Typography
                                  variant="body2"
                                  fontWeight={600}
                                  color="warning.main"
                                  sx={{ fontSize: '0.9375rem' }}
                                >
                                  Penalty ₦{format(fee.penalty_amount)}
                                </Typography>
                              )}
                            </Box>
                          </Box>

                          {/* Installment dropdown (percentage) OR custom amount input — INTERACTIVE */}
                          <Box sx={{ flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                            {installmentalSetting === 'percentage' ? (
                              <FormControl size="small" sx={{ minWidth: 100 }}>
                                <Select
                                  value={fee.installment_id || ''}
                                  onChange={(e) => handleInstallmentChange(fee.id, e.target.value)}
                                  displayEmpty
                                  sx={{
                                    borderRadius: 2,
                                    '& .MuiSelect-select': { py: 0.5, fontSize: '0.8125rem' },
                                  }}
                                >
                                  <MenuItem value="">
                                    <em>Select</em>
                                  </MenuItem>
                                  {(fee.installments || []).map((inst) => (
                                    <MenuItem key={inst.id} value={inst.id}>
                                      {inst.inst1 ? `${inst.inst1}%` : `Remaining ${inst.inst2}%`}
                                    </MenuItem>
                                  ))}
                                </Select>
                              </FormControl>
                            ) : (
                              <TextField
                                size="small"
                                type="number"
                                sx={{ width: 100, bgcolor: isDark ? 'rgba(0,0,0,0.1)' : 'white' }}
                                value={fee.custom_amount}
                                onChange={(e) =>
                                  handleCustomAmountChange(fee.id, e.target.value, 'comp')
                                }
                                inputProps={{ min: 0, max: fee.balance }}
                              />
                            )}
                          </Box>

                          {/* Payable — recalculates on installment/amount change */}
                          <Typography
                            variant="subtitle1"
                            fontWeight={800}
                            color="primary.main"
                            sx={{
                              flexShrink: 0,
                              minWidth: 80,
                              textAlign: 'right',
                              fontSize: '1.1rem',
                            }}
                          >
                            ₦{format(fee.payable)}
                          </Typography>
                        </Box>
                      </Paper>
                    ))}
                  </Stack>
                )}
              </Box>
            </Paper>

            {/* ══════════════════════════════════════════════ */}
            {/* OPTIONAL PAYMENT — card list, same reasoning as Compulsory */}
            {/* Header bar + content share one outer Paper — no gap — same as   */}
            {/* the Compulsory section above.                                  */}
            {/* ══════════════════════════════════════════════ */}
            <Paper
              variant="outlined"
              sx={{
                borderRadius: '10px',
                overflow: 'hidden',
                mb: 3,
                borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0',
              }}
            >
              {renderHeaderBlock({
                title: `Optional Payment${owingInfo?.owing_session_label ? ` - ${owingInfo.owing_session_label}` : ''}`,
                borderLeftColor: '#3b82f6',
                icon: <ReceiptLongOutlinedIcon fontSize="small" />,
                action: (
                  <Box
                    sx={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: { xs: 1.5, sm: 2 },
                      justifyContent: { xs: 'flex-start', sm: 'flex-end' },
                    }}
                  >
                    {optionalEnabled && optFees.length > 0 && (
                      <>
                        <Typography variant="caption" fontWeight={700} color="text.secondary">
                          Subtotal ₦{format(optTotal)}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <Typography
                            variant="body2"
                            fontWeight={600}
                            color={isDark ? '#94a3b8' : '#475569'}
                          >
                            Select All
                          </Typography>
                          <Checkbox
                            size="small"
                            checked={optFees.length > 0 && optFees.every((f) => f.checked)}
                            indeterminate={
                              optFees.some((f) => f.checked) && !optFees.every((f) => f.checked)
                            }
                            onChange={(e) => handleAllOptCheckChange(e.target.checked)}
                            sx={{ p: 0.5 }}
                          />
                        </Box>
                      </>
                    )}
                    {/* Enable / disable optional section */}
                    {can('bursary_manager.ledger.create_invoice_discount') && (
                      <Switch
                        checked={optionalEnabled}
                        onChange={(e) => setOptionalEnabled(e.target.checked)}
                        sx={{
                          '& .MuiSwitch-switchBase.Mui-checked': {
                            color: '#8338ec',
                            '& + .MuiSwitch-track': { backgroundColor: '#8338ec' },
                          },
                        }}
                      />
                    )}
                    {owingInfo?.owing_status !== 'owing' && (
                      <Button
                        variant="contained"
                        size="small"
                        startIcon={<AddIcon />}
                        onClick={handleOpenOptionalModal}
                        sx={{ textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}
                      >
                        Add Optional Pay.
                      </Button>
                    )}
                  </Box>
                ),
              })}

              <Box
                sx={{
                  p: 1.5,
                  bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                }}
              >
                {optionalEnabled && optFees.length > 0 ? (
                  <Stack spacing={1}>
                    {optFees.map((fee, idx) => (
                      <Paper
                        key={fee.id}
                        variant="outlined"
                        onClick={() => handleOptCheckChange(fee.id, !fee.checked)}
                        sx={{
                          p: 0.75,
                          borderRadius: 2,
                          cursor: 'pointer',
                          borderColor: fee.checked
                            ? 'success.main'
                            : isDark
                              ? 'rgba(255,255,255,0.1)'
                              : '#e2e8f0',
                          bgcolor: fee.checked
                            ? isDark
                              ? 'rgba(16,185,129,0.12)'
                              : '#ecfdf5'
                            : isDark
                              ? 'rgba(255,255,255,0.03)'
                              : '#ffffff',
                        }}
                      >
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            flexWrap: { xs: 'wrap', sm: 'nowrap' },
                          }}
                        >
                          <Checkbox
                            size="small"
                            checked={fee.checked}
                            onChange={(e) => handleOptCheckChange(fee.id, e.target.checked)}
                            onClick={(e) => e.stopPropagation()}
                            sx={{ p: 0.5 }}
                          />

                          {/* Description + amount breakdown — stacked so the
                              breakdown (now spelling out Discount/Penalty in
                              full) wraps instead of truncating money info */}
                          <Box
                            sx={{
                              display: 'flex',
                              flexDirection: 'column',
                              minWidth: 0,
                              flex: '1 1 200px',
                            }}
                          >
                            <Typography variant="body2" fontWeight={700} color="text.primary">
                              {idx + 1}. {fee.description}
                            </Typography>
                            <Box
                              sx={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                rowGap: 0.25,
                                columnGap: 1,
                                mt: 0.25,
                              }}
                            >
                              <Typography
                                variant="body2"
                                fontWeight={600}
                                color="text.secondary"
                                sx={{ fontSize: '0.9375rem' }}
                              >
                                ₦{format(fee.amount)}
                              </Typography>
                              <Typography
                                variant="body2"
                                fontWeight={600}
                                color="text.secondary"
                                sx={{ fontSize: '0.9375rem' }}
                              >
                                Paid ₦{format(fee.paid_amount)}
                              </Typography>
                              <Typography
                                variant="body2"
                                fontWeight={700}
                                color={fee.balance > 0 ? 'error.main' : 'success.main'}
                                sx={{ fontSize: '0.9375rem' }}
                              >
                                Bal ₦{format(fee.balance)}
                              </Typography>
                              {fee.discount_amount > 0 && (
                                <Typography
                                  variant="body2"
                                  fontWeight={600}
                                  color="info.main"
                                  sx={{ fontSize: '0.9375rem' }}
                                >
                                  Discount ₦{format(fee.discount_amount)}
                                </Typography>
                              )}
                              {fee.penalty_amount > 0 && (
                                <Typography
                                  variant="body2"
                                  fontWeight={600}
                                  color="warning.main"
                                  sx={{ fontSize: '0.9375rem' }}
                                >
                                  Penalty ₦{format(fee.penalty_amount)}
                                </Typography>
                              )}
                            </Box>
                          </Box>

                          {/* Payable */}
                          <Typography
                            variant="subtitle1"
                            fontWeight={800}
                            color="primary.main"
                            sx={{
                              flexShrink: 0,
                              minWidth: 80,
                              textAlign: 'right',
                              fontSize: '1.1rem',
                            }}
                          >
                            ₦{format(fee.payable)}
                          </Typography>
                        </Box>

                        {(fee.selectedOptions || []).length > 0 && (
                          <Box
                            sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, pl: 4.5, mt: 0.5 }}
                          >
                            {fee.selectedOptions.map((opt, oi) => {
                              const optionData =
                                typeof opt === 'number'
                                  ? fee.optionsPool?.find((o) => o.option_id === opt)
                                  : opt;
                              const quantity = Number(optionData?.quantity) || 1;
                              const lineAmount =
                                optionData?.line_amount ?? (optionData?.amount || 0) * quantity;

                              return (
                                <Chip
                                  key={optionData?.option_id || oi}
                                  label={`${optionData?.option_name || 'Option'}${quantity > 1 ? ` x${quantity}` : ''} : ₦${format(lineAmount)}`}
                                  size="small"
                                  variant="outlined"
                                  color="primary"
                                  sx={{ fontWeight: 600, fontSize: '0.75rem' }}
                                />
                              );
                            })}
                          </Box>
                        )}
                      </Paper>
                    ))}
                  </Stack>
                ) : optionalEnabled ? (
                  <Typography
                    variant="body1"
                    color="text.secondary"
                    sx={{ textAlign: 'center', py: 2.5 }}
                  >
                    No outstanding optional fees. All optional payments have been cleared.
                  </Typography>
                ) : null}
              </Box>
            </Paper>
          </Box>
          {/* ── end LEFT column ── */}

          {/* ── RIGHT: Sticky Payment Summary — the "checkout panel" ── */}
          <Box
            sx={{
              width: { xs: '100%', lg: 340 },
              flexShrink: 0,
              position: { lg: 'sticky' },
              top: { lg: 88 },
            }}
          >
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: '12px',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`,
                bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#ffffff',
                boxShadow: isDark ? 'none' : '0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              <Typography variant="subtitle2" fontWeight={800}>
                Payment Summary
              </Typography>
              <Divider sx={{ my: 1 }} />

              {compFees.length > 0 && (
                <Box
                  sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <Typography variant="body2" color="text.secondary">
                    Compulsory ({compSelectedCount}/{compFees.length})
                  </Typography>
                  <Typography variant="body2" fontWeight={700}>
                    ₦{format(compTotal)}
                  </Typography>
                </Box>
              )}
              {optionalEnabled && optFees.length > 0 && (
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mt: 0.5,
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    Optional ({optSelectedCount}/{optFees.length})
                  </Typography>
                  <Typography variant="body2" fontWeight={700}>
                    ₦{format(optTotal)}
                  </Typography>
                </Box>
              )}

              <Divider sx={{ my: 1 }} />

              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mb: 1.5,
                }}
              >
                <Typography variant="subtitle2" fontWeight={700}>
                  Total Payable
                </Typography>
                <Typography variant="h5" fontWeight={900} color="primary.main">
                  ₦{format(grandTotal)}
                </Typography>
              </Box>

              <Typography
                variant="caption"
                fontWeight={800}
                color="primary.main"
                sx={{ textTransform: 'uppercase', letterSpacing: '0.5px' }}
              >
                Pay From
              </Typography>
              <Stack spacing={1} sx={{ mt: 1, mb: 1.5 }}>
                {walletsLoading ? (
                  <>
                    <Box
                      sx={{
                        height: 64,
                        borderRadius: 1.5,
                        bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#f1f5f9',
                      }}
                    />
                    <Box
                      sx={{
                        height: 64,
                        borderRadius: 1.5,
                        bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#f1f5f9',
                      }}
                    />
                  </>
                ) : availableWallets.length === 0 ? (
                  <Alert
                    severity="info"
                    sx={{ borderRadius: 1.5 }}
                    action={
                      <Button
                        size="small"
                        variant="outlined"
                        color="warning"
                        onClick={handleCreateWallet}
                        disabled={creatingWallet}
                        startIcon={creatingWallet ? <CircularProgress size={14} /> : null}
                      >
                        {creatingWallet ? 'Creating…' : 'Create Wallet'}
                      </Button>
                    }
                  >
                    No wallet has been generated yet.
                  </Alert>
                ) : (
                  availableWallets.map((wallet) => {
                    const walletInsufficient = grandTotal > 0 && wallet.balance < grandTotal;
                    return (
                      <Box
                        key={wallet.id}
                        onClick={() => setSelectedWallet(wallet.id)}
                        sx={{
                          p: 1,
                          borderRadius: 1.5,
                          cursor: 'pointer',
                          transition: 'all .15s',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1,
                          bgcolor:
                            selectedWallet === wallet.id
                              ? isDark
                                ? 'rgba(25,118,210,0.2)'
                                : '#e0e7ff'
                              : isDark
                                ? 'rgba(25,118,210,0.05)'
                                : '#f0f4ff',
                          border: '1.5px solid',
                          borderColor: selectedWallet === wallet.id ? 'primary.main' : 'divider',
                          '&:hover': { borderColor: 'primary.main' },
                        }}
                      >
                        <Radio
                          checked={selectedWallet === wallet.id}
                          value={wallet.id}
                          size="small"
                          sx={{
                            color: 'error.main',
                            p: 0,
                            '&.Mui-checked': { color: 'error.main' },
                          }}
                        />
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 1,
                            }}
                          >
                            <Typography
                              variant="caption"
                              fontWeight={700}
                              noWrap
                              sx={{ minWidth: 0 }}
                            >
                              {wallet.label}
                            </Typography>
                            <Typography
                              variant="body2"
                              fontWeight={800}
                              color="error.main"
                              sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                            >
                              ₦{format(wallet.balance)}
                            </Typography>
                          </Box>
                          <Typography
                            variant="caption"
                            color="text.primary"
                            noWrap
                            sx={{ display: 'block', fontWeight: 600 }}
                          >
                            {wallet.name}
                          </Typography>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            noWrap
                            sx={{ display: 'block' }}
                          >
                            Wallet No: {wallet.wallet_no}
                            {wallet.bank_name && ` (${wallet.bank_name})`}
                          </Typography>
                          {walletInsufficient && (
                            <Chip
                              label="Insufficient balance"
                              size="small"
                              color="error"
                              variant="outlined"
                              sx={{
                                height: 18,
                                fontSize: '0.65rem',
                                mt: 0.5,
                                '& .MuiChip-label': { px: 0.75 },
                              }}
                            />
                          )}
                        </Box>
                      </Box>
                    );
                  })
                )}
              </Stack>

              {insufficientBalance && (
                <Alert severity="warning" sx={{ mb: 1.5, py: 0.25 }}>
                  This wallet's balance is below the total payable — choose another wallet or reduce
                  your selection.
                </Alert>
              )}

              <Button
                fullWidth
                variant="contained"
                disabled={grandTotal === 0}
                onClick={() => {
                  if (grandTotal <= 0) {
                    notify.error('Please select at least one item to pay');
                    return;
                  }
                  setConfirmModalOpen(true);
                }}
                sx={{ py: 1.2, fontWeight: 700, fontSize: '1rem' }}
              >
                {grandTotal > 0 ? `Pay Now · ₦${format(grandTotal)}` : 'Pay Now'}
              </Button>
            </Paper>
          </Box>
        </Box>
      </Box>

      {/* ══════════════════════════════════════════════ */}
      {/* PAYMENT CONFIRMATION MODAL                   */}
      {/* ══════════════════════════════════════════════ */}
      <Dialog
        open={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Confirm Payment</DialogTitle>
        <Divider />
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Typography variant="body1" color="text.secondary">
              You are about to make a payment for:
            </Typography>
            <Box
              sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#f8fafc', borderRadius: 2, p: 2 }}
            >
              <Typography variant="body2" fontWeight={600} color="text.secondary">
                Student
              </Typography>
              <Typography variant="body1" fontWeight={700}>
                {studentName}
              </Typography>
            </Box>
            {compTotal > 0 && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">
                  Compulsory
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  ₦{format(compTotal)}
                </Typography>
              </Box>
            )}
            {optTotal > 0 && (
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">
                  Optional
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  ₦{format(optTotal)}
                </Typography>
              </Box>
            )}
            <Divider />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="subtitle1" fontWeight={700}>
                Total
              </Typography>
              <Typography variant="h6" fontWeight={800} color="primary.main">
                ₦{format(grandTotal)}
              </Typography>
            </Box>

            <Divider sx={{ my: 2 }} />

            <Typography variant="subtitle1" fontWeight={600} mb={1}>
              Pay From
            </Typography>
            <Stack spacing={1}>
              {availableWallets.length === 0 ? (
                <Alert
                  severity="info"
                  sx={{ borderRadius: 1.5 }}
                  action={
                    <Button
                      size="small"
                      variant="outlined"
                      color="warning"
                      onClick={handleCreateWallet}
                      disabled={creatingWallet}
                      startIcon={creatingWallet ? <CircularProgress size={14} /> : null}
                    >
                      {creatingWallet ? 'Creating…' : 'Create Wallet'}
                    </Button>
                  }
                >
                  No wallet has been generated yet.
                </Alert>
              ) : (
                availableWallets.map((wallet) => (
                  <Box
                    key={wallet.id}
                    onClick={() => setSelectedWallet(wallet.id)}
                    sx={{
                      p: 1,
                      borderRadius: 1.5,
                      cursor: 'pointer',
                      transition: 'all .15s',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      bgcolor:
                        selectedWallet === wallet.id
                          ? isDark
                            ? 'rgba(25,118,210,0.2)'
                            : '#e0e7ff'
                          : isDark
                            ? 'rgba(25,118,210,0.05)'
                            : '#f0f4ff',
                      border: '1.5px solid',
                      borderColor: selectedWallet === wallet.id ? 'primary.main' : 'divider',
                      '&:hover': { borderColor: 'primary.main' },
                    }}
                  >
                    <Radio
                      checked={selectedWallet === wallet.id}
                      value={wallet.id}
                      size="small"
                      sx={{
                        color: 'error.main',
                        p: 0,
                        '&.Mui-checked': { color: 'error.main' },
                      }}
                    />
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 1,
                        }}
                      >
                        <Typography variant="caption" fontWeight={700} noWrap sx={{ minWidth: 0 }}>
                          {wallet.label}
                        </Typography>
                        <Typography
                          variant="body2"
                          fontWeight={800}
                          color="error.main"
                          sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                        >
                          ₦{format(wallet.balance)}
                        </Typography>
                      </Box>
                      <Typography
                        variant="caption"
                        color="text.primary"
                        noWrap
                        sx={{ display: 'block', fontWeight: 600 }}
                      >
                        {wallet.name}
                      </Typography>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        noWrap
                        sx={{ display: 'block' }}
                      >
                        Wallet No: {wallet.wallet_no}
                        {wallet.bank_name && ` (${wallet.bank_name})`}
                      </Typography>
                    </Box>
                  </Box>
                ))
              )}
            </Stack>

            {insufficientBalance && (
              <Alert severity="warning" sx={{ py: 0.25 }}>
                This wallet's balance is below the total payable.
              </Alert>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button
            variant="contained"
            size="small"
            color="inherit"
            onClick={() => setConfirmModalOpen(false)}
          >
            Cancel
          </Button>
          <Button
            size="small"
            // A wallet selection is only required when there's actually a
            // wallet to choose from — if none exists yet (availableWallets
            // is empty), the payment should still proceed: SkoolPay's own
            // widget creates one as part of the checkout flow itself.
            disabled={(availableWallets.length > 0 && !selectedWallet) || submittingPayment}
            onClick={() => {
              setConfirmModalOpen(false);
              handlePayNow();
            }}
            sx={{ fontWeight: 600 }}
          >
            Confirm & Pay
          </Button>
        </DialogActions>
      </Dialog>

      {/* ══════════════════════════════════════════════ */}
      {/* OPTIONAL PAYMENT MODAL                       */}
      {/* ══════════════════════════════════════════════ */}
      <Dialog open={optionalModalOpen} onClose={handleCloseOptionalModal} maxWidth="sm" fullWidth>
        <DialogTitle
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontWeight: 700,
          }}
        >
          <Box>
            <Typography variant="h6" fontWeight={700}>
              Add Optional Payments
            </Typography>
            {studentInfo && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {studentInfo.name} ({studentInfo.user_id})
              </Typography>
            )}
          </Box>
          <IconButton onClick={handleCloseOptionalModal} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ px: { xs: 2, sm: 3 } }}>
          {loadingOptionalPayments ? (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}>
              <CircularProgress />
            </Box>
          ) : optionalPaymentList.length === 0 ? (
            <Alert severity="info" sx={{ mt: 2 }}>
              No optional payments available for this class/category.
            </Alert>
          ) : (
            <Stack spacing={1} sx={{ mt: 1 }}>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  mb: 1,
                }}
              >
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={allOptionalSelected}
                      indeterminate={selectedOptionalIds.size > 0 && !allOptionalSelected}
                      onChange={handleToggleAllOptional}
                      color="primary"
                    />
                  }
                  label={
                    <Typography variant="body2" fontWeight={600}>
                      {allOptionalSelected ? 'Deselect All' : 'Select All'}
                    </Typography>
                  }
                />
                <Typography variant="caption" color="text.secondary">
                  {selectedOptionalIds.size} of {allOptionalItems.length} selected
                </Typography>
              </Box>

              <Divider />

              {optionalPaymentList.map((group) => (
                <Box key={group.payment_name_id} sx={{ mt: 1 }}>
                  <Typography
                    variant="subtitle2"
                    fontWeight={700}
                    color="primary.main"
                    gutterBottom
                  >
                    {group.payment_name}
                  </Typography>
                  <Stack spacing={0.5} sx={{ pl: 1 }}>
                    {group.options.map((opt) => {
                      const isSelected = selectedOptionalIds.has(opt.option_id);
                      const quantity = optionalQuantities[opt.option_id] || 1;
                      const unitAmount = Number(opt.amount) || 0;

                      return (
                        <Box key={opt.option_id} display="flex" alignItems="center" gap={1}>
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={isSelected}
                                onChange={() => handleToggleOptionalItem(opt.option_id)}
                                size="small"
                                color="primary"
                              />
                            }
                            label={
                              <Box
                                display="flex"
                                justifyContent="space-between"
                                alignItems="center"
                                width="100%"
                                sx={{ minWidth: { xs: 140, sm: 200 } }}
                              >
                                <Typography
                                  variant="body2"
                                  noWrap
                                  sx={{
                                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
                                    mr: 1,
                                    minWidth: 0,
                                  }}
                                >
                                  {opt.option_name}
                                </Typography>
                                <Typography
                                  variant="body2"
                                  fontWeight={700}
                                  color="text.secondary"
                                  sx={{
                                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
                                    whiteSpace: 'nowrap',
                                    flexShrink: 0,
                                  }}
                                >
                                  ₦{(unitAmount * quantity).toLocaleString()}
                                  {quantity > 1 &&
                                    ` (${quantity} × ₦${unitAmount.toLocaleString()})`}
                                </Typography>
                              </Box>
                            }
                            sx={{
                              mx: 0,
                              flex: 1,
                              '& .MuiFormControlLabel-label': { width: '100%' },
                            }}
                          />
                          {isSelected && (
                            <Box
                              display="flex"
                              flexDirection="column"
                              alignItems="center"
                              flexShrink={0}
                            >
                              <TextField
                                type="number"
                                size="small"
                                label="Qty"
                                value={quantity}
                                onChange={(e) =>
                                  handleOptionalQuantityChange(opt.option_id, e.target.value)
                                }
                                inputProps={{ min: 1, style: { textAlign: 'center' } }}
                                sx={{
                                  width: 76,
                                  '& .MuiOutlinedInput-root': {
                                    bgcolor: 'warning.lighter',
                                    '& fieldset': { borderColor: 'warning.main', borderWidth: 1.5 },
                                    '&:hover fieldset': { borderColor: 'warning.main' },
                                    '&.Mui-focused fieldset': { borderColor: 'warning.main' },
                                  },
                                  '& .MuiInputLabel-root': {
                                    color: 'warning.dark',
                                    fontWeight: 600,
                                  },
                                }}
                              />
                              <Typography
                                variant="caption"
                                sx={{
                                  color: 'warning.dark',
                                  fontWeight: 600,
                                  mt: 0.25,
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                How many?
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      );
                    })}
                  </Stack>
                </Box>
              ))}
            </Stack>
          )}
        </DialogContent>

        <Divider />

        {!loadingOptionalPayments && optionalPaymentList.length > 0 && (
          <Box
            sx={{
              px: { xs: 2, sm: 3 },
              py: 1.5,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              bgcolor: 'grey.50',
            }}
          >
            <Typography variant="body2" fontWeight={600}>
              Selected Total:
            </Typography>
            <Typography variant="h6" fontWeight={700} color="primary.main">
              ₦{totalSelectedOptionalAmount.toLocaleString()}
            </Typography>
          </Box>
        )}

        <DialogActions sx={{ px: { xs: 2, sm: 3 }, pb: { xs: 2, sm: 2 }, gap: 1 }}>
          <Button variant="contained" size="small" onClick={handleCloseOptionalModal}>
            Cancel
          </Button>
          <Button
            size="small"
            onClick={handleAddOptionalPayments}
            disabled={selectedOptionalIds.size === 0}
            sx={{ fontWeight: 600 }}
          >
            Add
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Print Invoice Modal ── */}
      <PrintInvoiceModal
        open={printModalOpen}
        onClose={() => setPrintModalOpen(false)}
        student={{ user_id: studentInfo?.user_id || user_id, name: studentName }}
      />
    </PageContainer>
  );
};

export default PayInvoice;
