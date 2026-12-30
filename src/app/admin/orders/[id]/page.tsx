'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import authService from '@/services/auth.service';
import adminApi from '@/services/adminApi';
import Toast from '@/components/Toast';
import OrderDeliveryTracking from '@/components/OrderDeliveryTracking';
import { StatusBadge } from '@/components/admin';
import { useCurrency } from '@/contexts/CurrencyContext';

const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

export default function AdminOrderDetailPage() {
  const { formatPrice } = useCurrency();
  const router = useRouter();
  const params = useParams();
  const orderId = params.id as string;

  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [toast, setToast] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');

  useEffect(() => {
    const user = authService.getCurrentUser();
    if (!user || user.role !== 'admin') {
      router.push('/');
      return;
    }
    fetchOrder();
  }, [router, orderId]);

  async function fetchOrder() {
    try {
      setLoading(true);
      const data = await adminApi.getOrder(orderId);
      setOrder(data);
      setNewStatus(data?.status || '');
      setTrackingNumber(data?.trackingNumber || '');
    } catch (error: any) {
      console.error('Failed to fetch order', error);
      setToast(error.response?.data?.message || 'Failed to load order');
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateStatus() {
    if (!newStatus || newStatus === order?.status) return;
    try {
      setUpdating(true);
      const updated = await adminApi.updateOrderStatus(
        orderId,
        newStatus,
        statusNote || undefined,
        trackingNumber || undefined,
      );
      setOrder(updated);
      setToast('Order status updated successfully');
      setStatusNote('');
    } catch (error: any) {
      setToast(error.response?.data?.message || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const normalizeImage = (url?: string) => {
    if (!url) return '/placeholder.png';
    if (url.startsWith('http')) return url;
    const base = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3001';
    return `${base}${url.startsWith('/') ? url : `/${url}`}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">Loading order...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Order Not Found</h1>
          <Link href="/admin/orders" className="inline-block bg-allegro-orange text-white px-8 py-3 rounded-lg font-medium hover:bg-green-700">
            Back to Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link href="/admin/orders" className="inline-flex items-center text-allegro-orange hover:text-green-700 mb-6">
          ← Back to Orders
        </Link>

        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Order #{order.orderNumber}</h1>
              <p className="text-gray-600">Placed on {formatDate(order.createdAt)}</p>
              {order.customerId && (
                <p className="text-sm text-gray-500 mt-1">
                  Customer: {order.customerId.firstName} {order.customerId.lastName} ({order.customerId.email})
                </p>
              )}
            </div>
            <StatusBadge status={order.status} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <OrderDeliveryTracking key={order.status} orderId={orderId} viewer="admin" onOrderChange={fetchOrder} />
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Order Items</h2>
              <div className="space-y-4">
                {order.items?.map((item: any, index: number) => (
                  <div key={index} className="flex gap-4 pb-4 border-b last:border-b-0">
                    <img
                      src={normalizeImage(item.image || item.productId?.mainImage || item.productId?.images?.[0])}
                      alt={item.name || 'Product'}
                      className="w-20 h-20 object-cover rounded-lg"
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">{item.name || item.productId?.name}</h3>
                      <p className="text-sm text-gray-600">Qty: {item.quantity} × {formatPrice(item.price || 0)}</p>
                    </div>
                    <div className="text-right font-semibold text-gray-900">{formatPrice(item.total || item.price * item.quantity)}</div>
                  </div>
                ))}
              </div>
            </motion.div>

            {order.statusHistory?.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold mb-4">Status History</h2>
                <div className="space-y-4">
                  {order.statusHistory.map((h: any, i: number) => (
                    <div key={i} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className={`w-3 h-3 rounded-full ${i === 0 ? 'bg-allegro-orange' : 'bg-gray-300'}`} />
                        {i < order.statusHistory.length - 1 && <div className="w-0.5 h-12 bg-gray-300" />}
                      </div>
                      <div className="flex-1 pb-4">
                        <p className="font-semibold text-gray-900 capitalize">{h.status}</p>
                        <p className="text-sm text-gray-600">{formatDate(h.timestamp)}</p>
                        {h.note && <p className="text-sm text-gray-500 mt-1">{h.note}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          <div className="space-y-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Update Status</h2>
              <p className="text-sm text-gray-600 mb-3">Change order status (e.g. mark as Delivered when the order has been received by the customer).</p>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 mb-3 focus:ring-2 focus:ring-allegro-orange focus:border-transparent"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Tracking number"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 mb-3 focus:ring-2 focus:ring-allegro-orange focus:border-transparent"
              />
              <input
                type="text"
                placeholder="Optional note"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 mb-4 focus:ring-2 focus:ring-allegro-orange focus:border-transparent"
              />
              <button
                onClick={handleUpdateStatus}
                disabled={updating || newStatus === order.status}
                className="w-full bg-allegro-orange text-white py-3 rounded-lg font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {updating ? 'Updating...' : 'Update Status'}
              </button>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">Summary</h2>
              <div className="space-y-2 text-gray-600">
                <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
                <div className="flex justify-between"><span>Tax</span><span>{formatPrice(order.tax)}</span></div>
                <div className="flex justify-between"><span>Shipping</span>{order.shippingCost > 0 ? <span>{formatPrice(order.shippingCost)}</span> : <span className="text-green-600 font-medium">Free</span>}</div>
                <div className="flex justify-between font-semibold text-gray-900 border-t pt-2"><span>Total</span><span>{formatPrice(order.total)}</span></div>
              </div>
              {order.shippingAddress && (
                <div className="mt-4 pt-4 border-t">
                  <h3 className="font-medium text-gray-900 mb-2">Shipping Address</h3>
                  <p className="text-sm text-gray-600">
                    {order.shippingAddress.fullName}<br />
                    {order.shippingAddress.street && <>{order.shippingAddress.street}<br /></>}
                    {[order.shippingAddress.city, [order.shippingAddress.state, order.shippingAddress.zipCode].filter(Boolean).join(' ')]
                      .filter(Boolean)
                      .join(', ')}<br />
                    {order.shippingAddress.country}<br />
                    {order.shippingAddress.phone}
                  </p>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </div>
      <Toast message={toast} onClose={() => setToast('')} />
    </div>
  );
}
