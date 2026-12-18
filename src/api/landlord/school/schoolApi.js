import api from '@/api/landlord/landlord_api';

export const getAllStates = async () => {
  try {
    const res = await api.get('/v1/landlord/state/get_states');
    return res.data?.data;
  } catch (error) {
    console.error('Error fetching states:', error);
    throw error;
  }
};

export const getLgasByState = async (state_id) => {
  try {
    const res = await api.get(`/v1/landlord/state/lga/${state_id}/get_lga_by_state_id`);
    return res.data?.data;
  } catch (error) {
    console.error(`Error fetching LGAs for state ${state_id}:`, error);
    throw error;
  }
};

export const createSchool = async (schoolData) => {
  try {
    const res = await api.post('/v1/landlord/create-tenant', schoolData);
    return res.data?.data || res.data;
  } catch (error) {
    console.error('Error creating school:', error);
    throw error.response?.data || error;
  }
};

export const getSchools = async (params = {}) => {
  try {
    const res = await api.get('/v1/landlord/get-tenants', { params });
    return res.data?.data;
  } catch (error) {
    console.error('Error fetching schools:', error);
    throw error.response?.data || error;
  }
};

export const updateSchool = async (id, schoolData) => {
  try {
    const res = await api.put(`/v1/landlord/update-tenant/${id}`, schoolData);
    return res.data;
  } catch (error) {
    console.error('Error updating school:', error);
    throw error.response?.data || error;
  }
};

export const reassignSchoolOrganization = async (id, organizationId) => {
  try {
    const res = await api.put(`/v1/landlord/reassign-tenant-organization/${id}`, {
      organization_id: organizationId,
    });
    return res.data;
  } catch (error) {
    console.error('Error reassigning school organization:', error);
    throw error.response?.data || error;
  }
};

export const deleteSchool = async (id) => {
  try {
    const res = await api.delete(`/v1/landlord/delete-tenant/${id}`);
    return res.data;
  } catch (error) {
    console.error('Error deleting school:', error);
    throw error.response?.data || error;
  }
};

export const getSchoolDivisions = async () => {
  try {
    const res = await api.get('/v1/landlord/get_school_divisions');
    return res.data?.data;
  } catch (error) {
    console.error('Error fetching school divisions:', error);
    throw error;
  }
};

// Division Management
export const storeSchoolDivision = async (data) => {
  try {
    const res = await api.post('/v1/landlord/school_divisions', data);
    return res.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const updateSchoolDivision = async (id, data) => {
  try {
    const res = await api.put(`/v1/landlord/school_divisions/${id}`, data);
    return res.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const deleteSchoolDivision = async (id) => {
  try {
    const res = await api.delete(`/v1/landlord/school_divisions/${id}`);
    return res.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// ── Prospective Tenant (School Applications) ──────────────────────────────

export const getProspectiveTenants = async (params = {}) => {
  try {
    const res = await api.get('/v1/landlord/prospective-tenants/get-prospective-tenants', { params });
    return res.data?.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const createProspectiveTenant = async (data) => {
  try {
    const res = await api.post('/v1/landlord/prospective-tenants/create-prospective-tenant', data);
    return res.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getProspectiveTenant = async (id) => {
  try {
    const res = await api.get(
      `/v1/landlord/prospective-tenants/get-single-prospective-tenant/${id}`,
    );
    return res.data?.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const approveProspectiveTenant = async (id) => {
  try {
    const res = await api.post(`/v1/landlord/prospective-tenants/${id}/approve-prospective-tenant`);
    return res.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const rejectProspectiveTenant = async (id, reason = '') => {
  try {
    const res = await api.post(`/v1/landlord/prospective-tenants/${id}/reject-prospective-tenant`, {
      reason,
    });
    return res.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const deleteProspectiveTenant = async (id) => {
  try {
    const res = await api.delete(
      `/v1/landlord/prospective-tenants/${id}/delete-prospective-tenant`,
    );
    return res.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const updateProspectiveTenant = async (id, data) => {
  try {
    const res = await api.put(`/v1/landlord/prospective-tenants/${id}/update-prospective-tenant`, data);
    return res.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};


export const approveSchoolOnboarding = async (tenantId) => {
  try {
    const res = await api.post(`/v1/landlord/${tenantId}/approve_onboarding`);
    return res.data;
  } catch (error) {
    console.error('Error approving onboarding:', error);
    throw error.response?.data || error;
  }
};

// Level-1/super_admin-only — mints a tenant login for that school's own
// super_admin account; returns { redirect_url } to open in a new tab.
export const loginAsSchool = async (tenantId) => {
  try {
    const res = await api.post(`/v1/landlord/tenant/${tenantId}/login-as`);
    return res.data;
  } catch (error) {
    console.error('Error logging in as school:', error);
    throw error.response?.data || error;
  }
};