import tenantApi from '@/api/tenant/tenant_api';

// The backend returns snake_case (this app's standing API convention —
// see learnerApi/guardianApi/staffApi profile endpoints); these two mappers
// are the only place that translates to/from the camelCase shape the
// existing Salary Structure UI (GradeStructureTab, AddGradeModal,
// GradeAssignmentTab) already expects, so the components themselves never
// have to know which casing the wire format uses.
export const mapGradeFromApi = (g) => ({
  id: g.id,
  gradeLevel: g.grade_level,
  category: g.category,
  basicSalary: g.basic_salary,
  housingAllowance: g.housing_allowance,
  transportAllowance: g.transport_allowance,
  responsibilityAllowance: g.responsibility_allowance,
  otherEarnings: g.other_earnings,
  paye: g.paye,
  pension: g.pension,
  nhis: g.nhis,
  unionDues: g.union_dues,
  otherDeductions: g.other_deductions,
  totalEarnings: g.total_earnings,
  totalDeductions: g.total_deductions,
  netPay: g.net_pay,
  isActive: g.is_active,
});

const mapGradeToApi = (values) => ({
  grade_level: values.gradeLevel,
  category: values.category,
  basic_salary: values.basicSalary,
  housing_allowance: values.housingAllowance,
  transport_allowance: values.transportAllowance,
  responsibility_allowance: values.responsibilityAllowance,
  other_earnings: values.otherEarnings,
  paye: values.paye,
  pension: values.pension,
  nhis: values.nhis,
  union_dues: values.unionDues,
  other_deductions: values.otherDeductions,
});

export const mapStaffAssignmentFromApi = (s) => ({
  id: s.id,
  staffId: s.staff_id,
  name: s.name,
  fullName: s.name,
  category: s.category,
  gradeId: s.grade_id,
  gradeLevel: s.grade_level,
  grossEarnings: s.gross_earnings,
  deductions: s.deductions,
  netPay: s.net_pay,
});

export const mapHistoryEntryFromApi = (h) => ({
  id: h.id,
  gradeId: h.grade_id,
  gradeLevel: h.grade_level,
  netPay: h.net_pay,
  bankName: h.bank_name,
  accountNumber: h.account_number,
  effectiveDate: h.effective_date,
  endedAt: h.ended_at,
  isCurrent: h.is_current,
  assignedBy: h.assigned_by,
});

const salaryStructureApi = {
  getGrades: async () => {
    const response = await tenantApi.get('/payroll/salary-structure/grades');
    return (response.data?.data ?? []).map(mapGradeFromApi);
  },

  createGrade: async (values) => {
    const response = await tenantApi.post('/payroll/salary-structure/grades', mapGradeToApi(values));
    return mapGradeFromApi(response.data.data);
  },

  updateGrade: async (id, values) => {
    const response = await tenantApi.put(`/payroll/salary-structure/grades/${id}`, mapGradeToApi(values));
    return mapGradeFromApi(response.data.data);
  },

  deleteGrade: async (id) => {
    const response = await tenantApi.delete(`/payroll/salary-structure/grades/${id}`);
    return response.data;
  },

  // Server-side search/filter/pagination — never client-side for this app.
  getStaffAssignments: async ({ search, category, gradeId, assigned, page, perPage } = {}) => {
    const response = await tenantApi.get('/payroll/salary-structure/staff', {
      params: {
        search: search || undefined,
        category: category && category !== 'All' ? category : undefined,
        grade_id: gradeId && gradeId !== 'All' ? gradeId : undefined,
        assigned: assigned || undefined,
        page,
        per_page: perPage,
      },
    });
    const { data, meta, stats } = response.data;
    return {
      data: data.map(mapStaffAssignmentFromApi),
      meta,
      stats: {
        total: stats.total,
        teaching: stats.teaching,
        nonTeaching: stats.non_teaching,
        assigned: stats.assigned,
        unassigned: stats.unassigned,
        byGrade: (stats.by_grade ?? []).map((g) => ({
          gradeId: g.grade_id,
          gradeLevel: g.grade_level,
          staffCount: g.staff_count,
        })),
        estimatedMonthlyPayroll: stats.estimated_monthly_payroll,
      },
    };
  },

  getStaffHistory: async (staffUserId) => {
    const response = await tenantApi.get(`/payroll/salary-structure/staff/${staffUserId}/history`);
    return (response.data?.data ?? []).map(mapHistoryEntryFromApi);
  },

  assignGrade: async ({ staffUserIds, salaryGradeId, bankName, accountNumber, accountName }) => {
    const response = await tenantApi.post('/payroll/salary-structure/assign', {
      staff_user_ids: staffUserIds,
      salary_grade_id: salaryGradeId,
      bank_name: bankName || undefined,
      account_number: accountNumber || undefined,
      account_name: accountName || undefined,
    });
    return response.data;
  },
};

export default salaryStructureApi;
