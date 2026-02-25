'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { MapPin, Plus, Edit2, Trash2, X, Save, Star, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import api from '@/services/api';
import authService from '@/services/auth.service';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { useToast } from '@/contexts/ToastContext';

const emptyForm = { label: '', fullName: '', street: '', city: '', state: '', zipCode: '', country: 'Cameroon', phone: '', isDefault: false };

export default function AddressesPage() {
  const router = useRouter();
  const [addresses, setAddresses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [deleteAddressId, setDeleteAddressId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const { success: toastSuccess, error: toastError } = useToast();

  useEffect(() => {
    if (!authService.isAuthenticated()) { router.push('/login'); return; }
    fetchAddresses();
  }, []);

  const fetchAddresses = async () => {
    try {
      const res = await api.get('/users/me/addresses');
      setAddresses(res.data || []);
    } catch (error) {
      console.error('Failed to fetch addresses', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      if (editingId) {
        const res = await api.put(`/users/me/addresses/${editingId}`, formData);
        setAddresses(res.data || []);
      } else {
        const res = await api.post('/users/me/addresses', formData);
        setAddresses(res.data || []);
      }
      setShowForm(false);
      setEditingId(null);
      setFormData(emptyForm);
    } catch (error) {
      console.error('Failed to save address', error);
    }
  };

  const handleEdit = (addr: any) => {
    setFormData({
      label: addr.label || '',
      fullName: addr.fullName || '',
      street: addr.street || '',
      city: addr.city || '',
      state: addr.state || '',
      zipCode: addr.zipCode || '',
      country: addr.country || 'Cameroon',
      phone: addr.phone || '',
      isDefault: addr.isDefault || false,
    });
    setEditingId(addr._id);
    setShowForm(true);
  };

  const handleDelete = async () => {
    if (!deleteAddressId) return;
    try {
      setDeleteLoading(true);
      const res = await api.delete(`/users/me/addresses/${deleteAddressId}`);
      setAddresses(res.data || []);
      setDeleteAddressId(null);
      toastSuccess('Address removed');
    } catch (error: any) {
      console.error('Failed to delete address', error);
      toastError(error.response?.data?.message || 'Failed to remove address');
    } finally {
      setDeleteLoading(false);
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
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link href="/profile" className="flex items-center gap-1 text-sm text-gray-500 hover:text-allegro-orange mb-2">
            <ArrowLeft className="w-4 h-4" /> Back to Profile
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">My Addresses</h1>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditingId(null); setFormData(emptyForm); }}
          className="flex items-center gap-2 px-4 py-2 bg-allegro-orange text-white rounded-lg hover:bg-orange-600 transition text-sm"
        >
          <Plus className="w-4 h-4" /> Add Address
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">{editingId ? 'Edit Address' : 'New Address'}</h3>
            <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Label *</label>
              <input type="text" value={formData.label} onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange" placeholder="Home, Office, etc." />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
              <input type="text" value={formData.fullName} onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Street Address *</label>
              <input type="text" value={formData.street} onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">City *</label>
              <input type="text" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">State/Region *</label>
              <input type="text" value={formData.state} onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Zip Code *</label>
              <input type="text" value={formData.zipCode} onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
              <input type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange" placeholder="+237..." />
            </div>
            <div className="md:col-span-2 flex items-center gap-2">
              <input type="checkbox" id="isDefault" checked={formData.isDefault} onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
                className="rounded border-gray-300 text-allegro-orange focus:ring-allegro-orange" />
              <label htmlFor="isDefault" className="text-sm text-gray-700">Set as default address</label>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={handleSubmit} disabled={!formData.label || !formData.fullName || !formData.street || !formData.city}
              className="flex items-center gap-1 px-4 py-2 text-sm bg-allegro-orange text-white rounded-lg hover:bg-orange-600 disabled:opacity-50">
              <Save className="w-4 h-4" /> {editingId ? 'Update' : 'Add'}
            </button>
          </div>
        </motion.div>
      )}

      {/* Address List */}
      {addresses.length === 0 && !showForm ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-700">No saved addresses</h3>
          <p className="text-gray-500 mt-1">Add an address for faster checkout</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr, i) => (
            <motion.div key={addr._id || i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="bg-white rounded-xl shadow-sm p-5 group relative">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-semibold text-gray-900">{addr.label}</span>
                    {addr.isDefault && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-allegro-orange/10 text-allegro-orange flex items-center gap-1">
                        <Star className="w-3 h-3" /> Default
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-700">{addr.fullName}</p>
                  <p className="text-sm text-gray-500">{addr.street}</p>
                  <p className="text-sm text-gray-500">{addr.city}, {addr.state} {addr.zipCode}</p>
                  <p className="text-sm text-gray-500">{addr.country}</p>
                  <p className="text-sm text-gray-500 mt-1">{addr.phone}</p>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                  <button onClick={() => handleEdit(addr)} className="p-1.5 text-gray-400 hover:text-allegro-orange rounded"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => setDeleteAddressId(addr._id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={!!deleteAddressId}
        onClose={() => setDeleteAddressId(null)}
        onConfirm={handleDelete}
        title="Remove address"
        message="Are you sure you want to remove this address?"
        confirmLabel="Remove"
        cancelLabel="Cancel"
        variant="danger"
        loading={deleteLoading}
      />
    </div>
  );
}
