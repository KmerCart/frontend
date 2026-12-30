import api from './api';

export interface CartItem {
  productId: {
    _id: string;
    name: string;
    price: number;
    mainImage?: string;
    images: string[];
    stock: number;
    isActive: boolean;
  };
  quantity: number;
  price: number;
  addedAt: Date;
}

export interface Cart {
  _id: string;
  userId: string;
  items: CartItem[];
  updatedAt: Date;
}

const cartApi = {
  /**
   * Get user's cart
   */
  async getCart(): Promise<Cart> {
    const response = await api.get(`/cart`);
    return response.data;
  },

  /**
   * Add item to cart
   */
  async addItem(productId: string, quantity: number = 1): Promise<Cart> {
    const response = await api.post(
      `/cart/items`,
      { productId, quantity },
    );
    return response.data;
  },

  /**
   * Update item quantity
   */
  async updateItemQuantity(productId: string, quantity: number): Promise<Cart> {
    const response = await api.put(
      `/cart/items/${productId}`,
      { quantity },
    );
    return response.data;
  },

  /**
   * Remove item from cart
   */
  async removeItem(productId: string): Promise<Cart> {
    const response = await api.delete(`/cart/items/${productId}`);
    return response.data;
  },

  /**
   * Clear cart
   */
  async clearCart(): Promise<{ message: string }> {
    const response = await api.delete(`/cart`);
    return response.data;
  },

  /**
   * Sync guest cart with user cart (on login)
   */
  async syncCart(guestItems: Array<{ productId: string; quantity: number }>): Promise<Cart> {
    const response = await api.post(
      `/cart/sync`,
      { items: guestItems },
    );
    return response.data;
  },

  /**
   * Get cart total
   */
  async getCartTotal(): Promise<{ subtotal: number; totalItems: number; items: number }> {
    const response = await api.get(`/cart/total`);
    return response.data;
  },
};

export default cartApi;
