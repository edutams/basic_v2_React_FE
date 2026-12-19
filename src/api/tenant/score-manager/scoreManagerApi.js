import tenantApi from '@/api/tenant/tenant_api';

const scoreManagerApi = {
  // ── Score Upload Routes ────────────────────────────────────
  // Overview & Filters
  getScoreUploadOverview: (params = {}) => tenantApi.get('/score-upload/allocations', { params }),

  getScoreUploadAnalytics: (data) => tenantApi.post('/score-upload/analytics', data),

  fetchMarksConfiguration: (data) => tenantApi.post('/score-upload/marks-configuration', data),

  getClassSubjects: (data) => tenantApi.post('/score-upload/class-subjects', data),

  // Class arms strictly for the Score Manager's own filter — only arms the
  // caller has an actual subject allocation in (not just class-teaches).
  getMyClassArms: (params = {}) => tenantApi.get('/score-upload/my-class-arms', { params }),

  getClassCurriculums: (data) => tenantApi.post('/score-upload/class-curriculums', data),

  downloadCombinedScoresheet: (data) =>
    tenantApi.post('/score-upload/download-combined-scoresheet', data, { responseType: 'blob' }),

  uploadCombinedScoresheet: (formData) =>
    tenantApi.post('/score-upload/upload-combined-scoresheet', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  getRegisteredStudents: (data) => tenantApi.post('/score-upload/registered-students', data),

  // Score Entry & Editing
  manualUpload: (data) => tenantApi.post('/score-upload/manual-upload', data),

  editResult: (data) => tenantApi.post('/score-upload/edit-result', data),

  bulkEditResults: (data) => tenantApi.post('/score-upload/bulk-edit-results', data),

  // Submission
  // Submission
  submitScores: (data) => tenantApi.post('/score-upload/submit-scores', data),

  getSubmitStatus: (subjectId, classArmId, sessionTermId) =>
    tenantApi.get(`/score-upload/submit-status/${subjectId}/${classArmId}/${sessionTermId}`),

  submitAllScoresValidated: (data) =>
    tenantApi.post('/score-upload/submit-all-scores-validated', data),

  submitAllScores: (data) => tenantApi.post('/score-upload/submit-all-scores', data),

  reverseSubmission: (data) => tenantApi.post('/score-upload/reverse-submission', data),

  // Purge
  purgeScores: (data) => tenantApi.post('/score-upload/purge-scores', data),

  // ── Score Sheet Routes ─────────────────────────────────────
  getScoreSheetData: (data) => tenantApi.post('/score-sheet/data', data),

  exportScoreSheetExcel: (data) =>
    tenantApi.post('/score-sheet/export-excel', data, { responseType: 'blob' }),

  exportScoreSheetPdf: (data) =>
    tenantApi.post('/score-sheet/export-pdf', data, { responseType: 'blob' }),

  // ── CA Breakdown ──────────────────────────────────────────
  // POST /ca-breakdown { student_registration_id | user_id, session_term_id? }
  getCaBreakdown: (data) => tenantApi.post('/ca-breakdown', data),

  // POST /ca-breakdown/print { ...same as above, ca_index } -> PDF blob
  printCaBreakdown: (data) =>
    tenantApi.post('/ca-breakdown/print', data, { responseType: 'blob' }),

  // POST /ca-breakdown/student-terms { student_registration_id | user_id }
  getCaBreakdownStudentTerms: (data) => tenantApi.post('/ca-breakdown/student-terms', data),

  // POST /ca-breakdown/export-excel { ...same as above, ca_index } -> XLSX blob
  exportCaBreakdownExcel: (data) =>
    tenantApi.post('/ca-breakdown/export-excel', data, { responseType: 'blob' }),
};

export default scoreManagerApi;
