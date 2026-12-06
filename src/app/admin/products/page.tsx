'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, StarOff, RefreshCw, Package, CheckCircle, XCircle, Clock } from 'lucide-react';
import adminApi from '@/services/adminApi';
import { DataTable, StatusBadge } from '@/components/admin';
import type { Column } from '@/components/admin';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useToast } from '@/contexts/ToastContext';

type ApprovalFilter = '' | 'pending' | 'approved' | 'rejected';

export default function AdminProductsPage() {
  const { formatPrice } = useCurrency();
  const { success: toastSuccess, error: toastError } = useToast();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [featuredFilter, setFeaturedFilter] = useState<string>('');
  const [approvalFilter, setApprovalFilter] = useState<ApprovalFilter>('');
  const [pendingCount, setPendingCount] = useState(0);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<{ id: string; name: string } | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const featured = featuredFilter === 'true' ? true : featuredFilter === 'false' ? false : undefined;
      const data = await adminApi.getProducts(page, 20, search || undefined, featured, approvalFilter || undefined);
      setProducts(data.products || []);
      setTotalPages(data.pagination?.pages || 1);
      setTotal(data.pagination?.total || 0);
      setPendingCount(data.pendingCount || 0);
    } catch (error) {
      console.error('Failed to fetch products', error);
    } finally {
      setLoading(false);
    }
  }, [page, search, featuredFilter, approvalFilter]);

  const approveProduct = async (product: any) => {
    setReviewingId(product._id);
    try {
      await adminApi.approveProduct(product._id);
      toastSuccess(`"${product.name}" approved and now visible in the store`);
      fetchProducts();
    } catch (error: any) {
      toastError(error.response?.data?.message || 'Failed to approve product');
    } finally {
      setReviewingId(null);
    }
  };

  const closeRejectModal = () => {
    setRejecting(null);
    setRejectReason('');
  };

  const confirmReject = async () => {
    if (!rejecting || !rejectReason.trim()) return;
    setReviewingId(rejecting.id);
    try {
      await adminApi.rejectProduct(rejecting.id, rejectReason.trim());
      toastSuccess(`"${rejecting.name}" rejected`);
      closeRejectModal();
      fetchProducts();
    } catch (error: any) {
      toastError(error.response?.data?.message || 'Failed to reject product');
    } finally {
      setReviewingId(null);
    }
  };

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  useEffect(() => {
    const timeout = setTimeout(() => { setPage(1); }, 300);
    return () => clearTimeout(timeout);
  }, [search]);

  const toggleFeatured = async (productId: string, current: boolean) => {
    setTogglingId(productId);
    try {
      await adminApi.setProductFeatured(productId, !current);
      setProducts((prev) =>
        prev.map((p) => (p._id === productId ? { ...p, isFeatured: !current } : p))
      );
    } catch (error) {
      console.error('Failed to toggle featured', error);
    } finally {
      setTogglingId(null);
    }
  };

  const syncCounts = async () => {
    setSyncing(true);
    try {
      await adminApi.syncProductCounts();
    } catch (error) {
      console.error('Failed to sync counts', error);
    } finally {
      setSyncing(false);
    }
  };

  const columns: Column<any>[] = [
    {
      key: 'product',
      label: 'Product',
      render: (item) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          <div className="w-10 h-10 rounded-lg bg-gray-100 overflow-hidden shrink-0">
            {item.mainImage || item.images?.[0] ? (
              <Image
                src={item.mainImage || item.images[0]}
                alt={item.name}
                width={40}
                height={40}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Package className="w-4 h-4 text-gray-400" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
            <p className="text-xs text-gray-400">{item.sku || 'No SKU'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      label: 'Price',
      sortable: true,
      render: (item) => (
        <span className="text-sm font-medium text-gray-900 tabular-nums">
          {formatPrice(item.price || 0)}
        </span>
      ),
    },
    {
      key: 'stock',
      label: 'Stock',
      sortable: true,
      render: (item) => (
        <div>
          <span className={`text-sm font-medium tabular-nums ${item.stock === 0 ? 'text-red-600' : item.stock < 10 ? 'text-amber-600' : 'text-gray-900'}`}>
            {item.stock}
          </span>
          {item.stock === 0 && <p className="text-[10px] text-red-500">Out of stock</p>}
        </div>
      ),
    },
    {
      key: 'vendor',
      label: 'Vendor',
      render: (item) => (
        <span className="text-sm text-gray-600 truncate max-w-[140px] block">
          {item.vendorId?.vendorProfile?.businessName || `${item.vendorId?.firstName || ''} ${item.vendorId?.lastName || ''}`.trim() || 'Unknown'}
        </span>
      ),
    },
    {
      key: 'rating',
      label: 'Rating',
      render: (item) => (
        <div className="flex items-center gap-1">
          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
          <span className="text-sm text-gray-700">{(item.rating || 0).toFixed(1)}</span>
          <span className="text-xs text-gray-400">({item.reviewCount || 0})</span>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (item) => {
        // Products without approvalStatus predate moderation and count as approved
        if (item.approvalStatus === 'pending') return <StatusBadge status="pending" />;
        if (item.approvalStatus === 'rejected') {
          return (
            <div className="max-w-[160px]">
              <StatusBadge status="rejected" />
              {item.rejectionReason && (
                <p className="text-[11px] text-gray-400 truncate mt-0.5" title={item.rejectionReason}>
                  {item.rejectionReason}
                </p>
              )}
            </div>
          );
        }
        return <StatusBadge status={item.isActive ? 'active' : 'inactive'} />;
      },
    },
    {
      key: 'approval',
      label: 'Approval',
      render: (item) =>
        item.approvalStatus === 'pending' ? (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => approveProduct(item)}
              disabled={reviewingId === item._id}
              className="flex items-center gap-1 text-xs px-2.5 py-1.5 bg-emerald-50 text-emerald-700 rounded-md font-medium hover:bg-emerald-100 transition disabled:opacity-50"
            >
              <CheckCircle className="w-3.5 h-3.5" /> Approve
            </button>
            <button
              onClick={() => setRejecting({ id: item._id, name: item.name })}
              disabled={reviewingId === item._id}
              className="flex items-center gap-1 text-xs px-2.5 py-1.5 text-red-600 rounded-md font-medium hover:bg-red-50 transition disabled:opacity-50"
            >
              <XCircle className="w-3.5 h-3.5" /> Reject
            </button>
          </div>
        ) : (
          <span className="text-xs text-gray-400">—</span>
        ),
    },
    {
      key: 'featured',
      label: 'Featured',
      render: (item) => (
        <button
          onClick={() => toggleFeatured(item._id, item.isFeatured)}
          disabled={togglingId === item._id}
          className={`p-1.5 rounded-lg transition ${
            item.isFeatured
              ? 'text-amber-500 bg-amber-50 hover:bg-amber-100'
              : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'
          } disabled:opacity-50`}
          title={item.isFeatured ? 'Remove from featured' : 'Add to featured'}
        >
          {item.isFeatured ? <Star className="w-4 h-4 fill-current" /> : <StarOff className="w-4 h-4" />}
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-gray-500 mt-1 text-sm">Manage all products in your store</p>
        </div>
        <button
          onClick={syncCounts}
          disabled={syncing}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
          Sync Counts
        </button>
      </div>

      {pendingCount > 0 && approvalFilter !== 'pending' && (
        <div className="flex items-center justify-between gap-4 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <div className="flex items-center gap-2 text-sm text-amber-800">
            <Clock className="w-4 h-4 shrink-0" />
            <span>
              <span className="font-semibold">{pendingCount}</span> product{pendingCount === 1 ? '' : 's'} waiting for your approval.
              They stay hidden from customers until approved.
            </span>
          </div>
          <button
            onClick={() => { setApprovalFilter('pending'); setPage(1); }}
            className="shrink-0 px-3 py-1.5 bg-amber-600 text-white text-sm font-medium rounded-lg hover:bg-amber-700 transition"
          >
            Review now
          </button>
        </div>
      )}

      <DataTable
        columns={columns}
        data={products}
        loading={loading}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name, SKU, or brand..."
        emptyMessage={approvalFilter === 'pending' ? 'No products waiting for approval' : 'No products found'}
        rowKey={(item) => item._id}
        actions={
          <div className="flex items-center gap-2">
            <select
              value={approvalFilter}
              onChange={(e) => { setApprovalFilter(e.target.value as ApprovalFilter); setPage(1); }}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending Approval{pendingCount > 0 ? ` (${pendingCount})` : ''}</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <select
              value={featuredFilter}
              onChange={(e) => { setFeaturedFilter(e.target.value); setPage(1); }}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40"
            >
              <option value="">All Products</option>
              <option value="true">Featured Only</option>
              <option value="false">Not Featured</option>
            </select>
          </div>
        }
      />

      {/* Reject Modal */}
      <AnimatePresence>
        {rejecting && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={closeRejectModal}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl shadow-xl max-w-md w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Reject Product</h3>
              <p className="text-sm text-gray-500 mb-4">
                Tell the vendor why &quot;{rejecting.name}&quot; was rejected. They can edit it and resubmit.
              </p>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Photos are missing, price looks wrong..."
                maxLength={500}
                className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-300 resize-none"
                rows={3}
                autoFocus
              />
              <div className="flex justify-end gap-2 mt-4">
                <button onClick={closeRejectModal} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg transition">
                  Cancel
                </button>
                <button
                  onClick={confirmReject}
                  disabled={!rejectReason.trim() || reviewingId === rejecting.id}
                  className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 transition"
                >
                  Confirm Reject
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
