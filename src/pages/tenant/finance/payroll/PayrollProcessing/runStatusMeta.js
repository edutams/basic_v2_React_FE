// Shared status-chip look across every Payroll Processing step — one place
// so "generated" and "reviewed" etc. always render the same label/color
// regardless of which step is currently showing the run.
export const RUN_STATUS_META = {
  draft: { label: 'Draft', bg: '#FEF3C7', color: '#92400E' },
  generated: { label: 'Generated', bg: '#FEF3C7', color: '#92400E' },
  reviewed: { label: 'Approved', bg: '#DCFCE7', color: '#15803D' },
  payment_processed: { label: 'Payment Processed', bg: '#DCFCE7', color: '#15803D' },
  published: { label: 'Published', bg: '#DCFCE7', color: '#15803D' },
};

export const formatPeriodLabel = (periodMonth) => {
  if (!periodMonth) {
    return '—';
  }
  const [year, month] = periodMonth.split('-');
  return new Date(Number(year), Number(month) - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};

export const formatDateLabel = (isoDate) => {
  if (!isoDate) {
    return '—';
  }
  return new Date(isoDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};
