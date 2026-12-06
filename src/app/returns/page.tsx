'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '@/services/api';
import authService from '@/services/auth.service';
import { useCurrency } from '@/contexts/CurrencyContext';

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-blue-100 text-blue-700',
  rejected: 'bg-red-100 text-red-700',
  shipped: 'bg-purple-100 text-purple-700',
  received: 'bg-indigo-100 text-indigo-700',
  refunded: 'bg-green-100 text-green-700',
  closed: 'bg-gray-100 text-gray-700',
};

export default function ReturnsPage() {
  const { formatPrice } = useCurrency();
  const router = useRouter();
  const [returns, setReturns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    if (!authService.isAuthenticated()) { router.push('/login'); return; }
    fetchReturns();
  }, [page]);

  const fetchReturns = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/returns/my?page=${page}&limit=10`);
      setReturns(res.data.returns || []);
      setTotalPages(res.data.pagination?.pages || 1);
    } catch (error) {
      console.error('Failed to fetch returns', error);
    } finally {
      setLoading(false);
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
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Returns</h1>

      {returns.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <RotateCcw className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-700">No return requests</h3>
          <p className="text-gray-500 mt-1">You haven&apos;t made any return requests yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {returns.map((ret) => (
            <div key={ret._id} className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="font-semibold text-gray-900">{ret.returnNumber}</h3>
                    <span className={`text-xs px-2 py-1 rounded-full capitalize ${statusColors[ret.status] || 'bg-gray-100 text-gray-700'}`}>
                      {ret.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">Order: {ret.orderNumber}</p>
                  <p className="text-sm text-gray-500">Reason: <span className="capitalize">{ret.reason?.replace('_', ' ')}</span></p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">{formatPrice(ret.refundAmount)}</p>
                  <p className="text-xs text-gray-400">{new Date(ret.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="border-t border-gray-100 pt-3 space-y-1">
                {ret.items?.map((item: any, i: number) => (
                  <div key={i} className="flex items-center gap-3 text-sm">
                    {item.image && <img src={item.image} alt="" className="w-8 h-8 rounded object-cover" />}
                    <span className="text-gray-700">{item.productName} x{item.quantity}</span>
                    <span className="text-gray-500 ml-auto">{formatPrice(item.price)}</span>
                  </div>
                ))}
              </div>
              {ret.adminNote && (
                <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600"><span className="font-medium">Note:</span> {ret.adminNote}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-6">
          <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1} className="flex items-center gap-1 text-sm text-gray-600 disabled:opacity-50">
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>
          <span className="text-sm text-gray-500">Page {page} of {totalPages}</span>
          <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page === totalPages} className="flex items-center gap-1 text-sm text-gray-600 disabled:opacity-50">
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
