import api from './api';

const adminApi = {
  // Dashboard
  async getDashboardStats() {
    const response = await api.get('/admin/dashboard');
    return response.data;
  },

  async getAnalytics() {
    const response = await api.get('/admin/analytics');
    return response.data;
  },

  // Users
  async getUsers(page = 1, limit = 20, role?: string, search?: string) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (role) params.append('role', role);
    if (search) params.append('search', search);
    const response = await api.get(`/admin/users?${params}`);
    return response.data;
  },

  async toggleUserActive(userId: string) {
    const response = await api.patch(`/admin/users/${userId}/toggle-active`);
    return response.data;
  },

  async activateUser(userId: string) {
    const response = await api.patch(`/admin/users/${userId}/activate`);
    return response.data;
  },

  async deactivateUser(userId: string) {
    const response = await api.patch(`/admin/users/${userId}/deactivate`);
    return response.data;
  },

  // Vendors
  async getVendors(page = 1, limit = 20, status?: string) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (status) params.append('status', status);
    const response = await api.get(`/admin/vendors?${params}`);
    return response.data;
  },

  async getPendingVendors() {
    const response = await api.get('/admin/vendors/pending');
    return response.data;
  },

  async approveVendor(vendorId: string) {
    const response = await api.patch(`/admin/vendors/${vendorId}/approve`);
    return response.data;
  },

  async rejectVendor(vendorId: string, reason: string) {
    const response = await api.patch(`/admin/vendors/${vendorId}/reject`, { reason });
    return response.data;
  },

  // Products
  async getProducts(
    page = 1,
    limit = 20,
    search?: string,
    featured?: boolean,
    approvalStatus?: 'pending' | 'approved' | 'rejected',
  ) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) params.append('search', search);
    if (featured !== undefined) params.append('featured', String(featured));
    if (approvalStatus) params.append('approvalStatus', approvalStatus);
    const response = await api.get(`/admin/products?${params}`);
    return response.data;
  },

  async approveProduct(productId: string) {
    const response = await api.patch(`/admin/products/${productId}/approve`);
    return response.data;
  },

  async rejectProduct(productId: string, reason: string) {
    const response = await api.patch(`/admin/products/${productId}/reject`, { reason });
    return response.data;
  },

  async setProductFeatured(productId: string, featured: boolean) {
    const response = await api.patch(`/admin/products/${productId}/feature`, { featured });
    return response.data;
  },

  async syncProductCounts() {
    const response = await api.post('/admin/sync-product-counts');
    return response.data;
  },

  // Orders
  async getOrders(page = 1, limit = 20, status?: string) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (status) params.append('status', status);
    const response = await api.get(`/admin/orders?${params}`);
    return response.data;
  },

  async getOrder(id: string) {
    const response = await api.get(`/orders/${id}`);
    return response.data;
  },

  async updateOrderStatus(id: string, status: string, note?: string, trackingNumber?: string) {
    const response = await api.patch(`/orders/${id}/status`, { status, note, trackingNumber });
    return response.data;
  },

  // Coupons
  async getCoupons(page = 1, limit = 20) {
    const response = await api.get(`/coupons?page=${page}&limit=${limit}`);
    return response.data;
  },

  async createCoupon(data: any) {
    const response = await api.post('/coupons', data);
    return response.data;
  },

  async updateCoupon(id: string, data: any) {
    const response = await api.put(`/coupons/${id}`, data);
    return response.data;
  },

  async deleteCoupon(id: string) {
    const response = await api.delete(`/coupons/${id}`);
    return response.data;
  },

  // Returns
  async getReturns(page = 1, limit = 20, status?: string) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (status) params.append('status', status);
    const response = await api.get(`/returns/admin?${params}`);
    return response.data;
  },

  async updateReturnStatus(id: string, status: string, note?: string, refundAmount?: number) {
    const response = await api.put(`/returns/${id}/status`, { status, note, refundAmount });
    return response.data;
  },

  // Categories
  async getCategories() {
    const response = await api.get('/categories?includeInactive=true');
    return response.data;
  },

  async createCategory(data: any) {
    const response = await api.post('/categories', data);
    return response.data;
  },

  async updateCategory(id: string, data: any) {
    const response = await api.put(`/categories/${id}`, data);
    return response.data;
  },

  async deleteCategory(id: string) {
    const response = await api.delete(`/categories/${id}`);
    return response.data;
  },
};

export default adminApi;
