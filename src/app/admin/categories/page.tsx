'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, FolderTree, X, Save, RefreshCw, ChevronDown, ChevronRight, ShoppingBag, Package } from 'lucide-react';
import adminApi from '@/services/adminApi';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { useToast } from '@/contexts/ToastContext';
import { StatCard } from '@/components/admin';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '', parentId: '', image: '', icon: '' });
  const [deactivateCategoryId, setDeactivateCategoryId] = useState<string | null>(null);
  const [deactivateLoading, setDeactivateLoading] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const [syncing, setSyncing] = useState(false);
  const { success: toastSuccess, error: toastError } = useToast();

  useEffect(() => { fetchCategories(); }, []);

  const fetchCategories = async () => {
    try {
      const data = await adminApi.getCategories();
      setCategories(data || []);
      const roots = (data || []).filter((c: any) => !c.parentId);
      setExpandedCategories(new Set(roots.map((r: any) => r._id)));
    } catch (error) {
      console.error('Failed to fetch categories', error);
    } finally {
      setLoading(false);
    }
  };

  const syncCounts = async () => {
    setSyncing(true);
    try {
      await adminApi.syncProductCounts();
      toastSuccess('Product counts synced');
      fetchCategories();
    } catch (error) {
      console.error('Failed to sync counts', error);
      toastError('Failed to sync product counts');
    } finally {
      setSyncing(false);
    }
  };

  const handleSubmit = async () => {
    try {
      const payload = { ...formData, parentId: formData.parentId || undefined };
      if (editingId) {
        await adminApi.updateCategory(editingId, payload);
        toastSuccess('Category updated');
      } else {
        await adminApi.createCategory(payload);
        toastSuccess('Category created');
      }
      setShowForm(false);
      setEditingId(null);
      setFormData({ name: '', description: '', parentId: '', image: '', icon: '' });
      fetchCategories();
    } catch (error: any) {
      console.error('Failed to save category', error);
      toastError(error.response?.data?.message || 'Failed to save category');
    }
  };

  const handleEdit = (cat: any) => {
    setFormData({
      name: cat.name,
      description: cat.description || '',
      parentId: cat.parentId?._id || cat.parentId || '',
      image: cat.image || '',
      icon: cat.icon || '',
    });
    setEditingId(cat._id);
    setShowForm(true);
  };

  const handleDeactivate = async () => {
    if (!deactivateCategoryId) return;
    try {
      setDeactivateLoading(true);
      await adminApi.deleteCategory(deactivateCategoryId);
      setDeactivateCategoryId(null);
      toastSuccess('Category deactivated');
      fetchCategories();
    } catch (error: any) {
      console.error('Failed to delete category', error);
      toastError(error.response?.data?.message || 'Failed to deactivate category');
    } finally {
      setDeactivateLoading(false);
    }
  };

  const toggleExpanded = (id: string) => {
    setExpandedCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const rootCategories = categories.filter((c) => !c.parentId);
  const getChildren = (parentId: string) =>
    categories.filter((c) => (c.parentId?._id || c.parentId) === parentId);

  const totalProducts = categories.reduce((sum, c) => sum + (c.productCount || 0), 0);
  const activeCategories = categories.filter((c) => c.isActive !== false).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Category Management</h1>
          <p className="text-gray-500 mt-1 text-sm">Organize your product categories</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={syncCounts}
            disabled={syncing}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} /> Sync Counts
          </button>
          <button
            onClick={() => {
              setShowForm(true);
              setEditingId(null);
              setFormData({ name: '', description: '', parentId: '', image: '', icon: '' });
            }}
            className="flex items-center gap-2 px-4 py-2 bg-allegro-orange text-white rounded-lg hover:bg-orange-600 transition text-sm font-medium"
          >
            <Plus className="w-4 h-4" /> Add Category
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Root Categories" value={rootCategories.length} icon={FolderTree} color="bg-blue-500" delay={0} />
        <StatCard label="Total Categories" value={categories.length} icon={FolderTree} color="bg-purple-500" delay={1} />
        <StatCard label="Active" value={activeCategories} icon={ShoppingBag} color="bg-emerald-500" delay={2} />
        <StatCard label="Total Products" value={totalProducts} icon={Package} color="bg-orange-500" delay={3} />
      </div>

      {/* Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-white rounded-xl border border-gray-100 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900">{editingId ? 'Edit Category' : 'New Category'}</h3>
                <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600 transition">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40 focus:border-allegro-orange transition"
                    placeholder="Category name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Parent Category</label>
                  <select
                    value={formData.parentId}
                    onChange={(e) => setFormData({ ...formData, parentId: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40 focus:border-allegro-orange transition"
                  >
                    <option value="">None (Root Category)</option>
                    {rootCategories.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Icon (emoji)</label>
                  <input
                    type="text"
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40 focus:border-allegro-orange transition"
                    placeholder="e.g. 📱"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
                  <input
                    type="text"
                    value={formData.image}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40 focus:border-allegro-orange transition"
                    placeholder="https://..."
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40 focus:border-allegro-orange transition resize-none"
                    rows={2}
                    placeholder="Optional description"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-4">
                <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition">
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={!formData.name.trim()}
                  className="flex items-center gap-1.5 px-4 py-2 text-sm bg-allegro-orange text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 transition font-medium"
                >
                  <Save className="w-4 h-4" /> {editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Category Tree */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 bg-gray-50/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Category Tree</span>
            <span className="text-xs text-gray-400">{rootCategories.length} root categories</span>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-gray-200 border-t-allegro-orange"></div>
            <p className="text-sm text-gray-400">Loading categories...</p>
          </div>
        ) : rootCategories.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <FolderTree className="w-10 h-10 text-gray-300" />
            <p className="text-gray-400 text-sm">No categories yet</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {rootCategories.map((cat) => {
              const children = getChildren(cat._id);
              const isExpanded = expandedCategories.has(cat._id);
              const totalSubProducts = children.reduce((sum: number, c: any) => sum + (c.productCount || 0), 0);

              return (
                <div key={cat._id}>
                  <div className="flex items-center justify-between px-5 py-3 hover:bg-gray-50/50 transition group">
                    <div className="flex items-center gap-3 min-w-0">
                      {children.length > 0 ? (
                        <button onClick={() => toggleExpanded(cat._id)} className="p-0.5 text-gray-400 hover:text-gray-600 transition">
                          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        </button>
                      ) : (
                        <div className="w-5" />
                      )}
                      <span className="text-lg">{cat.icon || '📁'}</span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-900">{cat.name}</span>
                          {!cat.isActive && (
                            <span className="text-[10px] px-1.5 py-0.5 bg-red-50 text-red-600 rounded font-medium">Inactive</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-gray-400">
                          <span>{cat.productCount || 0} products</span>
                          {children.length > 0 && <span>{children.length} subcategories</span>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                      <button onClick={() => handleEdit(cat)} className="p-1.5 text-gray-400 hover:text-allegro-orange rounded-md hover:bg-orange-50 transition">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => setDeactivateCategoryId(cat._id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded-md hover:bg-red-50 transition">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <AnimatePresence>
                    {isExpanded && children.length > 0 && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden bg-gray-50/30"
                      >
                        {children.map((child) => (
                          <div key={child._id} className="flex items-center justify-between pl-14 pr-5 py-2.5 hover:bg-gray-50 transition group">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-5 border-l-2 border-b-2 border-gray-200 h-3 rounded-bl" />
                              <span className="text-sm text-gray-700">{child.name}</span>
                              {!child.isActive && (
                                <span className="text-[10px] px-1.5 py-0.5 bg-red-50 text-red-600 rounded font-medium">Inactive</span>
                              )}
                              <span className="text-xs text-gray-400">{child.productCount || 0} products</span>
                            </div>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                              <button onClick={() => handleEdit(child)} className="p-1 text-gray-400 hover:text-allegro-orange rounded hover:bg-orange-50 transition">
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button onClick={() => setDeactivateCategoryId(child._id)} className="p-1 text-gray-400 hover:text-red-500 rounded hover:bg-red-50 transition">
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmModal
        open={!!deactivateCategoryId}
        onClose={() => setDeactivateCategoryId(null)}
        onConfirm={handleDeactivate}
        title="Deactivate category"
        message="Are you sure you want to deactivate this category? It will no longer be available for selection."
        confirmLabel="Deactivate"
        cancelLabel="Cancel"
        variant="warning"
        loading={deactivateLoading}
      />
    </div>
  );
}
