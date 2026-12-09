import tenantApi from '@/api/tenant/tenant_api';

const BASE = '/notifications';

const notificationsApi = {
  list: (params = {}) => tenantApi.get(`${BASE}`, { params }),
  unreadCount: () => tenantApi.get(`${BASE}/unread_count`),
  markRead: (id) => tenantApi.post(`${BASE}/${id}/read`),
  markAllRead: () => tenantApi.post(`${BASE}/read_all`),
};

export default notificationsApi;
