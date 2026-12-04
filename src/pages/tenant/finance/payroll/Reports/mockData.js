// Local mock data for the Payroll Reports module — aggregate summary
// figures for the charts (hardcoded to match the design, not derived from
// the Payroll Processing mock dataset), while the staff-level tables reuse
// the real payroll run from Payroll Processing.
import { PAYROLL_STAFF, CATEGORY_META } from '../PayrollProcessing/mockData';

export { PAYROLL_STAFF, CATEGORY_META };

export const REPORT_TOTALS = {
  totalStaff: 83,
  totalEarnings: 24180000,
  totalDeductions: 5901400,
  netPay: 18278600,
};

export const MONTHLY_TREND = [
  { month: 'Jan', gross: 17540000, deductions: 4280000, netPay: 13260000 },
  { month: 'Feb', gross: 17620000, deductions: 4300000, netPay: 13320000 },
  { month: 'Mar', gross: 17800000, deductions: 4350000, netPay: 13450000 },
  { month: 'Apr', gross: 18050000, deductions: 4410000, netPay: 13640000 },
  { month: 'May', gross: 18240000, deductions: 4460000, netPay: 13780000 },
  { month: 'Jun', gross: 18420000, deductions: 4510000, netPay: 13910000 },
  { month: 'Jul', gross: 18610000, deductions: 4560000, netPay: 14050000 },
  { month: 'Aug', gross: 20800000, deductions: 5080000, netPay: 15720000 },
  { month: 'Sep', gross: 22100000, deductions: 5400000, netPay: 16700000 },
  { month: 'Oct', gross: 23540000, deductions: 5750000, netPay: 17790000 },
  { month: 'Nov', gross: 24180000, deductions: 5901400, netPay: 18278600 },
];

export const CATEGORY_BREAKDOWN = [
  { name: 'Teaching', value: 67.2, amount: 12282000, color: '#2563EB' },
  { name: 'Non-Teaching', value: 24.1, amount: 4406600, color: '#9333EA' },
  { name: 'Administrative', value: 8.7, amount: 1590000, color: '#16A34A' },
];

export const PAYROLL_BY_GRADE = [
  { grade: 'GL 14', staffCount: 8, totalEarnings: 6480000, deductions: 1560000, netPay: 4920000 },
  { grade: 'GL 13', staffCount: 10, totalEarnings: 7400000, deductions: 1851200, netPay: 5548800 },
  { grade: 'GL 12', staffCount: 12, totalEarnings: 6400000, deductions: 1574400, netPay: 4825600 },
  { grade: 'GL 11', staffCount: 9, totalEarnings: 5220000, deductions: 1262600, netPay: 3957400 },
  { grade: 'GL 10 & Below', staffCount: 44, totalEarnings: 8680000, deductions: 2553200, netPay: 6126800 },
];

export const PAYROLL_OVERVIEW_INSIGHTS = [
  { text: 'Payroll cost increased by 4.2% (₦17.54M → ₦18.28M) compared to the previous period.' },
  { text: 'Deductions account for 24.4% of total earnings.' },
  { text: 'Grade GL 14 has the highest payroll cost (₦4.92M, 27.0%).' },
  { text: 'Staff strength is stable at 83 (no significant change).' },
];

export const PAYMENT_ADVICE_INSIGHTS = [
  { text: 'Payroll cost is ₦18,278,600 for Nov 2026, which is 4.2% higher than Oct 2026 (₦17,541,200).' },
  { text: '83 staff were paid successfully (100% success rate).' },
  { text: 'Deductions account for 24.4% of total earnings (₦5,901,400).' },
  { text: 'Grade GL 14 accounts for the highest share of payment (27.0%).' },
];

export const PAYSLIP_ACCESS_INSIGHTS = [
  { text: 'All 83 staff have published payslips for November 2026.' },
  { text: 'Average net pay per staff: ₦220,225.' },
  { text: 'Total payroll (net): ₦18,278,600.' },
];
