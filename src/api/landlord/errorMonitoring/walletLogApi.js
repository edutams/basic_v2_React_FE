import api from '@/api/landlord/landlord_api';

export const fetchWalletLogs = async (params = {}) => {
  const res = await api.get('/v1/landlord/monitoring/wallet-logs', { params });
  return res.data;
};

export const fetchWalletLogStatistics = async () => {
  const res = await api.get('/v1/landlord/monitoring/wallet-logs/statistics');
  return res.data;
};

export const fetchWalletLogSchools = async () => {
  const res = await api.get('/v1/landlord/monitoring/wallet-logs/schools');
  return res.data;
};

export const deleteWalletLog = async (id) => {
  const res = await api.delete(`/v1/landlord/monitoring/wallet-logs/${id}`);
  return res.data;
};

export const clearWalletLogs = async () => {
  const res = await api.delete('/v1/landlord/monitoring/wallet-logs');
  return res.data;
};
