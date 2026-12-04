// Local mock data for the Payroll Processing wizard — no backend endpoint
// exists yet, so this derives a "payroll run" straight from Salary
// Structure's mock grades/staff (same underlying numbers, no duplication).

import { INITIAL_GRADES, INITIAL_STAFF, CATEGORY_META } from '../SalaryStructure/mockData';

const gradeById = Object.fromEntries(INITIAL_GRADES.map((g) => [g.id, g]));

const BANKS = ['Wema Bank', 'GTBank', 'Access Bank', 'First Bank', 'Zenith Bank', 'UBA'];

// Only staff with a grade actually run through payroll — matches the
// "4 staff are not included (no grade or inactive)" insight copy.
export const PAYROLL_STAFF = INITIAL_STAFF.filter((s) => s.gradeId).map((s, i) => ({
  ...s,
  ...gradeById[s.gradeId],
  id: s.id,
  staffId: s.staffId,
  name: s.name,
  fullName: s.fullName,
  avatarColorIndex: s.avatarColorIndex,
  category: s.category,
  gradeId: s.gradeId,
  gradeLevel: s.gradeLevel,
  bank: BANKS[i % BANKS.length],
  accountNumber: `0${(1000000000 + (s.id * 137) % 999999999).toString().slice(0, 9)}`,
  hasOverride: i % 24 === 2,
  paymentStatus: 'Paid',
  payslipPublished: false,
}));

export const UNASSIGNED_STAFF_COUNT = INITIAL_STAFF.length - PAYROLL_STAFF.length;

export const computePayrollTotals = (rows) =>
  rows.reduce(
    (acc, r) => ({
      totalEarnings: acc.totalEarnings + r.totalEarnings,
      totalDeductions: acc.totalDeductions + r.totalDeductions,
      netPay: acc.netPay + r.netPay,
      basicSalary: acc.basicSalary + r.basicSalary,
      housingAllowance: acc.housingAllowance + r.housingAllowance,
      transportAllowance: acc.transportAllowance + r.transportAllowance,
      responsibilityAllowance: acc.responsibilityAllowance + r.responsibilityAllowance,
      otherEarnings: acc.otherEarnings + r.otherEarnings,
      paye: acc.paye + r.paye,
      pension: acc.pension + r.pension,
      nhis: acc.nhis + r.nhis,
      unionDues: acc.unionDues + r.unionDues,
      otherDeductions: acc.otherDeductions + r.otherDeductions,
    }),
    {
      totalEarnings: 0,
      totalDeductions: 0,
      netPay: 0,
      basicSalary: 0,
      housingAllowance: 0,
      transportAllowance: 0,
      responsibilityAllowance: 0,
      otherEarnings: 0,
      paye: 0,
      pension: 0,
      nhis: 0,
      unionDues: 0,
      otherDeductions: 0,
    },
  );

export const PREVIOUS_MONTH_NET_PAY = 2603200;

export { CATEGORY_META };
