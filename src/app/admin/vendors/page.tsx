'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, Clock, Store, MapPin, Globe, Phone } from 'lucide-react';
import adminApi from '@/services/adminApi';
import { DataTable, StatCard, StatusBadge } from '@/components/admin';
import type { Column } from '@/components/admin';

type ViewMode = 'all' | 'pending';

export default function AdminVendorsPage() {
  const [vendors, setVendors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [rejectReason, setRejectReason] = useState('');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [actioningId, setActioningId] = useState<string | null>(null);

  const fetchVendors = useCallback(async () => {
    setLoading(true);
    try {
      if (viewMode === 'pending') {
        const data = await adminApi.getPendingVendors();
        const vendorList = Array.isArray(data) ? data : data?.vendors ?? [];
        setVendors(vendorList);
        setTotalPages(1);
        setTotal(vendorList.length);
      } else {
        const data = await adminApi.getVendors(page, 20, statusFilter !== 'all' ? statusFilter : undefined);
        setVendors(data.vendors || []);
        setTotalPages(data.pagination?.pages || 1);
        setTotal(data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('Failed to fetch vendors', error);
    } finally {
      setLoading(false);
    }
  }, [page, viewMode, statusFilter]);

  useEffect(() => { fetchVendors(); }, [fetchVendors]);

  const handleApprove = async (vendorId: string) => {
    setActioningId(vendorId);
    try {
      await adminApi.approveVendor(vendorId);
      if (viewMode === 'pending') {
        setVendors((prev) => prev.filter((v) => v._id !== vendorId));
      } else {
        fetchVendors();
      }
    } catch (error) {
      console.error('Failed to approve vendor', error);
    } finally {
      setActioningId(null);
    }
  };

  const handleReject = async (vendorId: string) => {
    if (!rejectReason.trim()) return;
    setActioningId(vendorId);
    try {
      await adminApi.rejectVendor(vendorId, rejectReason);
      if (viewMode === 'pending') {
        setVendors((prev) => prev.filter((v) => v._id !== vendorId));
      } else {
        fetchVendors();
      }
      setRejectingId(null);
      setRejectReason('');
    } catch (error) {
      console.error('Failed to reject vendor', error);
    } finally {
      setActioningId(null);
    }
  };

  const pendingCount = vendors.filter((v) => !v.vendorProfile?.isApproved).length;
  const approvedCount = vendors.filter((v) => v.vendorProfile?.isApproved).length;

  const columns: Column<any>[] = [
    {
      key: 'vendor',
      label: 'Vendor',
      render: (item) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-100 to-purple-200 flex items-center justify-center text-purple-600 font-bold text-sm shrink-0">
            {(item.firstName?.[0] || '').toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900">{item.firstName} {item.lastName}</p>
            <p className="text-xs text-gray-400 truncate">{item.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'business',
      label: 'Business',
      render: (item) => (
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">{item.vendorProfile?.businessName || 'N/A'}</p>
          {item.vendorProfile?.businessAddress && (
            <p className="text-xs text-gray-400 flex items-center gap-1 truncate">
              <MapPin className="w-3 h-3 shrink-0" />
              {typeof item.vendorProfile.businessAddress === 'string'
                ? item.vendorProfile.businessAddress
                : [item.vendorProfile.businessAddress.street, item.vendorProfile.businessAddress.city, item.vendorProfile.businessAddress.state, item.vendorProfile.businessAddress.country].filter(Boolean).join(', ')}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'contact',
      label: 'Contact',
      render: (item) => (
        <div className="text-xs text-gray-500 space-y-0.5">
          {item.vendorProfile?.phoneNumber && (
            <p className="flex items-center gap-1"><Phone className="w-3 h-3" /> {item.vendorProfile.phoneNumber}</p>
          )}
          {item.vendorProfile?.website && (
            <p className="flex items-center gap-1"><Globe className="w-3 h-3" /> {item.vendorProfile.website}</p>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (item) => (
        <StatusBadge status={item.vendorProfile?.isApproved ? 'approved' : 'pending'} />
      ),
    },
    {
      key: 'joined',
      label: 'Applied',
      render: (item) => (
        <span className="text-sm text-gray-500">{new Date(item.createdAt).toLocaleDateString()}</span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (item) => (
        <div className="flex items-center gap-1.5">
          {!item.vendorProfile?.isApproved && (
            <>
              <button
                onClick={() => handleApprove(item._id)}
                disabled={actioningId === item._id}
                className="flex items-center gap-1 text-xs px-2.5 py-1.5 bg-emerald-50 text-emerald-700 rounded-md font-medium hover:bg-emerald-100 transition disabled:opacity-50"
              >
                <CheckCircle className="w-3.5 h-3.5" /> Approve
              </button>
              <button
                onClick={() => setRejectingId(rejectingId === item._id ? null : item._id)}
                disabled={actioningId === item._id}
                className="flex items-center gap-1 text-xs px-2.5 py-1.5 text-red-600 rounded-md font-medium hover:bg-red-50 transition disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" /> Reject
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Vendor Management</h1>
          <p className="text-gray-500 mt-1 text-sm">Review and manage vendor applications</p>
        </div>
        <div className="flex bg-gray-100 rounded-lg p-0.5">
          <button
            onClick={() => { setViewMode('all'); setPage(1); }}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition ${
              viewMode === 'all' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            All Vendors
          </button>
          <button
            onClick={() => { setViewMode('pending'); setPage(1); }}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition ${
              viewMode === 'pending' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Pending
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Total Vendors" value={total} icon={Store} color="bg-purple-500" delay={0} />
        <StatCard label="Approved" value={approvedCount} icon={CheckCircle} color="bg-emerald-500" delay={1} />
        <StatCard label="Pending" value={pendingCount} icon={Clock} color="bg-amber-500" delay={2} />
      </div>

      <DataTable
        columns={columns}
        data={vendors}
        loading={loading}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        emptyMessage={viewMode === 'pending' ? 'No pending vendor applications' : 'No vendors found'}
        rowKey={(item) => item._id}
        actions={
          viewMode === 'all' ? (
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40"
            >
              <option value="all">All Statuses</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
            </select>
          ) : undefined
        }
      />

      {/* Reject Modal */}
      <AnimatePresence>
        {rejectingId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => { setRejectingId(null); setRejectReason(''); }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl shadow-xl max-w-md w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Reject Vendor</h3>
              <p className="text-sm text-gray-500 mb-4">Provide a reason for the rejection.</p>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Reason for rejection..."
                className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-300 resize-none"
                rows={4}
                autoFocus
              />
              <div className="flex justify-end gap-2 mt-4">
                <button
                  onClick={() => { setRejectingId(null); setRejectReason(''); }}
                  className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleReject(rejectingId)}
                  disabled={!rejectReason.trim() || actioningId === rejectingId}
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
