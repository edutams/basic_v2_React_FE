import tenantApi from '@/api/tenant/tenant_api';
import { mapPayslipFromApi } from '@/api/tenant/payroll/payrollProcessingApi';

// Same house convention as salaryStructureApi.js/payrollProcessingApi.js —
// backend returns snake_case, translated here to the camelCase shape the
// Reports tabs expect.
const mapRunTotalsFromApi = (r) =>
  r && {
    id: r.id,
    periodMonth: r.period_month,
    payrollType: r.payroll_type,
    status: r.status,
    totalGross: r.total_gross,
    totalDeductions: r.total_deductions,
    totalNet: r.total_net,
    staffCount: r.staff_count,
    paymentAdviceNo: r.payment_advice_no,
    paymentProcessedAt: r.payment_processed_at,
  };

const mapCategoryBreakdownFromApi = (c) => ({
  name: c.name,
  staffCount: c.staff_count,
  amount: c.amount,
  percentage: c.percentage,
});

const mapGradeBreakdownFromApi = (g) => ({
  gradeId: g.grade_id,
  gradeLevel: g.grade_level,
  staffCount: g.staff_count,
  totalEarnings: g.total_earnings,
  deductions: g.deductions,
  netPay: g.net_pay,
});

const mapTrendPointFromApi = (t) => ({
  periodMonth: t.period_month,
  month: t.month,
  gross: t.gross,
  deductions: t.deductions,
  netPay: t.net_pay,
});

const payrollReportsApi = {
  getPeriods: async () => {
    const response = await tenantApi.get('/payroll/reports/periods');
    return (response.data?.data ?? []).map((p) => ({
      periodMonth: p.period_month,
      payrollType: p.payroll_type,
      label: p.label,
    }));
  },

  getOverview: async ({ periodMonth, payrollType, category, gradeId }) => {
    const response = await tenantApi.get('/payroll/reports/overview', {
      params: {
        period_month: periodMonth,
        payroll_type: payrollType,
        category: category && category !== 'All' ? category : undefined,
        grade_id: gradeId && gradeId !== 'All' ? gradeId : undefined,
      },
    });
    const { run, category_breakdown: categoryBreakdown, payroll_by_grade: payrollByGrade } = response.data.data;
    return {
      run: mapRunTotalsFromApi(run),
      categoryBreakdown: categoryBreakdown.map(mapCategoryBreakdownFromApi),
      payrollByGrade: payrollByGrade.map(mapGradeBreakdownFromApi),
    };
  },

  getTrend: async ({ from, to, payrollType }) => {
    const response = await tenantApi.get('/payroll/reports/trend', {
      params: { from, to, payroll_type: payrollType },
    });
    return (response.data?.data ?? []).map(mapTrendPointFromApi);
  },

  getPayslips: async ({ periodMonth, payrollType, search, category, gradeId, paymentStatus, page, perPage } = {}) => {
    const response = await tenantApi.get('/payroll/reports/payslips', {
      params: {
        period_month: periodMonth,
        payroll_type: payrollType,
        search: search || undefined,
        category: category && category !== 'All' ? category : undefined,
        grade_id: gradeId && gradeId !== 'All' ? gradeId : undefined,
        payment_status: paymentStatus && paymentStatus !== 'All' ? paymentStatus : undefined,
        page,
        per_page: perPage,
      },
    });
    const { data, meta, totals } = response.data;
    return {
      data: data.map(mapPayslipFromApi),
      meta,
      totals: totals && {
        totalEarnings: totals.total_earnings,
        totalDeductions: totals.total_deductions,
        netPay: totals.net_pay,
      },
    };
  },

  exportPayslips: async ({ periodMonth, payrollType, search, category, gradeId, paymentStatus, format } = {}) => {
    const response = await tenantApi.get('/payroll/reports/export', {
      params: {
        period_month: periodMonth,
        payroll_type: payrollType,
        search: search || undefined,
        category: category && category !== 'All' ? category : undefined,
        grade_id: gradeId && gradeId !== 'All' ? gradeId : undefined,
        payment_status: paymentStatus && paymentStatus !== 'All' ? paymentStatus : undefined,
        format: format || 'csv',
      },
      responseType: 'blob',
    });
    return response.data;
  },

  getPaymentAdvicePdf: async ({ periodMonth, payrollType, mode }) => {
    const response = await tenantApi.get('/payroll/reports/payment-advice', {
      params: { period_month: periodMonth, payroll_type: payrollType, mode: mode || 'download' },
      responseType: 'blob',
    });
    return response.data;
  },

  getPayslipPdf: async (payslipId, mode = 'inline') => {
    const response = await tenantApi.get(`/payroll/reports/payslips/${payslipId}/pdf`, {
      params: { mode },
      responseType: 'blob',
    });
    return response.data;
  },

  emailPayslip: async (payslipId) => {
    const response = await tenantApi.post(`/payroll/reports/payslips/${payslipId}/email`);
    return response.data;
  },
};

export default payrollReportsApi;
