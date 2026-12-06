'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, CheckCircle, XCircle, Clock, Banknote } from 'lucide-react';
import adminApi from '@/services/adminApi';
import { DataTable, StatCard, StatusBadge } from '@/components/admin';
import type { Column } from '@/components/admin';
import { useCurrency } from '@/contexts/CurrencyContext';

export default function AdminReturnsPage() {
  const { formatPrice } = useCurrency();
  const [returns, setReturns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState('');

  const fetchReturns = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.getReturns(page, 20, statusFilter || undefined);
      setReturns(data.returns || []);
      setTotalPages(data.pagination?.pages || 1);
      setTotal(data.pagination?.total || 0);
    } catch (error) {
      console.error('Failed to fetch returns', error);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => { fetchReturns(); }, [fetchReturns]);

  const handleUpdateStatus = async (id: string, status: string, note?: string) => {
    setActioningId(id);
    try {
      await adminApi.updateReturnStatus(id, status, note);
      setRejectingId(null);
      setRejectNote('');
      fetchReturns();
    } catch (error) {
      console.error('Failed to update return', error);
    } finally {
      setActioningId(null);
    }
  };

  const statusCounts = returns.reduce((acc: any, r: any) => {
    acc[r.status] = (acc[r.status] || 0) + 1;
    return acc;
  }, {});

  const columns: Column<any>[] = [
    {
      key: 'returnNumber',
      label: 'Return #',
      render: (item) => (
        <div>
          <p className="text-sm font-medium text-gray-900 font-mono">{item.returnNumber}</p>
          <p className="text-xs text-gray-400">Order: {item.orderNumber}</p>
        </div>
      ),
    },
    {
      key: 'items',
      label: 'Items',
      render: (item) => (
        <div className="space-y-0.5 max-w-[200px]">
          {(item.items || []).slice(0, 2).map((itm: any, i: number) => (
            <p key={i} className="text-xs text-gray-600 truncate">
              {itm.productName} x{itm.quantity}
            </p>
          ))}
          {(item.items || []).length > 2 && (
            <p className="text-xs text-gray-400">+{item.items.length - 2} more</p>
          )}
        </div>
      ),
    },
    {
      key: 'reason',
      label: 'Reason',
      render: (item) => (
        <div className="max-w-[150px]">
          <p className="text-sm text-gray-700 capitalize">{item.reason?.replace(/_/g, ' ')}</p>
          {item.reasonDetail && (
            <p className="text-xs text-gray-400 truncate">{item.reasonDetail}</p>
          )}
        </div>
      ),
    },
    {
      key: 'refundAmount',
      label: 'Refund',
      render: (item) => (
        <span className="text-sm font-semibold text-gray-900 tabular-nums">
          {formatPrice(item.refundAmount || 0)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (item) => <StatusBadge status={item.status} />,
    },
    {
      key: 'date',
      label: 'Date',
      render: (item) => (
        <span className="text-sm text-gray-500">{new Date(item.createdAt).toLocaleDateString()}</span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (item) => (
        <div className="flex items-center gap-1.5">
          {item.status === 'pending' && (
            <>
              <button
                onClick={() => handleUpdateStatus(item._id, 'approved')}
                disabled={actioningId === item._id}
                className="flex items-center gap-1 text-xs px-2.5 py-1.5 bg-emerald-50 text-emerald-700 rounded-md font-medium hover:bg-emerald-100 transition disabled:opacity-50"
              >
                <CheckCircle className="w-3.5 h-3.5" /> Approve
              </button>
              <button
                onClick={() => setRejectingId(item._id)}
                disabled={actioningId === item._id}
                className="flex items-center gap-1 text-xs px-2.5 py-1.5 text-red-600 rounded-md font-medium hover:bg-red-50 transition disabled:opacity-50"
              >
                <XCircle className="w-3.5 h-3.5" /> Reject
              </button>
            </>
          )}
          {item.status === 'approved' && (
            <button
              onClick={() => handleUpdateStatus(item._id, 'refunded')}
              disabled={actioningId === item._id}
              className="flex items-center gap-1 text-xs px-2.5 py-1.5 bg-blue-50 text-blue-700 rounded-md font-medium hover:bg-blue-100 transition disabled:opacity-50"
            >
              <Banknote className="w-3.5 h-3.5" /> Refund
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Return Requests</h1>
        <p className="text-gray-500 mt-1 text-sm">Manage customer return and refund requests</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total Returns" value={total} icon={RotateCcw} color="bg-indigo-500" delay={0} />
        <StatCard label="Pending" value={statusCounts.pending || 0} icon={Clock} color="bg-amber-500" delay={1} />
        <StatCard label="Approved" value={statusCounts.approved || 0} icon={CheckCircle} color="bg-blue-500" delay={2} />
        <StatCard label="Refunded" value={statusCounts.refunded || 0} icon={Banknote} color="bg-emerald-500" delay={3} />
      </div>

      <DataTable
        columns={columns}
        data={returns}
        loading={loading}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        emptyMessage="No return requests"
        rowKey={(item) => item._id}
        actions={
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="refunded">Refunded</option>
          </select>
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
            onClick={() => { setRejectingId(null); setRejectNote(''); }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl shadow-xl max-w-md w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Reject Return</h3>
              <p className="text-sm text-gray-500 mb-4">Provide a reason for rejecting this return.</p>
              <textarea
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="Reason for rejection..."
                className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-300 resize-none"
                rows={3}
                autoFocus
              />
              <div className="flex justify-end gap-2 mt-4">
                <button onClick={() => { setRejectingId(null); setRejectNote(''); }} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg transition">
                  Cancel
                </button>
                <button
                  onClick={() => handleUpdateStatus(rejectingId, 'rejected', rejectNote)}
                  disabled={!rejectNote.trim() || actioningId === rejectingId}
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
