'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { Star, StarOff, RefreshCw, Package } from 'lucide-react';
import adminApi from '@/services/adminApi';
import { DataTable, StatusBadge } from '@/components/admin';
import type { Column } from '@/components/admin';
import { useCurrency } from '@/contexts/CurrencyContext';

export default function AdminProductsPage() {
  const { formatPrice } = useCurrency();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [featuredFilter, setFeaturedFilter] = useState<string>('');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const featured = featuredFilter === 'true' ? true : featuredFilter === 'false' ? false : undefined;
      const data = await adminApi.getProducts(page, 20, search || undefined, featured);
      setProducts(data.products || []);
      setTotalPages(data.pagination?.pages || 1);
      setTotal(data.pagination?.total || 0);
    } catch (error) {
      console.error('Failed to fetch products', error);
    } finally {
      setLoading(false);
    }
  }, [page, search, featuredFilter]);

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
      render: (item) => (
        <StatusBadge status={item.isActive ? 'active' : 'inactive'} />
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
        emptyMessage="No products found"
        rowKey={(item) => item._id}
        actions={
          <select
            value={featuredFilter}
            onChange={(e) => { setFeaturedFilter(e.target.value); setPage(1); }}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40"
          >
            <option value="">All Products</option>
            <option value="true">Featured Only</option>
            <option value="false">Not Featured</option>
          </select>
        }
      />
    </div>
  );
}
