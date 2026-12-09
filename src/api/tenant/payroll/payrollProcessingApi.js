import tenantApi from '@/api/tenant/tenant_api';

// Same house convention as salaryStructureApi.js — the backend returns
// snake_case, translated here to the camelCase shape the wizard's step
// components already expect.
const mapRunFromApi = (r) =>
  r && {
    id: r.id,
    periodMonth: r.period_month,
    payrollType: r.payroll_type,
    status: r.status,
    totalGross: r.total_gross,
    totalDeductions: r.total_deductions,
    totalNet: r.total_net,
    staffCount: r.staff_count,
    remarks: r.remarks,
    managementApproved: r.management_approved,
    paymentAdviceNo: r.payment_advice_no,
    generatedAt: r.generated_at,
    approvedAt: r.approved_at,
    paymentProcessedAt: r.payment_processed_at,
    bankDebitConfirmedAt: r.bank_debit_confirmed_at,
    publishedAt: r.published_at,
    previousPeriodMonth: r.previous_period_month,
    previousPeriodNetPay: r.previous_period_net_pay,
  };

export const mapPayslipFromApi = (p) => ({
  id: p.id,
  staffUserId: p.staff_user_id,
  staffId: p.staff_id,
  name: p.name,
  fullName: p.name,
  email: p.email,
  category: p.category,
  gradeId: p.grade_id,
  gradeLevel: p.grade_level,
  // Dynamic salary components — replaces the old 10 fixed fields
  // (basicSalary, paye, etc). Each entry is {name, category, amount};
  // category is 'earning' | 'deduction'.
  components: (p.components ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    category: c.category,
    amount: c.amount,
  })),
  totalEarnings: p.total_earnings,
  totalDeductions: p.total_deductions,
  netPay: p.net_pay,
  bank: p.bank_name,
  accountNumber: p.account_number,
  accountName: p.account_name,
  excludedFromRun: p.excluded_from_run,
  paymentStatus: p.payment_status,
  publishedAt: p.published_at,
  notifiedAt: p.notified_at,
});

const payrollProcessingApi = {
  getRun: async ({ periodMonth, payrollType }) => {
    const response = await tenantApi.get('/payroll/payroll-processing/run', {
      params: { period_month: periodMonth, payroll_type: payrollType },
    });
    return mapRunFromApi(response.data.data);
  },

  generate: async ({ periodMonth, payrollType }) => {
    const response = await tenantApi.post('/payroll/payroll-processing/generate', {
      period_month: periodMonth,
      payroll_type: payrollType,
    });
    return mapRunFromApi(response.data.data);
  },

  getPayslips: async (runId, { search, category, gradeId, page, perPage } = {}) => {
    const response = await tenantApi.get(`/payroll/payroll-processing/runs/${runId}/payslips`, {
      params: {
        search: search || undefined,
        category: category && category !== 'All' ? category : undefined,
        grade_id: gradeId && gradeId !== 'All' ? gradeId : undefined,
        page,
        per_page: perPage,
      },
    });
    const { data, meta, totals } = response.data;
    return {
      data: data.map(mapPayslipFromApi),
      meta,
      totals: {
        totalEarnings: totals.total_earnings,
        totalDeductions: totals.total_deductions,
        netPay: totals.net_pay,
      },
    };
  },

  exportPayslips: async (runId, { search, category, gradeId, format } = {}) => {
    const response = await tenantApi.get(`/payroll/payroll-processing/runs/${runId}/export`, {
      params: {
        search: search || undefined,
        category: category && category !== 'All' ? category : undefined,
        grade_id: gradeId && gradeId !== 'All' ? gradeId : undefined,
        format: format || 'csv',
      },
      responseType: 'blob',
    });
    return response.data;
  },

  getPeriodHistory: async () => {
    const response = await tenantApi.get('/payroll/payroll-processing/periods');
    return (response.data?.data ?? []).map((r) => ({
      id: r.id,
      periodMonth: r.period_month,
      payrollType: r.payroll_type,
      status: r.status,
      staffCount: r.staff_count,
      totalGross: r.total_gross,
      totalNet: r.total_net,
      generatedAt: r.generated_at,
    }));
  },

  toggleExclude: async (runId, payslipId, excluded) => {
    const response = await tenantApi.put(
      `/payroll/payroll-processing/runs/${runId}/payslips/${payslipId}/exclude`,
      { excluded },
    );
    return mapRunFromApi(response.data.data);
  },

  updatePayslipComponent: async (runId, payslipId, payslipComponentId, amount) => {
    const response = await tenantApi.patch(
      `/payroll/payroll-processing/runs/${runId}/payslips/${payslipId}/components/${payslipComponentId}`,
      { amount },
    );
    return mapPayslipFromApi(response.data.data);
  },

  addPayslipComponent: async (runId, payslipId, salaryComponentId, amount) => {
    const response = await tenantApi.post(
      `/payroll/payroll-processing/runs/${runId}/payslips/${payslipId}/components`,
      { salary_component_id: salaryComponentId, amount },
    );
    return mapPayslipFromApi(response.data.data);
  },

  approve: async (runId, { remarks, managementApproved }) => {
    const response = await tenantApi.post(`/payroll/payroll-processing/runs/${runId}/approve`, {
      remarks: remarks || undefined,
      management_approved: managementApproved,
    });
    return mapRunFromApi(response.data.data);
  },

  processPayment: async (runId) => {
    const response = await tenantApi.post(`/payroll/payroll-processing/runs/${runId}/process-payment`);
    return mapRunFromApi(response.data.data);
  },

  publish: async (runId) => {
    const response = await tenantApi.post(`/payroll/payroll-processing/runs/${runId}/publish`);
    return mapRunFromApi(response.data.data);
  },

  confirmBankDebit: async (runId) => {
    const response = await tenantApi.post(`/payroll/payroll-processing/runs/${runId}/confirm-bank-debit`);
    return mapRunFromApi(response.data.data);
  },

  notifyStaff: async (runId, { notifyEmail, notifyInApp }) => {
    const response = await tenantApi.post(`/payroll/payroll-processing/runs/${runId}/notify`, {
      notify_email: notifyEmail,
      notify_in_app: notifyInApp,
    });
    return { message: response.data.message, data: mapRunFromApi(response.data.data) };
  },

  downloadAllPayslips: async (runId) => {
    const response = await tenantApi.get(`/payroll/payroll-processing/runs/${runId}/payslips/download-all`, {
      responseType: 'blob',
    });
    return response.data;
  },
};

export default payrollProcessingApi;
