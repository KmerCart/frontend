'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, Ticket, X, Save, Copy, Check, Percent, Banknote, Truck } from 'lucide-react';
import adminApi from '@/services/adminApi';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { useToast } from '@/contexts/ToastContext';
import { DataTable, StatCard, StatusBadge } from '@/components/admin';
import type { Column } from '@/components/admin';
import { useCurrency } from '@/contexts/CurrencyContext';

export default function AdminCouponsPage() {
  const { currency, formatPrice } = useCurrency();
  const [coupons, setCoupons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteCouponId, setDeleteCouponId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const { success: toastSuccess, error: toastError } = useToast();
  const [formData, setFormData] = useState({
    code: '', description: '', type: 'percentage', value: '',
    minimumOrderAmount: '', maximumDiscount: '', startDate: '', endDate: '',
    usageLimit: '', usageLimitPerUser: '1',
  });

  useEffect(() => { fetchCoupons(); }, []);

  const fetchCoupons = async () => {
    try {
      const data = await adminApi.getCoupons();
      setCoupons(data.coupons || data || []);
    } catch (error) {
      console.error('Failed to fetch coupons', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      const payload: any = {
        code: formData.code,
        description: formData.description,
        type: formData.type,
        value: parseFloat(formData.value),
        startDate: new Date(formData.startDate).toISOString(),
        endDate: new Date(formData.endDate).toISOString(),
        usageLimitPerUser: parseInt(formData.usageLimitPerUser) || 1,
      };
      if (formData.minimumOrderAmount) payload.minimumOrderAmount = parseFloat(formData.minimumOrderAmount);
      if (formData.maximumDiscount) payload.maximumDiscount = parseFloat(formData.maximumDiscount);
      if (formData.usageLimit) payload.usageLimit = parseInt(formData.usageLimit);

      if (editingId) {
        await adminApi.updateCoupon(editingId, payload);
        toastSuccess('Coupon updated');
      } else {
        await adminApi.createCoupon(payload);
        toastSuccess('Coupon created');
      }
      setShowForm(false);
      setEditingId(null);
      resetForm();
      fetchCoupons();
    } catch (error: any) {
      toastError(error.response?.data?.message || 'Failed to save coupon');
    }
  };

  const resetForm = () => {
    setFormData({ code: '', description: '', type: 'percentage', value: '', minimumOrderAmount: '', maximumDiscount: '', startDate: '', endDate: '', usageLimit: '', usageLimitPerUser: '1' });
  };

  const handleDelete = async () => {
    if (!deleteCouponId) return;
    try {
      setDeleteLoading(true);
      await adminApi.deleteCoupon(deleteCouponId);
      setDeleteCouponId(null);
      toastSuccess('Coupon deleted');
      fetchCoupons();
    } catch (error: any) {
      toastError(error.response?.data?.message || 'Failed to delete coupon');
    } finally {
      setDeleteLoading(false);
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const activeCoupons = coupons.filter((c) => c.isActive && new Date(c.endDate) >= new Date()).length;
  const expiredCoupons = coupons.filter((c) => new Date(c.endDate) < new Date()).length;
  const totalUsage = coupons.reduce((sum, c) => sum + (c.usedCount || 0), 0);

  const typeIcon = (type: string) => {
    switch (type) {
      case 'percentage': return <Percent className="w-3.5 h-3.5" />;
      case 'fixed': return <Banknote className="w-3.5 h-3.5" />;
      case 'free_shipping': return <Truck className="w-3.5 h-3.5" />;
      default: return <Ticket className="w-3.5 h-3.5" />;
    }
  };

  const columns: Column<any>[] = [
    {
      key: 'code',
      label: 'Coupon',
      render: (item) => (
        <div>
          <div className="flex items-center gap-2">
            <code className="text-sm font-mono font-bold text-gray-900 bg-gray-50 px-2 py-0.5 rounded">{item.code}</code>
            <button onClick={() => copyCode(item.code)} className="text-gray-400 hover:text-gray-600 transition">
              {copiedCode === item.code ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[200px]">{item.description}</p>
        </div>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      render: (item) => (
        <div className="flex items-center gap-1.5 text-sm text-gray-700">
          {typeIcon(item.type)}
          <span className="capitalize">{item.type?.replace(/_/g, ' ')}</span>
        </div>
      ),
    },
    {
      key: 'value',
      label: 'Value',
      render: (item) => (
        <span className="text-sm font-semibold text-gray-900">
          {item.type === 'percentage' ? `${item.value}%` : item.type === 'free_shipping' ? 'Free' : formatPrice(item.value || 0)}
        </span>
      ),
    },
    {
      key: 'usage',
      label: 'Usage',
      render: (item) => (
        <div>
          <span className="text-sm text-gray-700 tabular-nums">{item.usedCount || 0}</span>
          {item.usageLimit && (
            <span className="text-xs text-gray-400">/{item.usageLimit}</span>
          )}
        </div>
      ),
    },
    {
      key: 'validity',
      label: 'Validity',
      render: (item) => (
        <div className="text-xs text-gray-500">
          <p>{new Date(item.startDate).toLocaleDateString()}</p>
          <p>to {new Date(item.endDate).toLocaleDateString()}</p>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (item) => {
        const isExpired = new Date(item.endDate) < new Date();
        const status = isExpired ? 'expired' : item.isActive ? 'active' : 'inactive';
        return <StatusBadge status={status} colorMap={{ expired: 'bg-gray-50 text-gray-600 ring-gray-200' }} />;
      },
    },
    {
      key: 'actions',
      label: '',
      render: (item) => (
        <button
          onClick={() => setDeleteCouponId(item._id)}
          className="p-1.5 text-gray-400 hover:text-red-500 rounded-md hover:bg-red-50 transition"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Coupon Management</h1>
          <p className="text-gray-500 mt-1 text-sm">Create and manage discount coupons</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditingId(null); resetForm(); }}
          className="flex items-center gap-2 px-4 py-2 bg-allegro-orange text-white rounded-lg hover:bg-green-700 transition text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Create Coupon
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total Coupons" value={coupons.length} icon={Ticket} color="bg-purple-500" delay={0} />
        <StatCard label="Active" value={activeCoupons} icon={Check} color="bg-emerald-500" delay={1} />
        <StatCard label="Expired" value={expiredCoupons} icon={X} color="bg-gray-500" delay={2} />
        <StatCard label="Total Uses" value={totalUsage} icon={Copy} color="bg-blue-500" delay={3} />
      </div>

      {/* Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="bg-white rounded-xl border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900">{editingId ? 'Edit Coupon' : 'New Coupon'}</h3>
                <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 transition">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Code *</label>
                  <input type="text" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40 transition" placeholder="SUMMER2026" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
                  <select value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40 transition">
                    <option value="percentage">Percentage</option>
                    <option value="fixed">Fixed Amount</option>
                    <option value="free_shipping">Free Shipping</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Value *</label>
                  <input type="number" value={formData.value} onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40 transition"
                    placeholder={formData.type === 'percentage' ? '20' : '5000'} />
                </div>
                <div className="md:col-span-2 lg:col-span-3">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                  <input type="text" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40 transition" placeholder="20% off summer sale" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Min Order ({currency.symbol})</label>
                  <input type="number" value={formData.minimumOrderAmount} onChange={(e) => setFormData({ ...formData, minimumOrderAmount: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40 transition" placeholder="Optional" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Date *</label>
                  <input type="date" value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40 transition" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Date *</label>
                  <input type="date" value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40 transition" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Usage Limit</label>
                  <input type="number" value={formData.usageLimit} onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40 transition" placeholder="Unlimited" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Per User Limit</label>
                  <input type="number" value={formData.usageLimitPerUser} onChange={(e) => setFormData({ ...formData, usageLimitPerUser: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40 transition" placeholder="1" />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition">Cancel</button>
                <button onClick={handleSubmit} disabled={!formData.code || !formData.value || !formData.startDate || !formData.endDate}
                  className="flex items-center gap-1.5 px-4 py-2 text-sm bg-allegro-orange text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition font-medium">
                  <Save className="w-4 h-4" /> {editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <DataTable
        columns={columns}
        data={coupons}
        loading={loading}
        emptyMessage="No coupons yet"
        rowKey={(item) => item._id}
      />

      <ConfirmModal
        open={!!deleteCouponId}
        onClose={() => setDeleteCouponId(null)}
        onConfirm={handleDelete}
        title="Delete coupon"
        message="Are you sure you want to delete this coupon? This cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        loading={deleteLoading}
      />
    </div>
  );
}
