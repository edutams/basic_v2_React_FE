import api from '@/api/tenant/tenant_api';

export const fetchBursaryReportsOverview = async ({ currentTermId, previousTermId, compare = true } = {}) => {
    const params = { compare };
    if (currentTermId) params.current_term_id = currentTermId;
    if (previousTermId) params.previous_term_id = previousTermId;
    const res = await api.get('/bursary/reports/overview', { params });
    return res.data;
};

export const fetchBursaryFeesCollections = async (sessionTermId) => {
    const res = await api.get('/bursary/reports/fees-collections', { params: { session_term_id: sessionTermId } });
    return res.data;
};

export const fetchBursaryClassCollection = async (sessionTermId) => {
    const res = await api.get('/bursary/reports/class-collection', { params: { session_term_id: sessionTermId } });
    return res.data;
};

// Reuses the Bursary Officer Dashboard's own search/detail endpoints — they
// already do exactly what Search Student needs (name/admission-no search,
// per-student fee summary) and share the same role access as Reports.
export const searchBursaryStudents = async (query) => {
    const res = await api.get('/dashboard/bursary/search-student', { params: { q: query } });
    return res.data;
};

export const fetchBursaryStudentDetail = async (userId, sessionTermId) => {
    const params = { user_id: userId };
    if (sessionTermId) params.session_term_id = sessionTermId;
    const res = await api.get('/dashboard/bursary/student-detail', { params });
    return res.data;
};
