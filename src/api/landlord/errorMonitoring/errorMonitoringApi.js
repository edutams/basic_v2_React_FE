import api from '@/api/landlord/landlord_api';

export const fetchErrorLogs = async (params = {}) => {
  const res = await api.get('/v1/landlord/monitoring/error-logs', { params });
  return res.data;
};

export const fetchErrorLogStatistics = async () => {
  const res = await api.get('/v1/landlord/monitoring/error-logs/statistics');
  return res.data;
};

export const fetchErrorLogSchools = async () => {
  const res = await api.get('/v1/landlord/monitoring/error-logs/schools');
  return res.data;
};

export const fetchErrorLog = async (id) => {
  const res = await api.get(`/v1/landlord/monitoring/error-logs/${id}`);
  return res.data;
};

export const resolveErrorLog = async (id) => {
  const res = await api.post(`/v1/landlord/monitoring/error-logs/${id}/resolve`);
  return res.data;
};

export const deleteErrorLog = async (id) => {
  const res = await api.delete(`/v1/landlord/monitoring/error-logs/${id}`);
  return res.data;
};

export const clearErrorLogs = async () => {
  const res = await api.delete('/v1/landlord/monitoring/error-logs');
  return res.data;
};
