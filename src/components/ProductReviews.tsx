'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Star, ThumbsUp, Flag, BadgeCheck } from 'lucide-react';
import reviewsApi, { Review, ReviewEligibility, ReviewStats } from '@/services/reviewsApi';
import authService from '@/services/auth.service';
import { useToast } from '@/contexts/ToastContext';

type SortBy = 'recent' | 'helpful' | 'rating_high' | 'rating_low';

const PAGE_SIZE = 5;

function Stars({ value, size = 'h-4 w-4' }: { value: number; size?: string }) {
  return (
    <div className="flex" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`${size} ${i <= Math.round(value) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
        />
      ))}
    </div>
  );
}

const reviewerName = (user: any) => {
  if (!user || typeof user !== 'object') return 'Customer';
  const last = user.lastName ? ` ${String(user.lastName).charAt(0)}.` : '';
  return `${user.firstName || 'Customer'}${last}`;
};

const errorMessage = (error: any, fallback: string) => {
  const msg = error?.response?.data?.message;
  return Array.isArray(msg) ? msg[0] : msg || fallback;
};

interface ProductReviewsProps {
  productId: string;
  /** Called after a review is added or removed, so the page can refresh its rating */
  onChange?: () => void;
}

export default function ProductReviews({ productId, onChange }: ProductReviewsProps) {
  const { success, error: toastError, info } = useToast();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [sortBy, setSortBy] = useState<SortBy>('recent');
  const [loading, setLoading] = useState(true);

  const [eligibility, setEligibility] = useState<ReviewEligibility | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const data = await reviewsApi.getProductReviews(productId, page, PAGE_SIZE, sortBy);
      setReviews(data.reviews || []);
      setStats(data.stats || null);
      setPages(data.pagination?.pages || 1);
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [productId, page, sortBy]);

  const fetchEligibility = useCallback(async () => {
    if (!authService.isAuthenticated()) {
      setEligibility(null);
      return;
    }
    try {
      setEligibility(await reviewsApi.getEligibility(productId));
    } catch {
      setEligibility(null);
    }
  }, [productId]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  useEffect(() => {
    setIsLoggedIn(authService.isAuthenticated());
    const user = authService.getCurrentUser();
    setCurrentUserId(user?._id || user?.id || null);
    fetchEligibility();
  }, [fetchEligibility]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (rating < 1) return setFormError('Please choose a star rating');
    if (!title.trim()) return setFormError('Please add a title');
    if (!comment.trim()) return setFormError('Please write a few words about the product');

    setSubmitting(true);
    try {
      await reviewsApi.createReview({
        productId,
        orderId: eligibility?.orderId,
        rating,
        title: title.trim(),
        comment: comment.trim(),
      });
      success('Thank you! Your review is published.');
      setRating(0);
      setTitle('');
      setComment('');
      setPage(1);
      await Promise.all([fetchReviews(), fetchEligibility()]);
      onChange?.();
    } catch (error: any) {
      setFormError(errorMessage(error, 'Could not publish your review'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: string) => {
    try {
      await reviewsApi.deleteReview(reviewId);
      success('Your review was deleted');
      await Promise.all([fetchReviews(), fetchEligibility()]);
      onChange?.();
    } catch (error: any) {
      toastError(errorMessage(error, 'Could not delete your review'));
    }
  };

  const handleHelpful = async (reviewId: string) => {
    if (!isLoggedIn) return info('Log in to mark reviews as helpful');
    try {
      const updated = await reviewsApi.markHelpful(reviewId);
      setReviews((list) =>
        list.map((r) => (r._id === reviewId ? { ...r, helpfulCount: updated.helpfulCount } : r)),
      );
    } catch (error: any) {
      info(errorMessage(error, 'Could not record your vote'));
    }
  };

  const handleReport = async (reviewId: string) => {
    if (!isLoggedIn) return info('Log in to report a review');
    try {
      const res = await reviewsApi.report(reviewId);
      info(res?.message || 'Thanks, we will look at this review');
    } catch (error: any) {
      toastError(errorMessage(error, 'Could not report this review'));
    }
  };

  const total = stats?.totalReviews || 0;

  return (
    <section id="reviews" className="mt-16 scroll-mt-24" aria-labelledby="reviews-heading">
      <h2 id="reviews-heading" className="text-2xl font-bold text-gray-900 mb-6">
        Customer reviews
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Summary and form */}
        <div className="space-y-6">
          <div className="bg-gray-50 rounded-lg p-6">
            {total > 0 ? (
              <>
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-4xl font-bold text-gray-900">{stats!.averageRating.toFixed(1)}</span>
                  <div>
                    <Stars value={stats!.averageRating} size="h-5 w-5" />
                    <p className="text-sm text-gray-600 mt-1">
                      {total} review{total === 1 ? '' : 's'}
                    </p>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {([5, 4, 3, 2, 1] as const).map((n) => {
                    const count = stats!.distribution[n] || 0;
                    const pct = total ? Math.round((count / total) * 100) : 0;
                    return (
                      <div key={n} className="flex items-center gap-2 text-sm">
                        <span className="w-10 text-gray-600">{n} star</span>
                        <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div className="h-full bg-yellow-400" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="w-8 text-right text-gray-500">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="text-gray-600">No reviews yet.</p>
            )}
          </div>

          {/* Write a review */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            {!isLoggedIn ? (
              <p className="text-sm text-gray-600">
                <Link
                  href={`/login?redirect=${encodeURIComponent(`/product/${productId}#reviews`)}`}
                  className="text-allegro-orange font-medium hover:underline"
                >
                  Log in
                </Link>{' '}
                to review this product.
              </p>
            ) : eligibility?.canReview ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="font-semibold text-gray-900">Write a review</h3>
                <div>
                  <span className="block text-sm font-medium text-gray-700 mb-1">Your rating</span>
                  <div className="flex" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHoverRating(0)}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={rating === n}
                        aria-label={`${n} star${n === 1 ? '' : 's'}`}
                        onClick={() => setRating(n)}
                        onMouseEnter={() => setHoverRating(n)}
                        className="p-0.5"
                      >
                        <Star
                          className={`h-7 w-7 ${n <= (hoverRating || rating) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="review-title" className="block text-sm font-medium text-gray-700 mb-1">
                    Title
                  </label>
                  <input
                    id="review-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={100}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange"
                  />
                </div>
                <div>
                  <label htmlFor="review-comment" className="block text-sm font-medium text-gray-700 mb-1">
                    Your review
                  </label>
                  <textarea
                    id="review-comment"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    maxLength={2000}
                    rows={4}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange"
                  />
                </div>
                {formError && (
                  <p className="text-sm text-red-600" role="alert">
                    {formError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-allegro-orange text-white py-2.5 rounded-lg font-medium hover:bg-allegro-orange-dark disabled:opacity-50"
                >
                  {submitting ? 'Publishing…' : 'Publish review'}
                </button>
              </form>
            ) : eligibility?.reason === 'already_reviewed' ? (
              <p className="text-sm text-gray-600">You have reviewed this product. Thank you!</p>
            ) : eligibility?.reason === 'own_product' ? (
              <p className="text-sm text-gray-600">You can&apos;t review your own product.</p>
            ) : (
              <p className="text-sm text-gray-600">
                Only customers who received this product can review it. You can write a review once your order is
                delivered.
              </p>
            )}
          </div>
        </div>

        {/* List */}
        <div className="lg:col-span-2">
          {total > 1 && (
            <div className="flex justify-end mb-4">
              <label htmlFor="review-sort" className="sr-only">
                Sort reviews
              </label>
              <select
                id="review-sort"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as SortBy);
                  setPage(1);
                }}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
              >
                <option value="recent">Most recent</option>
                <option value="helpful">Most helpful</option>
                <option value="rating_high">Highest rating</option>
                <option value="rating_low">Lowest rating</option>
              </select>
            </div>
          )}

          {loading ? (
            <p className="text-gray-500">Loading reviews…</p>
          ) : reviews.length === 0 ? (
            <p className="text-gray-500">Be the first to review this product after it is delivered.</p>
          ) : (
            <ul className="divide-y divide-gray-200">
              {reviews.map((review) => {
                const authorId = typeof review.userId === 'object' ? review.userId?._id : review.userId;
                const isMine = !!currentUserId && authorId === currentUserId;
                return (
                  <li key={review._id} className="py-6 first:pt-0">
                    <div className="flex items-center gap-3 mb-2">
                      <Stars value={review.rating} />
                      <h3 className="font-semibold text-gray-900">{review.title}</h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500 mb-3">
                      <span>{reviewerName(review.userId)}</span>
                      <span>{new Date(review.createdAt).toLocaleDateString()}</span>
                      {review.isVerifiedPurchase && (
                        <span className="inline-flex items-center gap-1 text-green-700">
                          <BadgeCheck className="h-4 w-4" /> Verified purchase
                        </span>
                      )}
                    </div>
                    <p className="text-gray-700 whitespace-pre-line">{review.comment}</p>

                    {review.vendorResponse?.comment && (
                      <div className="mt-3 ml-4 pl-4 border-l-2 border-gray-200">
                        <p className="text-sm font-medium text-gray-900">Seller response</p>
                        <p className="text-sm text-gray-700 whitespace-pre-line">{review.vendorResponse.comment}</p>
                      </div>
                    )}

                    <div className="flex items-center gap-4 mt-3 text-sm">
                      {isMine ? (
                        <button
                          type="button"
                          onClick={() => handleDelete(review._id)}
                          className="text-gray-500 hover:text-red-600"
                        >
                          Delete my review
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleHelpful(review._id)}
                            className="inline-flex items-center gap-1 text-gray-500 hover:text-gray-900"
                          >
                            <ThumbsUp className="h-4 w-4" /> Helpful ({review.helpfulCount || 0})
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReport(review._id)}
                            className="inline-flex items-center gap-1 text-gray-500 hover:text-red-600"
                          >
                            <Flag className="h-4 w-4" /> Report
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {pages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-6">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 border rounded-lg text-sm disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {page} of {pages}
              </span>
              <button
                type="button"
                disabled={page >= pages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 border rounded-lg text-sm disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
