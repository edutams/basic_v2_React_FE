import api from '@/api/tenant/tenant_api';


export const fetchClassLedgerAnalytics = async (payload) => {
    const res = await api.post('/bursary/class_ledger/fetch_analytics', { payload });
    return res.data;
}
// export const fetchPaymentNameOptions = async () => {
//     const res = await api.get('/bursary/class_ledger/fetch_payment_name_options');
//     return res.data;
// }
export const getClassStudentsPaymentStatus = async (payload) => {
    const res = await api.post('/bursary/class_ledger/fetch_payment_status', { payload });
    return res.data;
}
export const getStudentSchedule = async ({ userId, invoiceNumber } = {}) => {
    const params = {
        user_id: userId,
        invoice_number: invoiceNumber,
    };
    // if (categoryId) params.category_id = categoryId;
    const res = await api.get('/bursary/payment_schedule/fetch_student_schedule', { params });
    return res.data;
};

// Create (or fetch, if one already exists) a learner's SkoolPay wallet —
// staff-facing counterpart of admission/parent/create_ward_wallet, usable
// from Class Ledger's Pay Invoice page.
export const createStudentWallet = async (userId) => {
    const res = await api.post('/bursary/payment_schedule/create_student_wallet', { user_id: userId });
    return res.data;
};

export const generateClassLedgerExcel = async (payload) => {
    const res = await api.post('/bursary/class_ledger/generate_excel', { payload }, {
        responseType: 'blob',
    });
    return res.data;
};

export const printClassLedgerPaymentList = async (payload) => {
    const res = await api.post('/bursary/class_ledger/print_payment_list', { payload });
    return res.data;
};

export const fetchDrilldownStudents = async (payload) => {
    const res = await api.post('/bursary/class_ledger/drilldown_students', { payload });
    return res.data;
};

export const updateStudentInvoice = async (payload) => {
    const res = await api.post('/bursary/payment_schedule/update_student_invoice', payload);
    return res.data;
};

export const fetchStudentLedgerModalData = async (userId) => {
    const res = await api.get('/bursary/class_ledger/fetch_modal_data', { params: { user_id: userId } });
    return res.data;
};

export const fetchParentPayments = async () => {
    const res = await api.get('/bursary/payment_schedule/parent-payments');
    return res.data;
};
