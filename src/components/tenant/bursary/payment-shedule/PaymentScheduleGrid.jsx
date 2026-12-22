import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  TextField,
  InputAdornment,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Switch,
  IconButton,
  Menu,
  MenuItem as MenuOption,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Chip,
  Tooltip,
  Skeleton,
  CircularProgress,
  Checkbox,
  FormControlLabel,
  Stack,
  Select,
  Pagination,
  FormControl,
} from '@mui/material';
import {
  MoreVert as MoreVertIcon,
  Delete as DeleteIcon,
  AddCircleOutline as AddCircleOutlineIcon,
  Save as SaveIcon,
  Tune as TuneIcon,
  SwapHoriz as MigrateIcon,
  SyncAlt as SyncAltIcon,
  MoreHoriz as OptionsIcon,
  Add as AddIcon,
} from '@mui/icons-material';
import ReusableModal from '@/components/shared/ReusableModal';
import {
  fetchPaymentSchedules,
  deletePaymentSchedule,
  deletePaymentSchedulesByPaymentName,
  togglePaymentScheduleStatus,
  getPaidStudentsForSchedule,
  batchUpsertPaymentSchedule,
} from '@/api/tenant/bursary/bursarySettingsApi';
import { fetchInstallments } from '@/api/tenant/bursary/installmentApi';
import { updatePaymentNamePayOption } from '@/api/tenant/bursary/paymentNameApi';

const SCHEME_MAP = [
  { bg: '#DBEAFE', color: '#2563EB' },
  { bg: '#DCFCE7', color: '#16A34A' },
  { bg: '#F3E8FF', color: '#9333EA' },
  { bg: '#FEF3C7', color: '#D97706' },
  { bg: '#FEE2E2', color: '#DC2626' },
];

/** Compulsory/Optional — a plain read-only pill. Changing it now lives in
 * the row's Action menu (with its own confirmation), not inline here. */
const RequirementBadge = ({ value }) => {
  const isOptional = String(value).toLowerCase() === 'optional';
  return (
    <Chip
      label={isOptional ? 'Optional' : 'Compulsory'}
      size="small"
      sx={{
        bgcolor: isOptional ? '#FFEDD5' : '#DCFCE7',
        color: isOptional ? '#C2410C' : '#15803D',
        fontWeight: 600,
        fontSize: 11,
        height: 22,
      }}
    />
  );
};

/**
 * One payment-item x category cell, for the currently selected class: an
 * enable/disable toggle, an inline ₦ amount field (a local, pending edit
 * until "Save Changes" — pulses an amber ring while unsaved), and an
 * installment select. Empty cells show "Not Set" in red; a category that's
 * been deactivated is tinted red and struck through so it reads as "off"
 * at a glance, not just a grey switch. Everything here is still a single
 * class's data — only which dimension loops (category, not class) changed.
 */
const ScheduleCell = ({
  cat,
  pending,
  installments,
  defaultInstallmentIds,
  onAmountChange,
  onInstallmentChange,
  onToggle,
  onDelete,
  disabled,
  isOptional,
  onManageOptions,
}) => {
  const hasSchedule = Boolean(cat.schedule_id);
  const isInactive = hasSchedule && cat.status === 'inactive';
  const locked = cat.invoices_count > 0;
  const amountValue = pending?.amount !== undefined ? pending.amount : cat.amount || '';
  // The system-default (100%, pay-in-full) installment reads as "Default
  // installment" here, same as if none were set at all — it's the same
  // thing, so there's no need to call it out as its own selected value.
  const currentInstallmentId = cat.bursary_installment_id || '';
  const normalizedInstallmentId = defaultInstallmentIds.has(currentInstallmentId)
    ? ''
    : currentInstallmentId;
  const installmentValue =
    pending?.installmentId !== undefined ? pending.installmentId : normalizedInstallmentId;
  const isDirty =
    (pending?.amount !== undefined && String(pending.amount) !== String(cat.amount || '')) ||
    (pending?.installmentId !== undefined &&
      String(pending.installmentId) !== String(normalizedInstallmentId));
  // Hide the picker entirely when there's genuinely nothing else to pick —
  // only the 100% default in play, everywhere. It still shows for a
  // category that's already pinned to a plan since deactivated, so that
  // honestly stays visible instead of silently disappearing.
  const hasActiveAlternative = installments.some((i) => i.status === 'active');
  const showInstallmentPicker = hasActiveAlternative || normalizedInstallmentId !== '';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, minWidth: 210, py: 0.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <Tooltip
          title={
            hasSchedule
              ? cat.status === 'active'
                ? 'Deactivate for this category'
                : 'Activate for this category'
              : 'Set a price to enable'
          }
        >
          <span>
            <Switch
              size="small"
              checked={hasSchedule && cat.status === 'active'}
              onChange={onToggle}
              disabled={disabled || !hasSchedule}
              color={isInactive ? 'error' : 'primary'}
            />
          </span>
        </Tooltip>
        <Tooltip title={locked ? `Cannot edit: attached to ${cat.invoices_count} invoice(s)` : ''}>
          <TextField
            size="small"
            type="number"
            placeholder="Not Set"
            value={amountValue}
            onChange={(e) => onAmountChange(e.target.value)}
            disabled={disabled || locked}
            InputProps={{
              startAdornment: <InputAdornment position="start">₦</InputAdornment>,
            }}
            sx={{
              width: 130,
              '@keyframes pulseDirty': {
                '0%, 100%': { boxShadow: '0 0 0 0 rgba(237,108,2,0.45)' },
                '50%': { boxShadow: '0 0 0 4px rgba(237,108,2,0)' },
              },
              animation: isDirty ? 'pulseDirty 1.3s ease-in-out infinite' : 'none',
              '& input::placeholder': {
                color: 'error.main',
                opacity: 1,
                fontWeight: 600,
                fontSize: '0.78rem',
              },
              '& .MuiOutlinedInput-root': {
                bgcolor: isInactive
                  ? 'rgba(220,38,38,0.06)'
                  : isDirty
                    ? 'warning.lighter'
                    : 'transparent',
                '& input': isInactive
                  ? { textDecoration: 'line-through', color: 'text.disabled' }
                  : undefined,
                // Visible by default, not just on :hover — the border
                // color/width here is the resting state, and the explicit
                // :hover rule below just repeats it so nothing changes
                // (and nothing "appears") on hover.
                '& fieldset': {
                  borderWidth: '1.5px',
                  borderStyle: hasSchedule ? 'solid' : 'dashed',
                  borderColor: isDirty
                    ? 'warning.main'
                    : isInactive
                      ? 'error.main'
                      : hasSchedule
                        ? 'grey.400'
                        : 'error.main',
                },
                '&:hover fieldset': {
                  borderWidth: '1.5px',
                  borderStyle: hasSchedule ? 'solid' : 'dashed',
                  borderColor: isDirty
                    ? 'warning.main'
                    : isInactive
                      ? 'error.main'
                      : hasSchedule
                        ? 'grey.400'
                        : 'error.main',
                },
              },
            }}
          />
        </Tooltip>
        {hasSchedule ? (
          <Tooltip
            title={
              locked
                ? `Cannot remove: attached to ${cat.invoices_count} invoice(s)`
                : 'Remove price for this category'
            }
          >
            <span>
              <IconButton
                size="small"
                onClick={onDelete}
                disabled={disabled || locked}
                sx={{ color: 'error.main' }}
              >
                <DeleteIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </span>
          </Tooltip>
        ) : (
          <Tooltip title="Not set for this category yet">
            <span>
              <IconButton size="small" disabled sx={{ color: 'text.disabled' }}>
                <AddCircleOutlineIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </span>
          </Tooltip>
        )}
      </Box>
      {/* Only shown once an alternative installment plan actually exists —
       * with nothing but the 100% default in play, every category is the
       * default anyway, so a selector with one meaningless option is just
       * noise. It appears automatically for every cell the moment a real
       * plan is created in Bursary Setup. */}
      {showInstallmentPicker && (
        <FormControl size="small" variant="standard" sx={{ pl: '38px' }}>
          <Select
            value={installmentValue}
            onChange={(e) => onInstallmentChange(e.target.value)}
            // Unlike the amount field above, the installment plan is
            // always editable regardless of invoices already generated —
            // it's purely a payment-UI concern, never a priced commitment,
            // so a bursar can always change which plan a student/parent is
            // offered at payment time.
            disabled={disabled}
            displayEmpty
            disableUnderline
            sx={{
              fontSize: 11,
              color: 'text.secondary',
              '& .MuiSelect-select': { py: '2px !important' },
            }}
          >
            <MenuOption value="" sx={{ fontSize: 12 }}>
              Default installment
            </MenuOption>
            {installments.map((inst) => {
              const isInactiveInstallment = inst.status !== 'active';
              const label = inst.code
                ? `${inst.code} — ${inst.inst1}% / ${inst.inst2}%`
                : `${inst.inst1}% / ${inst.inst2}%`;
              return (
                <MenuOption
                  key={inst.id}
                  value={inst.id}
                  // Disabled so it can't be picked for a NEW assignment, but
                  // still rendered so a category already using it (since
                  // deactivated in Bursary Setup) still shows correctly here
                  // instead of going blank.
                  disabled={isInactiveInstallment}
                  sx={{ fontSize: 12, fontStyle: isInactiveInstallment ? 'italic' : 'normal' }}
                >
                  {label}
                  {isInactiveInstallment ? ' (Inactive)' : ''}
                </MenuOption>
              );
            })}
          </Select>
        </FormControl>
      )}
      {/* Optional payments can be priced as named variants (e.g. "School
       * Bag" -> Large ₦2,500 / Medium ₦1,500) instead of one flat amount —
       * only relevant for Optional items, and only once a category is
       * actually scheduled. */}
      {isOptional && hasSchedule && (
        <Button
          size="small"
          variant="text"
          onClick={onManageOptions}
          disabled={disabled}
          startIcon={<OptionsIcon sx={{ fontSize: 14 }} />}
          sx={{ pl: '38px', justifyContent: 'flex-start', fontSize: 11, textTransform: 'none' }}
        >
          {cat.options?.length > 0
            ? `${cat.options.length} option${cat.options.length === 1 ? '' : 's'}`
            : 'No variants — flat fee'}
        </Button>
      )}
    </Box>
  );
};

/** Small reusable confirmation dialog — every mutating action on this page
 * goes through one of these so the admin always sees what's about to
 * happen before it happens. */
const ConfirmDialog = ({
  open,
  title,
  children,
  confirmLabel = 'Confirm',
  confirmColor = 'primary',
  loading,
  onConfirm,
  onClose,
}) => (
  <Dialog open={open} onClose={() => !loading && onClose()} maxWidth="xs" fullWidth>
    <DialogTitle sx={{ fontWeight: 600 }}>{title}</DialogTitle>
    <DialogContent>{children}</DialogContent>
    <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
      <Button variant="contained" size="small" color="inherit" onClick={onClose} disabled={loading}>
        Cancel
      </Button>
      <Button
        size="small"
        color={confirmColor}
        onClick={onConfirm}
        disabled={loading}
        sx={{ fontWeight: 600 }}
      >
        {loading ? 'Processing...' : confirmLabel}
      </Button>
    </DialogActions>
  </Dialog>
);

/**
 * Define an Optional payment item's priced variants for one category — e.g.
 * "School Bag" -> Large ₦2,500 / Medium ₦1,500 — instead of a single flat
 * amount. With zero variants, it's just a flat fee and the amount field
 * stays directly editable; the moment one variant is added, the total
 * becomes the sum of the variants and the flat field is disabled, so the
 * two can never disagree with each other.
 */
const ManageScheduleOptionsDialog = ({ open, schedule, categoryData, saving, onClose, onSave }) => {
  const [options, setOptions] = useState([]);
  const [flatAmount, setFlatAmount] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open && categoryData) {
      setOptions((categoryData.options || []).map((opt) => ({ ...opt })));
      setFlatAmount(
        (categoryData.options || []).length === 0 ? String(categoryData.amount || '') : '',
      );
      setErrors({});
    }
  }, [open, categoryData]);

  const handleAddRow = () => {
    setOptions((prev) => [...prev, { option_name: '', amount: '' }]);
  };

  const handleRemoveRow = (idx) => {
    setOptions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRowChange = (idx, field, value) => {
    setOptions((prev) => prev.map((opt, i) => (i === idx ? { ...opt, [field]: value } : opt)));
  };

  const total = options.reduce((sum, opt) => sum + (parseFloat(opt.amount) || 0), 0);

  const validate = () => {
    const newErrors = {};
    if (options.length === 0) {
      if (!flatAmount || parseFloat(flatAmount) <= 0) {
        newErrors.flatAmount = 'Enter a flat amount, or add at least one variant';
      }
    } else {
      options.forEach((opt, idx) => {
        if (!opt.option_name || !opt.option_name.trim()) {
          newErrors[`${idx}_name`] = 'Name required';
        }
        if (!opt.amount || parseFloat(opt.amount) <= 0) {
          newErrors[`${idx}_amount`] = 'Amount required';
        }
      });
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSave(options, flatAmount);
  };

  return (
    <Dialog open={open} onClose={() => !saving && onClose()} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 600 }}>
        Payment Options — {schedule?.payment_name?.name}
        {categoryData?.name ? ` (${categoryData.name})` : ''}
      </DialogTitle>
      <DialogContent>
        <Alert severity="info" sx={{ mb: 2 }}>
          Give this optional payment named, individually-priced variants (e.g. "Large" / "Medium")
          for students to choose from, or leave it as a single flat amount.
        </Alert>

        {options.length === 0 && (
          <TextField
            fullWidth
            size="small"
            type="number"
            label="Flat amount"
            value={flatAmount}
            onChange={(e) => setFlatAmount(e.target.value)}
            error={!!errors.flatAmount}
            helperText={errors.flatAmount}
            InputProps={{ startAdornment: <InputAdornment position="start">₦</InputAdornment> }}
            sx={{ mb: 2 }}
          />
        )}

        <Stack spacing={1.5}>
          {options.map((opt, idx) => (
            <Stack key={idx} direction="row" spacing={1} alignItems="flex-start">
              <TextField
                size="small"
                label="Variant name"
                placeholder="e.g. Large"
                value={opt.option_name}
                onChange={(e) => handleRowChange(idx, 'option_name', e.target.value)}
                error={!!errors[`${idx}_name`]}
                helperText={errors[`${idx}_name`]}
                fullWidth
              />
              <TextField
                size="small"
                type="number"
                label="Amount"
                value={opt.amount}
                onChange={(e) => handleRowChange(idx, 'amount', e.target.value)}
                error={!!errors[`${idx}_amount`]}
                helperText={errors[`${idx}_amount`]}
                InputProps={{ startAdornment: <InputAdornment position="start">₦</InputAdornment> }}
                sx={{ width: 160 }}
              />
              <IconButton size="small" onClick={() => handleRemoveRow(idx)} sx={{ mt: 0.5 }}>
                <DeleteIcon fontSize="small" color="error" />
              </IconButton>
            </Stack>
          ))}
        </Stack>

        <Button
          size="small"
          startIcon={<AddIcon fontSize="small" />}
          onClick={handleAddRow}
          sx={{ mt: 1.5, textTransform: 'none' }}
        >
          Add variant
        </Button>

        {options.length > 0 && (
          <Typography variant="body2" fontWeight={600} sx={{ mt: 2 }}>
            Total: ₦{new Intl.NumberFormat('en-NG').format(total)}
          </Typography>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
        <Button
          variant="contained"
          size="small"
          color="inherit"
          onClick={onClose}
          disabled={saving}
        >
          Cancel
        </Button>
        <Button size="small" variant="contained" onClick={handleSubmit} disabled={saving}>
          {saving ? 'Saving...' : 'Save'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const PaymentScheduleGrid = ({
  showSnackbar,
  sessionId,
  activeTermId,
  classId,
  className,
  payType = 'bursary',
  categoriesList = [],
  onOpenMigrate,
  refreshStats,
  scheduleRefreshKey = 0,
}) => {
  const [loadingSchedules, setLoadingSchedules] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [scheduleData, setScheduleData] = useState([]);
  const [installments, setInstallments] = useState([]);
  // ids of the system-default (100%, pay-in-full) installment(s) — a
  // category using one of these is displayed as "Default installment", not
  // as its own selected option, since they mean the same thing.
  const [defaultInstallmentIds, setDefaultInstallmentIds] = useState(new Set());
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // { [paymentNameId]: { [categoryId]: { amount?, installmentId? } } } — edits
  // not yet confirmed persisted by the auto-save debounce below.
  const [pendingEdits, setPendingEdits] = useState({});
  const [saving, setSaving] = useState(false);
  const autoSaveTimerRef = useRef(null);

  const [menuAnchor, setMenuAnchor] = useState(null);
  const [selectedRow, setSelectedRow] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, schedule: null });
  const [payOptionDialog, setPayOptionDialog] = useState({
    open: false,
    schedule: null,
    nextValue: null,
  });
  const [processingAction, setProcessingAction] = useState(false);

  const [categoryActionDialog, setCategoryActionDialog] = useState({
    open: false,
    action: null, // 'delete' or 'toggle'
    schedule: null,
    categoryData: null,
  });
  const [paidStudents, setPaidStudents] = useState({ loading: false, data: null });

  const [optionsDialog, setOptionsDialog] = useState({
    open: false,
    schedule: null,
    categoryData: null,
  });
  const [savingOptions, setSavingOptions] = useState(false);

  const [bulkModal, setBulkModal] = useState(false);
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
  const [bulkCategoryId, setBulkCategoryId] = useState('');
  const [bulkAmount, setBulkAmount] = useState('');
  const [bulkSelectedItems, setBulkSelectedItems] = useState([]);
  const [bulkSaving, setBulkSaving] = useState(false);

  useEffect(() => {
    // The real Bursary Setup CRUD endpoint — includes `status`, unlike
    // the settings one, so a category whose schedule already uses an
    // installment that's since been deactivated still displays
    // correctly (just not selectable for a new assignment).
    fetchInstallments(1, 100)
      .then((res) => {
        const list = Array.isArray(res?.data?.data) ? res.data.data : [];
        // The system default (is_sys, 100% in one go) is never offered
        // as its own menu option — it's exactly what "Default
        // installment" already means, so listing it again would just be
        // the same thing twice with two different labels.
        setInstallments(list.filter((i) => i.is_sys !== 'YES'));
        setDefaultInstallmentIds(new Set(list.filter((i) => i.is_sys === 'YES').map((i) => i.id)));
      })
      .catch(() => {});
  }, []);

  // Real category list — supplied by the parent, which already loads it
  // once for the whole page, rather than fetching it again here too.
  const allCategories = useMemo(
    () =>
      categoriesList.map((cat) => ({
        id: cat.id,
        name: cat.name,
        code: cat.code,
      })),
    [categoriesList],
  );

  // Guards against out-of-order responses: switching term/class quickly
  // can leave an older request in flight, and if it resolves after the
  // newer one it would otherwise overwrite the grid with the previous
  // term/class's schedules — including their real invoices_count, making
  // a brand-new term's cells look locked by invoices that don't belong to
  // it. Only the response matching the latest request is committed.
  const latestScheduleRequestIdRef = useRef(0);

  const loadPaymentSchedules = async (search = '') => {
    if (!sessionId || !activeTermId || !classId) return;
    const requestId = ++latestScheduleRequestIdRef.current;
    try {
      setLoadingSchedules(true);
      // No pay_option passed — combines Compulsory + Optional, sorted
      // compulsory-first by the backend.
      const data = await fetchPaymentSchedules(
        sessionId,
        activeTermId,
        classId,
        undefined,
        payType,
        search,
      );

      if (requestId !== latestScheduleRequestIdRef.current) {
        return;
      }

      if (data?.data && Array.isArray(data.data)) {
        const transformed = data.data.map((paymentName) => {
          const scheduledCategories =
            paymentName.payschedules?.map((schedule) => ({
              id: schedule.bursary_payment_category_id,
              name:
                schedule.paycategory?.name || `Category ${schedule.bursary_payment_category_id}`,
              amount: schedule.amount || 0,
              schedule_id: schedule.id,
              bursary_installment_id: schedule.bursary_installment_id,
              status: schedule.status,
              invoices_count: schedule.invoices_count || 0,
              options: (schedule.options || []).map((opt) => ({
                id: opt.id,
                option_name: opt.option_name,
                amount: opt.amount,
              })),
            })) || [];

          const scheduledIds = new Set(scheduledCategories.map((c) => c.id));
          const unscheduledCategories = allCategories
            .filter((cat) => !scheduledIds.has(cat.id))
            .map((cat) => ({
              id: cat.id,
              name: cat.name || `Category ${cat.id}`,
              amount: 0,
              schedule_id: null,
              bursary_installment_id: null,
              status: null,
              invoices_count: 0,
              options: [],
            }));

          // Keep column order stable and matching allCategories, regardless
          // of which categories already have a schedule.
          const byId = new Map(
            [...scheduledCategories, ...unscheduledCategories].map((c) => [c.id, c]),
          );
          const categories = allCategories.map((cat) => byId.get(cat.id)).filter(Boolean);

          return {
            payment_name: { id: paymentName.id, name: paymentName.name },
            pay_option: paymentName.pay_option,
            categories,
            missingCount: categories.filter((c) => !c.amount || c.amount === 0).length,
            hasInvoices: categories.some((c) => c.invoices_count > 0),
          };
        });

        setScheduleData(transformed);
      } else {
        setScheduleData([]);
      }
    } catch (err) {
      showSnackbar?.('Failed to load payment schedules', 'error');
      console.error('Error loading schedules:', err);
    } finally {
      if (requestId === latestScheduleRequestIdRef.current) {
        setLoadingSchedules(false);
      }
    }
  };

  useEffect(() => {
    loadPaymentSchedules(searchQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, activeTermId, classId, scheduleRefreshKey, allCategories, searchQuery]);

  // Debounced search-as-you-type.
  useEffect(() => {
    const handle = setTimeout(() => setSearchQuery(searchInput), 350);
    return () => clearTimeout(handle);
  }, [searchInput]);

  // ---- Local ("real time") mutation helpers — no table-wide reload ----

  const recomputeRowFlags = (row) => ({
    ...row,
    missingCount: row.categories.filter((c) => !c.amount || c.amount === 0).length,
    hasInvoices: row.categories.some((c) => c.invoices_count > 0),
  });

  const patchCategoryLocally = (paymentNameId, categoryId, patch) => {
    setScheduleData((prev) =>
      prev.map((row) => {
        if (row.payment_name.id !== paymentNameId) return row;
        const categories = row.categories.map((c) =>
          c.id === categoryId ? { ...c, ...patch } : c,
        );
        return recomputeRowFlags({ ...row, categories });
      }),
    );
  };

  const patchPayOptionLocally = (paymentNameId, nextValue) => {
    setScheduleData((prev) => {
      const next = prev.map((row) =>
        row.payment_name.id === paymentNameId ? { ...row, pay_option: nextValue } : row,
      );
      // Stable re-sort, compulsory first — mirrors the backend's own
      // ordering so the row visibly moves into its new group immediately.
      return [...next].sort((a, b) => {
        const aOpt = String(a.pay_option).toLowerCase() === 'optional' ? 1 : 0;
        const bOpt = String(b.pay_option).toLowerCase() === 'optional' ? 1 : 0;
        return aOpt - bOpt;
      });
    });
  };

  const handleAmountChange = (paymentNameId, categoryId, value) => {
    setPendingEdits((prev) => ({
      ...prev,
      [paymentNameId]: {
        ...(prev[paymentNameId] || {}),
        [categoryId]: { ...(prev[paymentNameId]?.[categoryId] || {}), amount: value },
      },
    }));
  };

  const handleInstallmentChange = (paymentNameId, categoryId, value) => {
    setPendingEdits((prev) => ({
      ...prev,
      [paymentNameId]: {
        ...(prev[paymentNameId] || {}),
        [categoryId]: { ...(prev[paymentNameId]?.[categoryId] || {}), installmentId: value },
      },
    }));
  };

  const dirtyPaymentNameIds = useMemo(
    () =>
      Object.entries(pendingEdits)
        .filter(([, categoryEdits]) =>
          Object.values(categoryEdits).some(
            (e) => e.amount !== undefined || e.installmentId !== undefined,
          ),
        )
        .map(([id]) => Number(id)),
    [pendingEdits],
  );

  // Saves exactly the snapshot of edits passed in, then clears only those
  // same cells from pendingEdits — never the whole map — so a keystroke
  // made while this save is in flight (the next auto-save debounce window)
  // is never silently discarded underneath the user.
  const performSaveChanges = async (paymentNameIds, editsSnapshot) => {
    if (!paymentNameIds.length) return;

    setSaving(true);
    let totalSkipped = 0;
    try {
      await Promise.all(
        paymentNameIds.map(async (paymentNameId) => {
          const row = scheduleData.find((r) => r.payment_name.id === paymentNameId);
          if (!row) return;
          const edits = editsSnapshot[paymentNameId] || {};

          const categories = row.categories
            .map((cat) => {
              const edit = edits[cat.id];
              const amount = edit?.amount !== undefined ? parseFloat(edit.amount) : cat.amount;
              if (!amount || amount <= 0) return null;
              const installmentId =
                edit?.installmentId !== undefined ? edit.installmentId : cat.bursary_installment_id;
              return {
                category_id: cat.id,
                amount,
                ...(cat.schedule_id && { schedule_id: cat.schedule_id }),
                ...(installmentId && { bursary_installment_id: installmentId }),
              };
            })
            .filter(Boolean);

          if (categories.length === 0) return;

          const res = await batchUpsertPaymentSchedule({
            bursary_payment_name_id: paymentNameId,
            session_id: sessionId,
            term_id: activeTermId,
            class_id: classId,
            categories,
          });

          if (res?.data?.skipped?.length) {
            totalSkipped += res.data.skipped.length;
          }

          // Merge the real saved result straight into local state — this is
          // what makes auto-save update the table instantly instead of
          // re-fetching everything from the server.
          (res?.data?.schedules || []).forEach((saved) => {
            patchCategoryLocally(paymentNameId, saved.category_id, {
              schedule_id: saved.schedule_id,
              amount: saved.amount,
              status: saved.status,
              bursary_installment_id: saved.bursary_installment_id,
              ...(saved.options !== undefined && { options: saved.options }),
            });
          });
        }),
      );

      showSnackbar?.(
        totalSkipped > 0
          ? `Changes saved — ${totalSkipped} categor${totalSkipped === 1 ? 'y' : 'ies'} skipped because they already have payment transactions`
          : 'Payment schedule changes saved',
        totalSkipped > 0 ? 'warning' : 'success',
      );

      setPendingEdits((prev) => {
        const next = { ...prev };
        paymentNameIds.forEach((paymentNameId) => {
          const current = next[paymentNameId];
          if (!current) return;
          const saved = editsSnapshot[paymentNameId] || {};
          const remaining = { ...current };
          Object.keys(saved).forEach((categoryId) => {
            if (JSON.stringify(remaining[categoryId]) === JSON.stringify(saved[categoryId])) {
              delete remaining[categoryId];
            }
          });
          if (Object.keys(remaining).length === 0) {
            delete next[paymentNameId];
          } else {
            next[paymentNameId] = remaining;
          }
        });
        return next;
      });
      refreshStats?.();
    } catch (err) {
      showSnackbar?.(err?.response?.data?.message || 'Failed to save changes', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Auto-save: once editing settles for a moment, persist whatever's
  // pending without requiring a separate "Save Changes" click. Debounced
  // (rather than saving on every keystroke) so a clerk typing a multi-digit
  // amount doesn't fire a request per digit.
  useEffect(() => {
    if (dirtyPaymentNameIds.length === 0) return undefined;

    clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(() => {
      performSaveChanges(dirtyPaymentNameIds, pendingEdits);
    }, 900);

    return () => clearTimeout(autoSaveTimerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingEdits]);

  const handleDiscardChanges = () => {
    clearTimeout(autoSaveTimerRef.current);
    setPendingEdits({});
  };

  const closeCategoryActionDialog = () => {
    setCategoryActionDialog({ open: false, action: null, schedule: null, categoryData: null });
    setPaidStudents({ loading: false, data: null });
  };

  const handleCategoryActionClick = (schedule, cat, action) => {
    setCategoryActionDialog({ open: true, action, schedule, categoryData: cat });

    const isDeactivating = action === 'toggle' && (cat.status || 'active') === 'active';
    if (isDeactivating && cat.schedule_id) {
      setPaidStudents({ loading: true, data: null });
      getPaidStudentsForSchedule(cat.schedule_id)
        .then((res) => setPaidStudents({ loading: false, data: res.success ? res.data : null }))
        .catch(() => setPaidStudents({ loading: false, data: null }));
    } else {
      setPaidStudents({ loading: false, data: null });
    }
  };

  const handleConfirmCategoryAction = async () => {
    if (!categoryActionDialog.categoryData) return;
    const paymentNameId = categoryActionDialog.schedule.payment_name.id;
    const categoryId = categoryActionDialog.categoryData.id;
    try {
      setProcessingAction(true);

      if (categoryActionDialog.action === 'delete') {
        const response = await deletePaymentSchedule(categoryActionDialog.categoryData.schedule_id);
        if (response.success) {
          showSnackbar?.(
            `${categoryActionDialog.categoryData.name} removed successfully`,
            'success',
          );
          patchCategoryLocally(paymentNameId, categoryId, {
            schedule_id: null,
            amount: 0,
            status: null,
            invoices_count: 0,
            bursary_installment_id: null,
            options: [],
          });
          refreshStats?.();
        } else {
          showSnackbar?.(response.message || 'Failed to delete category schedule', 'error');
        }
      } else if (categoryActionDialog.action === 'toggle') {
        const currentStatus = categoryActionDialog.categoryData.status || 'active';
        const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
        const response = await togglePaymentScheduleStatus(
          categoryActionDialog.categoryData.schedule_id,
          newStatus,
        );
        if (response.success) {
          showSnackbar?.(
            `${categoryActionDialog.categoryData.name} ${newStatus === 'active' ? 'activated' : 'deactivated'} successfully`,
            'success',
          );
          patchCategoryLocally(paymentNameId, categoryId, { status: newStatus });
          refreshStats?.();
        } else {
          showSnackbar?.(response.message || 'Failed to toggle category schedule', 'error');
        }
      }
      closeCategoryActionDialog();
    } catch (err) {
      showSnackbar?.(err.response?.data?.message || 'Failed to process action', 'error');
    } finally {
      setProcessingAction(false);
    }
  };

  const handleMenuOpen = (event, row) => {
    setMenuAnchor(event.currentTarget);
    setSelectedRow(row);
  };
  const handleMenuClose = () => {
    setMenuAnchor(null);
    setSelectedRow(null);
  };

  const handleDeleteSchedule = () => {
    handleMenuClose();
    setDeleteDialog({ open: true, schedule: selectedRow });
  };

  const handleConfirmDelete = async () => {
    const scheduleToDelete = deleteDialog.schedule;
    if (!scheduleToDelete) return;
    try {
      setProcessingAction(true);
      const response = await deletePaymentSchedulesByPaymentName(scheduleToDelete.payment_name?.id);
      if (response.success) {
        showSnackbar?.(
          `Payment item "${scheduleToDelete.payment_name?.name}" schedule deleted successfully`,
          'success',
        );
        setScheduleData((prev) =>
          prev.map((row) =>
            row.payment_name.id !== scheduleToDelete.payment_name.id
              ? row
              : recomputeRowFlags({
                  ...row,
                  categories: row.categories.map((c) => ({
                    ...c,
                    schedule_id: null,
                    amount: 0,
                    status: null,
                    invoices_count: 0,
                    bursary_installment_id: null,
                    options: [],
                  })),
                }),
          ),
        );
        refreshStats?.();
      } else {
        showSnackbar?.(response.message || 'Failed to delete payment item schedule', 'error');
      }
    } catch (err) {
      showSnackbar?.(
        err.response?.data?.message || 'Failed to delete payment item schedule',
        'error',
      );
    } finally {
      setProcessingAction(false);
      setDeleteDialog({ open: false, schedule: null });
    }
  };

  const handleOpenPayOptionDialog = () => {
    handleMenuClose();
    const current = selectedRow.pay_option;
    const nextValue = String(current).toLowerCase() === 'optional' ? 'compulsory' : 'optional';
    setPayOptionDialog({ open: true, schedule: selectedRow, nextValue });
  };

  const handleConfirmPayOption = async () => {
    const { schedule, nextValue } = payOptionDialog;
    if (!schedule) return;
    try {
      setProcessingAction(true);
      await updatePaymentNamePayOption(schedule.payment_name.id, nextValue);
      showSnackbar?.(
        `"${schedule.payment_name.name}" marked as ${nextValue === 'optional' ? 'Optional' : 'Compulsory'}`,
        'success',
      );
      patchPayOptionLocally(schedule.payment_name.id, nextValue);
      refreshStats?.();
    } catch (err) {
      showSnackbar?.(err?.response?.data?.message || 'Failed to change requirement', 'error');
    } finally {
      setProcessingAction(false);
      setPayOptionDialog({ open: false, schedule: null, nextValue: null });
    }
  };

  const handleOpenOptionsDialog = (schedule, categoryData) => {
    setOptionsDialog({ open: true, schedule, categoryData });
  };

  const closeOptionsDialog = () => {
    if (savingOptions) return;
    setOptionsDialog({ open: false, schedule: null, categoryData: null });
  };

  // Saves this one category's named sub-options (and the flat amount they
  // sum to) via the same batchUpsertPaymentSchedule endpoint the amount
  // field already auto-saves through — `options` is explicitly included
  // (even as []) so clearing every variant back to a flat fee is sent and
  // persisted, not silently skipped.
  const handleSaveOptions = async (options, flatAmount) => {
    const { schedule, categoryData } = optionsDialog;
    if (!schedule || !categoryData) return;

    const hasOptions = options.length > 0;
    const amount = hasOptions
      ? options.reduce((sum, opt) => sum + (parseFloat(opt.amount) || 0), 0)
      : parseFloat(flatAmount) || 0;

    try {
      setSavingOptions(true);
      const res = await batchUpsertPaymentSchedule({
        bursary_payment_name_id: schedule.payment_name.id,
        session_id: sessionId,
        term_id: activeTermId,
        class_id: classId,
        categories: [
          {
            category_id: categoryData.id,
            amount,
            ...(categoryData.schedule_id && { schedule_id: categoryData.schedule_id }),
            options: options.map((opt) => ({
              option_name: opt.option_name,
              amount: parseFloat(opt.amount),
            })),
          },
        ],
      });

      const saved = res?.data?.schedules?.[0];
      if (saved) {
        patchCategoryLocally(schedule.payment_name.id, categoryData.id, {
          schedule_id: saved.schedule_id,
          amount: saved.amount,
          status: saved.status,
          bursary_installment_id: saved.bursary_installment_id,
          options: saved.options || [],
        });
      }

      showSnackbar?.('Payment options saved', 'success');
      refreshStats?.();
      setOptionsDialog({ open: false, schedule: null, categoryData: null });
    } catch (err) {
      showSnackbar?.(err?.response?.data?.message || 'Failed to save payment options', 'error');
    } finally {
      setSavingOptions(false);
    }
  };

  const handleOpenBulkModal = () => {
    setBulkCategoryId('');
    setBulkAmount('');
    setBulkSelectedItems(scheduleData.map((r) => r.payment_name.id));
    setBulkModal(true);
  };

  const performBulkApply = async () => {
    setBulkSaving(true);
    try {
      let skipped = 0;
      await Promise.all(
        bulkSelectedItems.map(async (paymentNameId) => {
          const row = scheduleData.find((r) => r.payment_name.id === paymentNameId);
          const cat = row?.categories.find((c) => c.id === Number(bulkCategoryId));
          if (!cat) return;

          const res = await batchUpsertPaymentSchedule({
            bursary_payment_name_id: paymentNameId,
            session_id: sessionId,
            term_id: activeTermId,
            class_id: classId,
            categories: [
              {
                category_id: cat.id,
                amount: parseFloat(bulkAmount),
                ...(cat.schedule_id && { schedule_id: cat.schedule_id }),
              },
            ],
          });
          if (res?.data?.skipped?.length) skipped += res.data.skipped.length;

          (res?.data?.schedules || []).forEach((saved) => {
            patchCategoryLocally(paymentNameId, saved.category_id, {
              schedule_id: saved.schedule_id,
              amount: saved.amount,
              status: saved.status,
              bursary_installment_id: saved.bursary_installment_id,
              ...(saved.options !== undefined && { options: saved.options }),
            });
          });
        }),
      );

      showSnackbar?.(
        skipped > 0
          ? `Bulk update applied — ${skipped} item(s) skipped because they already have payment transactions`
          : 'Bulk update applied successfully',
        skipped > 0 ? 'warning' : 'success',
      );
      setBulkModal(false);
      refreshStats?.();
    } catch (err) {
      showSnackbar?.(err?.response?.data?.message || 'Failed to apply bulk update', 'error');
    } finally {
      setBulkSaving(false);
      setBulkConfirmOpen(false);
    }
  };

  const paginatedSchedules = scheduleData.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage,
  );
  const hasDirty = dirtyPaymentNameIds.length > 0;
  const pageCount = Math.max(1, Math.ceil(scheduleData.length / rowsPerPage));
  const showingFrom = scheduleData.length === 0 ? 0 : page * rowsPerPage + 1;
  const showingTo = Math.min((page + 1) * rowsPerPage, scheduleData.length);
  const bulkCategoryLabel = allCategories.find(
    (c) => String(c.id) === String(bulkCategoryId),
  )?.name;

  return (
    <Stack spacing={2}>
      <Paper
        sx={{
          p: 2,
          borderRadius: '14px',
          border: '1px solid',
          borderColor: '#E5E7EB',
          boxShadow: 'none',
        }}
      >
        <Box
          display="flex"
          flexDirection={{ xs: 'column', md: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'stretch', md: 'center' }}
          gap={2}
          mb={2}
        >
          <Box display="flex" alignItems="center" gap={1.25}>
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: '8px',
                bgcolor: '#F3E8FF',
                color: '#9333EA',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <TuneIcon sx={{ fontSize: 18 }} />
            </Box>
            <Box>
              <Typography variant="subtitle1" fontWeight={700}>
                Compulsory Payment Items
              </Typography>
              <Typography variant="caption" color="textSecondary">
                {className
                  ? `Set payment amounts for each category in ${className}. Mark items as Compulsory or Optional.`
                  : 'Set payment amounts for each class and category. Mark items as Compulsory or Optional.'}
              </Typography>
            </Box>
          </Box>

          <Box display="flex" gap={1} flexWrap="wrap" alignItems="center">
            <Button
              variant="outlined"
              size="small"
              startIcon={<TuneIcon fontSize="small" />}
              onClick={handleOpenBulkModal}
              sx={{ fontWeight: 600, textTransform: 'none' }}
            >
              Bulk Update
            </Button>
            {hasDirty && (
              <Button
                variant="text"
                size="small"
                onClick={handleDiscardChanges}
                disabled={saving}
                sx={{ fontWeight: 600, textTransform: 'none' }}
              >
                Discard
              </Button>
            )}
            {/* Changes save themselves a moment after typing stops — no
             * "Save Changes" click required. This just reflects that state. */}
            {saving ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <CircularProgress size={14} />
                <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                  Saving…
                </Typography>
              </Box>
            ) : hasDirty ? (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                <SaveIcon fontSize="small" sx={{ color: 'warning.main' }} />
                <Typography variant="caption" sx={{ fontWeight: 600, color: 'warning.main' }}>
                  Unsaved changes — saving shortly
                </Typography>
              </Box>
            ) : null}
            {onOpenMigrate && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<MigrateIcon fontSize="small" />}
                onClick={onOpenMigrate}
                sx={{ fontWeight: 600, textTransform: 'none', whiteSpace: 'nowrap' }}
              >
                Migrate from Previous Term
              </Button>
            )}
          </Box>
        </Box>

        <TableContainer
          sx={{ maxWidth: '100%', maxHeight: '65vh', overflowX: 'auto', overflowY: 'auto' }}
        >
          <Table stickyHeader size="small" sx={{ '& .MuiTableCell-root': { py: 0.75, px: 1 } }}>
            <TableHead>
              <TableRow>
                <TableCell
                  sx={{
                    fontWeight: 700,
                    width: 40,
                    minWidth: 40,
                    maxWidth: 40,
                    boxSizing: 'border-box',
                    position: 'sticky',
                    left: 0,
                    zIndex: 3,
                    bgcolor: 'background.paper',
                  }}
                >
                  #
                </TableCell>
                <TableCell
                  sx={{
                    fontWeight: 700,
                    minWidth: 150,
                    position: 'sticky',
                    left: 40,
                    zIndex: 3,
                    bgcolor: 'background.paper',
                    borderRight: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  Payment Item
                </TableCell>
                <TableCell sx={{ fontWeight: 700, width: 110, bgcolor: 'background.paper' }}>
                  Status
                </TableCell>
                {allCategories.map((cat, idx) => {
                  const scheme = SCHEME_MAP[idx % SCHEME_MAP.length];
                  return (
                    <TableCell
                      key={cat.id}
                      sx={{ fontWeight: 700, whiteSpace: 'nowrap', bgcolor: 'background.paper' }}
                    >
                      <Box display="flex" alignItems="center" gap={0.75}>
                        <Box
                          sx={{
                            width: 20,
                            height: 20,
                            borderRadius: '6px',
                            bgcolor: scheme.bg,
                            color: scheme.color,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            fontSize: 10,
                            fontWeight: 700,
                          }}
                        >
                          {(cat.code || cat.name || '?').charAt(0)}
                        </Box>
                        <Typography variant="caption" fontWeight={700} lineHeight={1.2}>
                          {cat.name}
                        </Typography>
                      </Box>
                    </TableCell>
                  );
                })}
                <TableCell
                  align="center"
                  sx={{ fontWeight: 700, width: 60, bgcolor: 'background.paper' }}
                >
                  Action
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loadingSchedules ? (
                // Per-cell skeletons shaped like the real row (#, payment
                // name + badge, then a toggle+amount pair per category, then
                // the action icon) rather than one flat bar spanning the
                // whole row — so the table's real layout is recognizable
                // even before the data arrives.
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell
                      sx={{
                        position: 'sticky',
                        left: 0,
                        zIndex: 2,
                        bgcolor: 'background.paper',
                        width: 40,
                        minWidth: 40,
                        maxWidth: 40,
                        boxSizing: 'border-box',
                      }}
                    >
                      <Skeleton variant="text" width={16} />
                    </TableCell>
                    <TableCell
                      sx={{
                        position: 'sticky',
                        left: 40,
                        zIndex: 2,
                        bgcolor: 'background.paper',
                        borderRight: '1px solid',
                        borderColor: 'divider',
                      }}
                    >
                      <Skeleton variant="text" width={120} height={22} />
                    </TableCell>
                    <TableCell>
                      <Skeleton
                        variant="rounded"
                        width={78}
                        height={22}
                        sx={{ borderRadius: '999px' }}
                      />
                    </TableCell>
                    {allCategories.map((cat) => (
                      <TableCell key={cat.id}>
                        <Stack direction="row" spacing={0.75} alignItems="center">
                          <Skeleton variant="circular" width={20} height={20} />
                          <Skeleton variant="rounded" width={72} height={32} />
                        </Stack>
                      </TableCell>
                    ))}
                    <TableCell align="center">
                      <Skeleton variant="circular" width={24} height={24} sx={{ mx: 'auto' }} />
                    </TableCell>
                  </TableRow>
                ))
              ) : paginatedSchedules.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4 + allCategories.length} align="center">
                    <Alert severity="info" sx={{ justifyContent: 'center' }}>
                      No payment items found
                    </Alert>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedSchedules.map((schedule, index) => (
                  <TableRow key={schedule.payment_name.id} hover>
                    <TableCell
                      sx={{
                        position: 'sticky',
                        left: 0,
                        zIndex: 2,
                        bgcolor: 'background.paper',
                        width: 40,
                        minWidth: 40,
                        maxWidth: 40,
                        boxSizing: 'border-box',
                      }}
                    >
                      {page * rowsPerPage + index + 1}
                    </TableCell>
                    <TableCell
                      sx={{
                        position: 'sticky',
                        left: 40,
                        zIndex: 2,
                        bgcolor: 'background.paper',
                        borderRight: '1px solid',
                        borderColor: 'divider',
                      }}
                    >
                      <Typography variant="body2" fontWeight={700} color="primary.main">
                        {schedule.payment_name.name}
                      </Typography>
                      {schedule.missingCount > 0 && (
                        <Typography variant="caption" color="error.main" display="block">
                          {schedule.missingCount} categor{schedule.missingCount === 1 ? 'y' : 'ies'}{' '}
                          missing a price
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <RequirementBadge value={schedule.pay_option} />
                    </TableCell>
                    {schedule.categories.map((cat) => (
                      <TableCell key={cat.id}>
                        <ScheduleCell
                          cat={cat}
                          pending={pendingEdits[schedule.payment_name.id]?.[cat.id]}
                          installments={installments}
                          defaultInstallmentIds={defaultInstallmentIds}
                          onAmountChange={(val) =>
                            handleAmountChange(schedule.payment_name.id, cat.id, val)
                          }
                          onInstallmentChange={(val) =>
                            handleInstallmentChange(schedule.payment_name.id, cat.id, val)
                          }
                          onToggle={(e) => {
                            e.stopPropagation();
                            handleCategoryActionClick(schedule, cat, 'toggle');
                          }}
                          onDelete={(e) => {
                            e.stopPropagation();
                            handleCategoryActionClick(schedule, cat, 'delete');
                          }}
                          isOptional={String(schedule.pay_option).toLowerCase() === 'optional'}
                          onManageOptions={(e) => {
                            e.stopPropagation();
                            handleOpenOptionsDialog(schedule, cat);
                          }}
                        />
                      </TableCell>
                    ))}
                    <TableCell align="center">
                      <IconButton size="small" onClick={(e) => handleMenuOpen(e, schedule)}>
                        <MoreVertIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Footer — "Showing X - Y of Z" + rows-per-page + numbered
         * pagination, matching the project's established convention
         * (see ReportSheetTab.jsx) rather than MUI's combined
         * TablePagination control. */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1,
            pt: 1.5,
          }}
        >
          <Typography variant="caption" color="text.secondary">
            Showing {showingFrom} - {showingTo} of {scheduleData.length} payment items
          </Typography>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <FormControl size="small" sx={{ minWidth: 90 }}>
              <Select
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(Number(e.target.value));
                  setPage(0);
                }}
              >
                {[5, 10, 25, 50].map((n) => (
                  <MenuOption key={n} value={n}>
                    {n} / page
                  </MenuOption>
                ))}
              </Select>
            </FormControl>
            <Pagination
              size="small"
              count={pageCount}
              page={page + 1}
              onChange={(_, p) => setPage(p - 1)}
            />
          </Stack>
        </Box>
      </Paper>

      {/* Per-row action menu */}
      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={handleMenuClose}>
        <Tooltip
          title={
            selectedRow?.hasInvoices
              ? 'Cannot change: one or more categories have attached invoices'
              : ''
          }
          placement="left"
        >
          <span>
            <MenuOption onClick={handleOpenPayOptionDialog} disabled={selectedRow?.hasInvoices}>
              <SyncAltIcon sx={{ fontSize: 18, mr: 1 }} />
              Mark as{' '}
              {String(selectedRow?.pay_option).toLowerCase() === 'optional'
                ? 'Compulsory'
                : 'Optional'}
            </MenuOption>
          </span>
        </Tooltip>
        <Tooltip
          title={
            selectedRow?.hasInvoices
              ? 'Cannot delete: one or more categories have attached invoices'
              : ''
          }
          placement="left"
        >
          <span>
            <MenuOption
              onClick={handleDeleteSchedule}
              sx={{ color: selectedRow?.hasInvoices ? 'text.disabled' : 'error.main' }}
              disabled={selectedRow?.hasInvoices}
            >
              <DeleteIcon sx={{ fontSize: 18, mr: 1 }} />
              Delete Schedule (all categories)
            </MenuOption>
          </span>
        </Tooltip>
      </Menu>

      {/* Optional payment variant pricing */}
      <ManageScheduleOptionsDialog
        open={optionsDialog.open}
        schedule={optionsDialog.schedule}
        categoryData={optionsDialog.categoryData}
        saving={savingOptions}
        onClose={closeOptionsDialog}
        onSave={handleSaveOptions}
      />

      {/* Whole-item delete confirmation */}
      <ConfirmDialog
        open={deleteDialog.open}
        title="Delete Payment Item Schedule"
        confirmLabel={processingAction ? 'Deleting...' : 'Delete Item'}
        confirmColor="error"
        loading={processingAction}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteDialog({ open: false, schedule: null })}
      >
        <Alert severity="warning" sx={{ mb: 2 }}>
          This action cannot be undone!
        </Alert>
        <Typography variant="body2">
          Are you sure you want to delete the schedule for{' '}
          <strong>{deleteDialog.schedule?.payment_name?.name}</strong> across all categories? Every
          category price for this item will be removed.
        </Typography>
      </ConfirmDialog>

      {/* Compulsory/Optional change confirmation */}
      <ConfirmDialog
        open={payOptionDialog.open}
        title="Change Payment Requirement"
        confirmLabel="Confirm Change"
        loading={processingAction}
        onConfirm={handleConfirmPayOption}
        onClose={() => setPayOptionDialog({ open: false, schedule: null, nextValue: null })}
      >
        <Typography variant="body2">
          Mark <strong>{payOptionDialog.schedule?.payment_name?.name}</strong> as{' '}
          <strong>{payOptionDialog.nextValue === 'optional' ? 'Optional' : 'Compulsory'}</strong>?
          This changes how it's treated when generating invoices for every class.
        </Typography>
      </ConfirmDialog>

      {/* Per-category toggle/delete confirmation */}
      <Dialog
        open={categoryActionDialog.open}
        onClose={() => !processingAction && closeCategoryActionDialog()}
        maxWidth={paidStudents.data?.students?.length ? 'sm' : 'xs'}
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 600 }}>
          {categoryActionDialog.action === 'delete'
            ? 'Remove Category Price'
            : 'Toggle Category Status'}
        </DialogTitle>
        <DialogContent>
          {categoryActionDialog.action === 'delete' && (
            <>
              <Alert severity="warning" sx={{ mb: 2 }}>
                This action cannot be undone!
              </Alert>
              <Typography variant="body2">
                Are you sure you want to remove the price for{' '}
                <strong>{categoryActionDialog.categoryData?.name}</strong> from{' '}
                <strong>{categoryActionDialog.schedule?.payment_name?.name}</strong>?
              </Typography>
            </>
          )}
          {categoryActionDialog.action === 'toggle' && (
            <>
              <Typography variant="body2">
                Are you sure you want to{' '}
                {(categoryActionDialog.categoryData?.status || 'active') === 'active'
                  ? 'deactivate'
                  : 'activate'}{' '}
                <strong>{categoryActionDialog.categoryData?.name}</strong> in{' '}
                <strong>{categoryActionDialog.schedule?.payment_name?.name}</strong>?
              </Typography>

              {paidStudents.loading && (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
                  <CircularProgress size={24} />
                </Box>
              )}

              {!paidStudents.loading && paidStudents.data?.students?.length > 0 && (
                <>
                  <Alert severity="warning" sx={{ mt: 2, mb: 1 }}>
                    {paidStudents.data.students.length} student(s) have already paid a total of{' '}
                    <strong>₦{Number(paidStudents.data.total_paid).toLocaleString()}</strong>{' '}
                    against this item. Deactivating it will <strong>not</strong> touch their
                    payments or refund anything.
                  </Alert>
                  <TableContainer
                    sx={{
                      maxHeight: 220,
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 1,
                    }}
                  >
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 600 }}>Student</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>Paid</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>Method</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {paidStudents.data.students.map((s) => (
                          <TableRow key={s.user_pk}>
                            <TableCell>
                              {s.full_name}
                              <Typography variant="caption" color="text.secondary" display="block">
                                {s.admission_no}
                              </Typography>
                            </TableCell>
                            <TableCell>₦{Number(s.total_paid).toLocaleString()}</TableCell>
                            <TableCell>{s.payment_types}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button
            variant="contained"
            size="small"
            color="inherit"
            onClick={closeCategoryActionDialog}
            disabled={processingAction}
          >
            Cancel
          </Button>
          <Button
            size="small"
            color={categoryActionDialog.action === 'delete' ? 'error' : 'primary'}
            onClick={handleConfirmCategoryAction}
            disabled={processingAction}
            sx={{ fontWeight: 600 }}
          >
            {processingAction
              ? 'Processing...'
              : categoryActionDialog.action === 'delete'
                ? 'Delete'
                : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Bulk Update modal — applies one amount to one category across
       * several payment items at once (for the currently selected class),
       * the "across the grain" complement to per-cell inline editing. A
       * confirmation step runs before it actually applies. */}
      <ReusableModal
        open={bulkModal}
        onClose={() => setBulkModal(false)}
        title="Bulk Update"
        size="small"
        showCloseButton
        showDivider
      >
        <Stack spacing={2}>
          <TextField
            select
            label="Category"
            size="small"
            fullWidth
            value={bulkCategoryId}
            onChange={(e) => setBulkCategoryId(e.target.value)}
            SelectProps={{ native: true }}
          >
            <option value="" />
            {allCategories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </TextField>
          <TextField
            label="Amount"
            size="small"
            type="number"
            fullWidth
            value={bulkAmount}
            onChange={(e) => setBulkAmount(e.target.value)}
            InputProps={{ startAdornment: <InputAdornment position="start">₦</InputAdornment> }}
          />
          <Box>
            <Typography
              variant="caption"
              fontWeight={600}
              color="text.secondary"
              display="block"
              mb={0.5}
            >
              Apply to
            </Typography>
            <Stack sx={{ maxHeight: 220, overflowY: 'auto' }}>
              {scheduleData.map((row) => (
                <FormControlLabel
                  key={row.payment_name.id}
                  control={
                    <Checkbox
                      size="small"
                      checked={bulkSelectedItems.includes(row.payment_name.id)}
                      onChange={(e) => {
                        setBulkSelectedItems((prev) =>
                          e.target.checked
                            ? [...prev, row.payment_name.id]
                            : prev.filter((id) => id !== row.payment_name.id),
                        );
                      }}
                    />
                  }
                  label={<Typography variant="body2">{row.payment_name.name}</Typography>}
                />
              ))}
            </Stack>
          </Box>
          <Button
            variant="contained"
            onClick={() => setBulkConfirmOpen(true)}
            disabled={
              bulkSaving || !bulkCategoryId || !bulkAmount || bulkSelectedItems.length === 0
            }
          >
            {bulkSaving ? <CircularProgress size={18} sx={{ color: 'inherit' }} /> : 'Apply'}
          </Button>
        </Stack>
      </ReusableModal>

      <ConfirmDialog
        open={bulkConfirmOpen}
        title="Apply Bulk Update"
        confirmLabel="Apply"
        loading={bulkSaving}
        onConfirm={performBulkApply}
        onClose={() => setBulkConfirmOpen(false)}
      >
        <Typography variant="body2">
          This will set <strong>₦{Number(bulkAmount || 0).toLocaleString()}</strong> for{' '}
          <strong>{bulkCategoryLabel}</strong> across <strong>{bulkSelectedItems.length}</strong>{' '}
          payment item{bulkSelectedItems.length === 1 ? '' : 's'}. Continue?
        </Typography>
      </ConfirmDialog>
    </Stack>
  );
};

export default PaymentScheduleGrid;
