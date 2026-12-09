import tenantApi from '@/api/tenant/tenant_api';

const staffApi = {
  getAll: async (params = {}) => {
    const response = await tenantApi.get('/school_setup/staff/all', { params });
    return response.data;
  },

  // Lightweight {id, name} list of active staff, for assignment pickers
  // (e.g. Weekly Activity & Roster's coordinator/duty-roster selects).
  getOptions: async () => {
    const response = await tenantApi.get('/school_setup/staff/options');
    return response.data;
  },

  // School-wide staff counts for the stat cards — independent of whichever
  // tab/page/filter is currently being viewed.
  getCounts: async () => {
    const response = await tenantApi.get('/school_setup/staff/counts');
    return response.data;
  },

  getNonTeachingRoles: async () => {
    const response = await tenantApi.get('/school_setup/staff/non-teaching-roles');
    return response.data;
  },

  getSingle: async (id) => {
    const response = await tenantApi.get(`/school_setup/staff/${id}`);
    return response.data;
  },

  // Read-only profile (contact info, emergency contact, this term's active
  // class/subject allocations) — for the admin dashboard's global-search
  // profile view. Distinct from getSingle(), which is the edit-form prefill.
  getProfile: async (id) => {
    const response = await tenantApi.get(`/school_setup/staff/${id}/profile`);
    return response.data;
  },

  create: async (data) => {
    const response = await tenantApi.post('/school_setup/staff/create_staff', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await tenantApi.put(`/school_setup/staff/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    const response = await tenantApi.delete(`/school_setup/staff/${id}`);
    return response.data;
  },

  // Dedicated status-change endpoint — separate from the generic `update`
  // edit form, so every status change gets its own clean history entry.
  updateStatus: async (id, data) => {
    const response = await tenantApi.post(`/school_setup/staff/${id}/status`, data);
    return response.data;
  },

  getStatusHistory: async (id) => {
    const response = await tenantApi.get(`/school_setup/staff/${id}/status-history`);
    return response.data;
  },

  // Persists bank details already resolved/verified via the Vendor
  // Manager's shared SkoolPay endpoints (fetchBanks/resolveVendorAccount
  // in vendorApi.js) — this endpoint only saves the verified values, it
  // doesn't call SkoolPay itself.
  updateBankDetails: async (id, data) => {
    const response = await tenantApi.put(`/school_setup/staff/${id}/bank-details`, data);
    return response.data;
  },

  updatePhoto: async (id, file) => {
    const formData = new FormData();
    formData.append('photo', file);
    const response = await tenantApi.post(`/school_setup/staff/${id}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  resetPassword: async (id) => {
    const response = await tenantApi.post(`/school_setup/staff/${id}/reset-password`);
    return response.data;
  },

  downloadTemplate: async (staffType = 'teaching') => {
    const response = await tenantApi.get('/school_setup/staff_template', {
      params: { staff_type: staffType },
      responseType: 'blob',
    });
    return response;
  },

  uploadTemplate: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await tenantApi.post('/school_setup/staff/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response;
  },
};

export default staffApi;
