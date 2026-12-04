// Local mock data for the Salary Structure UI — no backend endpoint exists
// yet for Payroll, so both tabs manage their own data as plain React state
// seeded from here. Swapping in real API calls later only means replacing
// the `useState(INITIAL_...)` calls in each tab with a fetch effect; the
// shape below is what that endpoint should eventually return.

export const CATEGORY_META = {
  Teaching: { bg: '#DBEAFE', color: '#1D4ED8' },
  'Non-Teaching': { bg: '#F3E8FF', color: '#7C3AED' },
};

const computeTotals = (row) => {
  const totalEarnings =
    row.basicSalary + row.housingAllowance + row.transportAllowance + row.responsibilityAllowance + row.otherEarnings;
  const totalDeductions = row.paye + row.pension + row.nhis + row.unionDues + row.otherDeductions;
  return { ...row, totalEarnings, totalDeductions, netPay: totalEarnings - totalDeductions };
};

export const INITIAL_GRADES = [
  {
    id: 'GL14',
    gradeLevel: 'GL 14',
    category: 'Teaching',
    basicSalary: 650000,
    housingAllowance: 80000,
    transportAllowance: 50000,
    responsibilityAllowance: 30000,
    otherEarnings: 0,
    paye: 65000,
    pension: 52000,
    nhis: 38400,
    unionDues: 25000,
    otherDeductions: 0,
  },
  {
    id: 'GL13',
    gradeLevel: 'GL 13',
    category: 'Teaching',
    basicSalary: 580000,
    housingAllowance: 80000,
    transportAllowance: 50000,
    responsibilityAllowance: 30000,
    otherEarnings: 0,
    paye: 58000,
    pension: 46400,
    nhis: 38400,
    unionDues: 25000,
    otherDeductions: 0,
  },
  {
    id: 'GL12',
    gradeLevel: 'GL 12',
    category: 'Teaching',
    basicSalary: 520000,
    housingAllowance: 60000,
    transportAllowance: 40000,
    responsibilityAllowance: 20000,
    otherEarnings: 0,
    paye: 52000,
    pension: 41600,
    nhis: 38400,
    unionDues: 25000,
    otherDeductions: 0,
  },
  {
    id: 'GL11',
    gradeLevel: 'GL 11',
    category: 'Teaching',
    basicSalary: 460000,
    housingAllowance: 60000,
    transportAllowance: 40000,
    responsibilityAllowance: 20000,
    otherEarnings: 0,
    paye: 46000,
    pension: 36800,
    nhis: 38400,
    unionDues: 25000,
    otherDeductions: 0,
  },
  {
    id: 'GL10',
    gradeLevel: 'GL 10',
    category: 'Non-Teaching',
    basicSalary: 340000,
    housingAllowance: 40000,
    transportAllowance: 30000,
    responsibilityAllowance: 0,
    otherEarnings: 0,
    paye: 34000,
    pension: 27200,
    nhis: 38400,
    unionDues: 10000,
    otherDeductions: 0,
  },
  {
    id: 'GL09',
    gradeLevel: 'GL 09',
    category: 'Non-Teaching',
    basicSalary: 300000,
    housingAllowance: 40000,
    transportAllowance: 20000,
    responsibilityAllowance: 0,
    otherEarnings: 0,
    paye: 30000,
    pension: 24000,
    nhis: 38400,
    unionDues: 10000,
    otherDeductions: 0,
  },
].map(computeTotals);

export { computeTotals };

const FIRST_NAMES_M = ['Adebayo', 'Ibrahim', 'Segun', 'Akinwale', 'Chukwudi', 'Emeka', 'Tunde', 'Yusuf', 'Olumide', 'Kelechi'];
const FIRST_NAMES_F = ['Funke', 'Bimpe', 'Halimat', 'Grace', 'Ngozi', 'Amina', 'Blessing', 'Folake', 'Chiamaka', 'Zainab'];
const LAST_NAMES = ['Kareem', 'Adeyemi', 'Salawu', 'Ogunleye', 'Ajayi', 'Yusuf', 'Okoro', 'Nnaji', 'Eze', 'Bello', 'Afolabi', 'Danjuma'];
const MIDDLE_INITIALS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const GRADE_WEIGHTS = [
  { grade: 'GL14', category: 'Teaching' },
  { grade: 'GL13', category: 'Teaching' },
  { grade: 'GL12', category: 'Teaching' },
  { grade: 'GL11', category: 'Teaching' },
  { grade: 'GL10', category: 'Non-Teaching' },
  { grade: 'GL09', category: 'Non-Teaching' },
];

const gradeById = Object.fromEntries(INITIAL_GRADES.map((g) => [g.id, g]));

const buildStaffRow = (index) => {
  // First 8 rows match the real design exactly; the rest are generated to
  // fill out "87 staff" / 11 pages of pagination realistically.
  const isFemale = index % 3 === 1;
  const first = isFemale ? FIRST_NAMES_F[index % FIRST_NAMES_F.length] : FIRST_NAMES_M[index % FIRST_NAMES_M.length];
  const last = LAST_NAMES[(index * 3 + 1) % LAST_NAMES.length];
  const title = isFemale ? (index % 2 === 0 ? 'Mrs.' : 'Miss') : index % 5 === 0 ? 'Dr.' : 'Mr.';
  const { grade, category } = GRADE_WEIGHTS[index % GRADE_WEIGHTS.length];
  const g = gradeById[grade];
  return {
    id: index + 1,
    staffId: `STA/${String(index + 1).padStart(4, '0')}`,
    name: `${title} ${first.charAt(0)}. ${last}`,
    fullName: `${title} ${first} ${MIDDLE_INITIALS[index % MIDDLE_INITIALS.length]}. ${last}`,
    avatarColorIndex: index % 5,
    category,
    gradeId: grade,
    gradeLevel: g.gradeLevel,
    grossEarnings: g.totalEarnings,
    deductions: g.totalDeductions,
    netPay: g.netPay,
  };
};

export const TOTAL_STAFF_COUNT = 87;
export const UNASSIGNED_STAFF_COUNT = 4;

export const INITIAL_STAFF = [
  { staffId: 'STA/0001', name: 'Dr. Adebayo O. Kareem', category: 'Teaching', gradeId: 'GL14', grossEarnings: 810000, deductions: 155400, netPay: 654600 },
  { staffId: 'STA/0002', name: 'Mrs. Funke I. Adeyemi', category: 'Teaching', gradeId: 'GL13', grossEarnings: 740000, deductions: 142800, netPay: 597200 },
  { staffId: 'STA/0003', name: 'Mr. Ibrahim T. Salawu', category: 'Teaching', gradeId: 'GL12', grossEarnings: 640000, deductions: 127000, netPay: 513000 },
  { staffId: 'STA/0004', name: 'Mrs. Bimpe A. Ogunleye', category: 'Non-Teaching', gradeId: 'GL10', grossEarnings: 410000, deductions: 109600, netPay: 300400 },
  { staffId: 'STA/0005', name: 'Mr. Segun M. Ajayi', category: 'Non-Teaching', gradeId: 'GL10', grossEarnings: 410000, deductions: 109600, netPay: 300400 },
  { staffId: 'STA/0006', name: 'Mrs. Halimat O. Yusuf', category: 'Teaching', gradeId: 'GL12', grossEarnings: 640000, deductions: 127000, netPay: 513000 },
  { staffId: 'STA/0007', name: 'Mr. Akinwale D. Okoro', category: 'Teaching', gradeId: 'GL11', grossEarnings: 580000, deductions: 124200, netPay: 455800 },
  { staffId: 'STA/0008', name: 'Mrs. Grace E. Nnaji', category: 'Non-Teaching', gradeId: 'GL09', grossEarnings: 360000, deductions: 102400, netPay: 257600 },
].map((row, i) => ({ id: i + 1, gradeLevel: gradeById[row.gradeId].gradeLevel, avatarColorIndex: i % 5, fullName: row.name, ...row }));

// Fill the rest of the 87 with generated rows so pagination genuinely has
// something to page through.
for (let i = INITIAL_STAFF.length; i < TOTAL_STAFF_COUNT - UNASSIGNED_STAFF_COUNT; i += 1) {
  INITIAL_STAFF.push(buildStaffRow(i));
}
// A handful of staff deliberately left without a grade, matching the
// "4 staff are not assigned to any grade" insight.
for (let i = 0; i < UNASSIGNED_STAFF_COUNT; i += 1) {
  const row = buildStaffRow(INITIAL_STAFF.length);
  INITIAL_STAFF.push({ ...row, gradeId: null, gradeLevel: null, grossEarnings: 0, deductions: 0, netPay: 0 });
}

export const GRADE_DISTRIBUTION_COLORS = {
  GL14: '#2563EB',
  GL13: '#16A34A',
  GL12: '#9333EA',
  GL11: '#D97706',
  GL10: '#0EA5E9',
  GL09: '#DB2777',
};
