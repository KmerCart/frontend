import api from './api';

export interface Review {
  _id: string;
  userId: any;
  productId: string;
  rating: number;
  title?: string;
  comment: string;
  images?: string[];
  isVerifiedPurchase?: boolean;
  createdAt: string;
}

const reviewsApi = {
  async getProductReviews(productId: string, page = 1, limit = 10) {
    const response = await api.get(`/reviews/product/${productId}?page=${page}&limit=${limit}`);
    return response.data;
  },

  async createReview(data: {
    productId: string;
    rating: number;
    title?: string;
    comment: string;
    images?: string[];
  }) {
    const response = await api.post('/reviews', data);
    return response.data;
  },

  async updateReview(reviewId: string, data: { rating?: number; title?: string; comment?: string }) {
    const response = await api.put(`/reviews/${reviewId}`, data);
    return response.data;
  },

  async deleteReview(reviewId: string) {
    const response = await api.delete(`/reviews/${reviewId}`);
    return response.data;
  },
};

export default reviewsApi;
