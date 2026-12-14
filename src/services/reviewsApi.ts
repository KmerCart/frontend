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
  helpfulCount?: number;
  vendorResponse?: { comment: string; respondedAt: string };
  createdAt: string;
}

export interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
  verifiedPurchases: number;
}

export interface ReviewEligibility {
  canReview: boolean;
  reason?: 'already_reviewed' | 'own_product' | 'not_delivered';
  orderId?: string;
  review?: Review;
}

const reviewsApi = {
  async getProductReviews(
    productId: string,
    page = 1,
    limit = 10,
    sortBy: 'recent' | 'helpful' | 'rating_high' | 'rating_low' = 'recent',
  ): Promise<{ reviews: Review[]; stats: ReviewStats; pagination: { total: number; page: number; limit: number; pages: number } }> {
    const response = await api.get(`/reviews/product/${productId}`, { params: { page, limit, sortBy } });
    return response.data;
  },

  async getEligibility(productId: string): Promise<ReviewEligibility> {
    const response = await api.get(`/reviews/product/${productId}/eligibility`);
    return response.data;
  },

  async markHelpful(reviewId: string) {
    const response = await api.post(`/reviews/${reviewId}/helpful`);
    return response.data;
  },

  async report(reviewId: string) {
    const response = await api.post(`/reviews/${reviewId}/report`);
    return response.data;
  },

  async createReview(data: {
    productId: string;
    orderId?: string;
    rating: number;
    title: string;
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
