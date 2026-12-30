import api from './api';

export interface ShippingAddress {
  fullName: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  phone: string;
}

export interface CreateOrderData {
  paymentMethod: string;
  shippingAddress: ShippingAddress;
  billingAddress?: ShippingAddress;
  notes?: string;
  couponCode?: string;
  pickupPointId?: string;
  pickupCity?: string;
}

export interface Order {
  _id: string;
  orderNumber: string;
  customerId: any;
  items: any[];
  subtotal: number;
  tax: number;
  taxRate: number;
  shippingCost: number;
  discount: number;
  couponCode?: string;
  total: number;
  currency: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  shippingAddress: ShippingAddress;
  billingAddress?: ShippingAddress;
  trackingNumber?: string;
  deliveryMethod?: 'address' | 'pickup';
  notes?: string;
  statusHistory: any[];
  createdAt: string;
  updatedAt: string;
  deliveredAt?: string;
}

const ordersApi = {
  /**
   * Create order from cart
   */
  async createOrder(orderData: CreateOrderData): Promise<Order> {
    const response = await api.post(`/orders`, orderData);
    return response.data;
  },

  /**
   * Get user's orders (customer or vendor)
   */
  async getOrders(params?: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<{ orders: Order[]; pagination: any }> {
    const queryParams = new URLSearchParams();

    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.status) queryParams.append('status', params.status);

    const response = await api.get(
      `/orders?${queryParams.toString()}`,
    );
    return response.data;
  },

  /**
   * Get single order
   */
  async getOrder(orderId: string): Promise<Order> {
    const response = await api.get(`/orders/${orderId}`);
    return response.data;
  },

  /**
   * Update order status (vendor only)
   */
  async updateOrderStatus(
    orderId: string,
    status: string,
    note?: string,
  ): Promise<Order> {
    const response = await api.patch(
      `/orders/${orderId}/status`,
      { status, note },
    );
    return response.data;
  },

  /**
   * Cancel order (customer only)
   */
  async cancelOrder(orderId: string, reason?: string): Promise<Order> {
    const response = await api.patch(
      `/orders/${orderId}/cancel`,
      { reason },
    );
    return response.data;
  },

  /**
   * Get order statistics (vendor only)
   */
  async getOrderStats(): Promise<any> {
    const response = await api.get(`/orders/stats`);
    return response.data;
  },
};

export default ordersApi;
