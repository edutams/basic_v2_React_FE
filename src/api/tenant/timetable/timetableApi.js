import tenantApi from '@/api/tenant/tenant_api';

const timetableApi = {
  getStats: (params = {}) => tenantApi.get('/timetable/stats', { params }),
  getAttendanceComplianceReport: (params = {}) => tenantApi.get('/timetable/attendance-compliance-report', { params }),
  saveSnapshot: (sessionTermId) => tenantApi.post('/timetable/save', { session_term_id: sessionTermId }),
  getClassArmGrid: (classArmId, params = {}) => tenantApi.get(`/timetable/class-arm/${classArmId}`, { params }),
  assignSlot: (data) => tenantApi.post('/timetable/slots', data),
  updateSlot: (id, data) => tenantApi.put(`/timetable/slots/${id}`, data),
  clearSlot: (id) => tenantApi.delete(`/timetable/slots/${id}`),
  clearClassArm: (classArmId, sessionTermId) =>
    tenantApi.delete(`/timetable/class-arm/${classArmId}`, { data: { session_term_id: sessionTermId } }),
  getClassArms: (params = {}) => tenantApi.get('/timetable/class-arms', { params }),
  getSubjects: (params = {}) => tenantApi.get('/timetable/subjects', { params }),

  autoFillClassArm: (classArmId, sessionTermId) =>
    tenantApi.post(`/timetable/auto-fill/${classArmId}`, { session_term_id: sessionTermId }),
  autoFillAllClasses: (sessionTermId) =>
    tenantApi.post('/timetable/auto-fill-all', { session_term_id: sessionTermId }),
  copyPeriod: (data) => tenantApi.post('/timetable/copy-period', data),
  swapPeriods: (data) => tenantApi.post('/timetable/swap-periods', data),

  getTeacherSchedule: (userId, params = {}) => tenantApi.get(`/timetable/teacher/${userId}`, { params }),
  getMySchedule: (params = {}) => tenantApi.get('/timetable/my-schedule', { params }),
  getMyClassArms: () => tenantApi.get('/timetable/my-class-arms'),
  getMyScheduleOverview: (params = {}) => tenantApi.get('/timetable/my-schedule-overview', { params }),
  getMyLearnerScheduleOverview: (params = {}) => tenantApi.get('/timetable/my-learner-schedule-overview', { params }),
  getTeacherScheduleOverview: (userId, params = {}) => tenantApi.get(`/timetable/teacher/${userId}/overview`, { params }),
  markAttendance: (data) => tenantApi.post('/timetable/occurrences/attend', data),
  cancelClass: (data) => tenantApi.post('/timetable/occurrences/cancel', data),

  getPeriods: () => tenantApi.get('/timetable/periods'),
  createPeriod: (data) => tenantApi.post('/timetable/periods', data),
  updatePeriod: (id, data) => tenantApi.put(`/timetable/periods/${id}`, data),
  deletePeriod: (id) => tenantApi.delete(`/timetable/periods/${id}`),

  getSettings: () => tenantApi.get('/timetable/settings'),
  updateSettings: (data) => tenantApi.put('/timetable/settings', data),

  getBasicSettings: () => tenantApi.get('/timetable/basic-settings'),
  previewSchedule: (data) => tenantApi.post('/timetable/preview-schedule', data),
  saveSchedule: (data) => tenantApi.post('/timetable/save-schedule', data),
  previewSchedulePdf: (data) =>
    tenantApi.post('/timetable/schedule-pdf', data, { responseType: 'blob' }),

  downloadExcelTemplate: (programmeClassId) =>
    tenantApi.get('/timetable/excel-template', {
      params: { programme_class_id: programmeClassId },
      responseType: 'blob',
    }),
  uploadExcelTemplate: (file) => {
    const formData = new FormData();
    formData.append('file', file);

    return tenantApi.post('/timetable/excel-upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export default timetableApi;
