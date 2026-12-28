export function formatNaira(amount) {
  return `₦${Number(amount).toLocaleString('en-NG')}`;
}

export { formatCompact } from '@/utils/formatCompactCurrency';

// ─────────────────────────────────────────────────────────────────────────
// DUMMY DATA — for design review only. Every value here is illustrative,
// matching the approved mockup's numbers so the layout can be reviewed
// before any backend endpoint is wired up. Replace with real API data once
// the design itself is signed off (see BursaryReports/index.jsx header
// comment).
// ─────────────────────────────────────────────────────────────────────────

export const DUMMY_TERMS = [
  { id: 67, label: '2026/2027 — First Term' },
  { id: 68, label: '2026/2027 — Second Term' },
  { id: 66, label: '2025/2026 — Third Term' },
  { id: 65, label: '2025/2026 — Second Term' },
];

// Separate session/term pickers used by the Fees Collections and Class
// Collection Performance cards' own per-card filters (distinct from the
// page-level Previous/Current Term comparison pickers above).
export const DUMMY_SESSIONS = [
  { id: 1, label: '2026/2027' },
  { id: 2, label: '2025/2026' },
];

export const DUMMY_TERM_OPTIONS = [
  { id: 1, label: 'First Term' },
  { id: 2, label: 'Second Term' },
  { id: 3, label: 'Third Term' },
];

export const DUMMY_STATS = {
  projected_revenue: 68250000,
  amount_collected: 62750000,
  collection_efficiency: 91.9,
  collection_efficiency_change_pp: 4.8,
  students_paid: 1255,
  students_total: 1365,
};

export const DUMMY_REVENUE_TRAJECTORY = [
  { week: 'W1', current_term: 4200000, previous_term: 3100000 },
  { week: 'W2', current_term: 9800000, previous_term: 7400000 },
  { week: 'W3', current_term: 15600000, previous_term: 11800000 },
  { week: 'W4', current_term: 21100000, previous_term: 16500000 },
  { week: 'W5', current_term: 26400000, previous_term: 20900000 },
  { week: 'W6', current_term: 32200000, previous_term: 25700000 },
  { week: 'W7', current_term: 38500000, previous_term: 30600000 },
  { week: 'W8', current_term: 44900000, previous_term: 35400000 },
  { week: 'W9', current_term: 51300000, previous_term: 39800000 },
  { week: 'W10', current_term: 57800000, previous_term: 43900000 },
  { week: 'W11', current_term: 62100000, previous_term: 47600000 },
  { week: 'W12', current_term: 62750000, previous_term: 52100000 },
];

export const DUMMY_FEES_COLLECTIONS = [
  { category: 'Tuition Fee', projected: 40950000, collected: 38020000 },
  { category: 'Transport Fee', projected: 8190000, collected: 7420000 },
  { category: 'Meal Fee', projected: 6825000, collected: 6078000 },
  { category: 'Activities', projected: 4095000, collected: 3865000 },
  { category: 'Others', projected: 8190000, collected: 7367000 },
];

export const DUMMY_INSIGHTS = [
  { tone: 'positive', text: 'Collection is at 91.9%, up by 4.8 pp from the previous term (87.1%).' },
  { tone: 'positive', text: 'Tuition Fee has the highest collection (92.8%).' },
  { tone: 'warning', text: 'Meal Fee has the lowest collection (89.1%).' },
  { tone: 'positive', text: 'JS 3 (95.2%) and JS 2 (94.6%) have the best class collection rates.' },
];

export const DUMMY_INSIGHT_RECOMMENDATION =
  'Follow up on outstanding Meal and Transport fees, especially in JS 1 (86.5%).';

export const DUMMY_SEARCH_RESULT = {
  name: 'Opeyemi KASALI',
  admission_no: 'TAS/JS1/0264',
  class_name: 'JS1 Blue',
  status: 'Up to Date',
  total_fees: 62750,
  total_paid: 62750,
  outstanding: 0,
};

export const DUMMY_CLASS_COLLECTION = [
  { class_name: 'JS 3', students: 145, projected: 7250000, collected: 6902000 },
  { class_name: 'JS 2', students: 148, projected: 7480000, collected: 7076000 },
  { class_name: 'JS 1', students: 155, projected: 7750000, collected: 6703000 },
  { class_name: 'SS 3', students: 230, projected: 11500000, collected: 10768000 },
  { class_name: 'SS 2', students: 238, projected: 11900000, collected: 10980000 },
  { class_name: 'SS 1', students: 249, projected: 12450000, collected: 11516000 },
];

export const DUMMY_TERM_REVENUE_SUMMARY = [
  { term: '2026/2027 — Second Term', projected: 68250000, collected: 62750000, current: true },
  { term: '2026/2027 — First Term', projected: 59800000, collected: 52100000, current: false },
  { term: '2025/2026 — Third Term', projected: 58500000, collected: 51780000, current: false },
  { term: '2025/2026 — Second Term', projected: 56400000, collected: 49610000, current: false },
];
