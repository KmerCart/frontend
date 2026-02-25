import api from './api';

export interface Notification {
  _id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: any;
  isRead: boolean;
  createdAt: string;
}

const notificationsApi = {
  async getNotifications(page = 1, limit = 20, unreadOnly = false) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (unreadOnly) params.append('unreadOnly', 'true');
    const response = await api.get(`/notifications?${params}`);
    return response.data;
  },

  async getUnreadCount() {
    const response = await api.get('/notifications?unreadOnly=true&limit=1');
    return response.data.pagination?.total || 0;
  },

  async markAsRead(notificationId: string) {
    const response = await api.patch(`/notifications/${notificationId}/read`);
    return response.data;
  },

  async markAllAsRead() {
    const response = await api.patch('/notifications/read-all');
    return response.data;
  },

  async deleteNotification(notificationId: string) {
    const response = await api.delete(`/notifications/${notificationId}`);
    return response.data;
  },
};

export default notificationsApi;
