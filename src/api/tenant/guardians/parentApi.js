import tenantApi from '@/api/tenant/tenant_api';

const guardianApi = {
  getWards: (id) => tenantApi.get(`/guardians/${id}/wards`),
  // Read-only profile — contact info, relationship and linked wards (with
  // their current class) — for the admin dashboard's global-search profile view.
  getProfile: (id) => tenantApi.get(`/guardians/${id}/profile`),
  getWalletOverview: (id) => tenantApi.get(`/guardians/${id}/wallet-overview`),
  syncWards: (id, wardIds) => tenantApi.post(`/guardians/${id}/wards`, { ward_ids: wardIds }),
  searchLearners: (params = {}) => tenantApi.get('/guardians/search-learners', { params }),
  getStats: () => tenantApi.get('/guardians/stats'),
  getAll: (params = {}) => tenantApi.get('/guardians', { params }),
  create: (data) => tenantApi.post('/guardians', data),
  admissionParentSignup: (data) => tenantApi.post('/guardians/register', data),
  update: (id, data) => tenantApi.put(`/guardians/${id}`, data),
  toggleStatus: (id) => tenantApi.patch(`/guardians/${id}/toggle-status`),
  resetPassword: (id) => tenantApi.post(`/guardians/${id}/reset-password`),
  remove: (id) => tenantApi.delete(`/guardians/${id}`),
  downloadTemplate: () =>
    tenantApi.get('/guardians/download-guardian-template', { responseType: 'blob' }),
  uploadTemplate: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return tenantApi.post('/guardians/upload-guardian-template', formData);
  },
  sendMessage: (id, data) => tenantApi.post(`/guardians/${id}/send-message`, data),
  getCommunicationLog: (id) => tenantApi.get(`/guardians/${id}/communication`),
};

export default guardianApi;
