'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Banknote, Clock, CheckCircle, XCircle, ArrowUpRight } from 'lucide-react';
import api from '@/services/api';
import authService from '@/services/auth.service';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useToast } from '@/contexts/ToastContext';

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  processing: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
  rejected: 'bg-red-100 text-red-700',
};

export default function VendorPayoutsPage() {
  const { formatPrice } = useCurrency();
  const { success: toastSuccess, error: toastError } = useToast();
  const router = useRouter();
  const [earnings, setEarnings] = useState<any>(null);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);

  const availableBalance = earnings?.availableBalance ?? earnings?.netAmount ?? 0;

  useEffect(() => {
    const user = authService.getCurrentUser();
    if (!user || user.role !== 'vendor') { router.push('/'); return; }
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Load independently so one failing request doesn't blank the whole page
      const [earningsRes, payoutsRes] = await Promise.allSettled([
        api.get('/payouts/earnings'),
        api.get('/payouts/my-payouts'),
      ]);
      if (earningsRes.status === 'fulfilled') setEarnings(earningsRes.value.data);
      else console.error('Failed to fetch earnings', earningsRes.reason);
      if (payoutsRes.status === 'fulfilled') setPayouts(payoutsRes.value.data.payouts || []);
      else console.error('Failed to fetch payout history', payoutsRes.reason);
    } finally {
      setLoading(false);
    }
  };

  // The backend always pays out the full available balance (all delivered, unpaid orders).
  const handleRequestPayout = async () => {
    if (availableBalance <= 0) return;
    setRequesting(true);
    try {
      await api.post('/payouts/request');
      toastSuccess(`Payout of ${formatPrice(availableBalance)} requested`);
      fetchData();
    } catch (error: any) {
      toastError(error.response?.data?.message || 'Failed to request payout');
    } finally {
      setRequesting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-allegro-orange"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Payouts & Earnings</h1>

      {/* Earnings Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Earnings</p>
              <p className="text-2xl font-bold text-gray-900">{formatPrice(earnings?.totalEarnings || 0)}</p>
            </div>
            <div className="bg-green-100 p-3 rounded-lg"><Banknote className="w-6 h-6 text-green-600" /></div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Paid Out</p>
              <p className="text-2xl font-bold text-gray-900">{formatPrice(earnings?.totalPaidOut || 0)}</p>
            </div>
            <div className="bg-blue-100 p-3 rounded-lg"><CheckCircle className="w-6 h-6 text-blue-600" /></div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Available Balance</p>
              <p className="text-2xl font-bold text-allegro-orange">{formatPrice(availableBalance)}</p>
            </div>
            <div className="bg-green-100 p-3 rounded-lg"><ArrowUpRight className="w-6 h-6 text-allegro-orange" /></div>
          </div>
        </motion.div>
      </div>

      {/* Request Payout */}
      <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
        <h3 className="font-semibold text-gray-900 mb-2">Request Payout</h3>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="text-sm text-gray-600 space-y-1">
            {availableBalance > 0 ? (
              <p>
                Withdraw your available balance of <span className="font-semibold text-gray-900">{formatPrice(availableBalance)}</span>{' '}
                from {earnings?.pendingOrderCount || 0} delivered order(s), after the {Math.round((earnings?.commissionRate || 0) * 100)}% platform commission.
              </p>
            ) : (
              <p>No balance available yet. Earnings become available once your orders are delivered.</p>
            )}
            {(earnings?.pendingPayoutAmount || 0) > 0 && (
              <p className="text-yellow-700">{formatPrice(earnings.pendingPayoutAmount)} already requested and awaiting processing.</p>
            )}
          </div>
          <button
            onClick={handleRequestPayout}
            disabled={requesting || availableBalance <= 0}
            className="px-6 py-2 bg-allegro-orange text-white rounded-lg hover:bg-green-700 transition disabled:opacity-50 whitespace-nowrap"
          >
            {requesting ? 'Requesting...' : `Request ${formatPrice(availableBalance)}`}
          </button>
        </div>
      </div>

      {/* Payout History */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h3 className="font-semibold text-gray-900">Payout History</h3>
        </div>
        {payouts.length === 0 ? (
          <div className="p-12 text-center">
            <Banknote className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No payout requests yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payouts.map((payout) => (
                  <tr key={payout._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm text-gray-500">{new Date(payout.createdAt).toLocaleDateString()}</td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{formatPrice(payout.amount)}</td>
                    <td className="px-6 py-4">
                      <span className={`text-xs px-2 py-1 rounded-full capitalize ${statusColors[payout.status] || 'bg-gray-100 text-gray-700'}`}>
                        {payout.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">{payout.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
