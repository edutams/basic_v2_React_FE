import tenantApi from '@/api/tenant/tenant_api';

// The backend returns snake_case (this app's standing API convention —
// see learnerApi/guardianApi/staffApi profile endpoints); these mappers are
// the only place that translates to/from the camelCase shape the existing
// Salary Structure UI (GradeStructureTab, AddGradeModal, GradeAssignmentTab)
// already expects, so the components themselves never have to know which
// casing the wire format uses.
//
// Salary components are admin-definable (not a fixed 10 fields) — a grade's
// `components` array is the live list of {componentId, name, category,
// amount, displayOrder} currently attached to it, in display order.
export const mapGradeFromApi = (g) => ({
  id: g.id,
  gradeLevel: g.grade_level,
  category: g.category,
  components: (g.components ?? []).map((c) => ({
    componentId: c.component_id,
    name: c.name,
    category: c.category,
    amount: c.amount,
    displayOrder: c.display_order,
  })),
  totalEarnings: g.total_earnings,
  totalDeductions: g.total_deductions,
  netPay: g.net_pay,
  isActive: g.is_active,
});

const mapGradeToApi = (values) => ({
  grade_level: values.gradeLevel,
  category: values.category,
  components: (values.components ?? []).map((c) => ({
    component_id: c.componentId,
    amount: c.amount,
  })),
});

export const mapComponentFromApi = (c) => ({
  id: c.id,
  name: c.name,
  category: c.category,
  displayOrder: c.display_order,
  isActive: c.is_active,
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

  updateGradeComponentAmount: async (gradeId, componentId, amount) => {
    const response = await tenantApi.patch(
      `/payroll/salary-structure/grades/${gradeId}/components/${componentId}`,
      { amount },
    );
    return mapGradeFromApi(response.data.data);
  },

  getComponents: async () => {
    const response = await tenantApi.get('/payroll/salary-structure/components');
    return (response.data?.data ?? []).map(mapComponentFromApi);
  },

  createComponent: async ({ name, category, displayOrder }) => {
    const response = await tenantApi.post('/payroll/salary-structure/components', {
      name,
      category,
      display_order: displayOrder,
    });
    return mapComponentFromApi(response.data.data);
  },

  updateComponent: async (id, { name, category, displayOrder }) => {
    const response = await tenantApi.put(`/payroll/salary-structure/components/${id}`, {
      name,
      category,
      display_order: displayOrder,
    });
    return mapComponentFromApi(response.data.data);
  },

  deleteComponent: async (id) => {
    const response = await tenantApi.delete(`/payroll/salary-structure/components/${id}`);
    return response.data;
  },

  exportGrades: async () => {
    const response = await tenantApi.get('/payroll/salary-structure/grades/export', {
      responseType: 'blob',
    });
    return response.data;
  },

  importGrades: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await tenantApi.post('/payroll/salary-structure/grades/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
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
