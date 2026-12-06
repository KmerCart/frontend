'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Eye, Package, Banknote, Clock, TruckIcon, CheckCircle } from 'lucide-react';
import adminApi from '@/services/adminApi';
import { DataTable, StatCard, StatusBadge } from '@/components/admin';
import type { Column } from '@/components/admin';
import { useCurrency } from '@/contexts/CurrencyContext';

export default function AdminOrdersPage() {
  const { formatPrice } = useCurrency();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.getOrders(page, 20, statusFilter || undefined);
      setOrders(data.orders || []);
      setTotalPages(data.pagination?.pages || 1);
      setTotal(data.pagination?.total || 0);
    } catch (error) {
      console.error('Failed to fetch orders', error);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const statusCounts = orders.reduce((acc: any, o: any) => {
    acc[o.status] = (acc[o.status] || 0) + 1;
    return acc;
  }, {});

  const columns: Column<any>[] = [
    {
      key: 'orderNumber',
      label: 'Order #',
      render: (item) => (
        <span className="text-sm font-medium text-gray-900 font-mono">{item.orderNumber || item._id?.slice(-8)}</span>
      ),
    },
    {
      key: 'customer',
      label: 'Customer',
      render: (item) => (
        <div className="min-w-0">
          <p className="text-sm text-gray-900">
            {item.customerId?.firstName} {item.customerId?.lastName}
          </p>
          <p className="text-xs text-gray-400 truncate">{item.customerId?.email}</p>
        </div>
      ),
    },
    {
      key: 'items',
      label: 'Items',
      render: (item) => (
        <span className="text-sm text-gray-600">{item.items?.length || 0} items</span>
      ),
    },
    {
      key: 'total',
      label: 'Total',
      sortable: true,
      render: (item) => (
        <span className="text-sm font-semibold text-gray-900 tabular-nums">
          {formatPrice(item.total || 0)}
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
      sortable: true,
      render: (item) => (
        <span className="text-sm text-gray-500">{new Date(item.createdAt).toLocaleDateString()}</span>
      ),
    },
    {
      key: 'actions',
      label: '',
      render: (item) => (
        <Link
          href={`/admin/orders/${item._id}`}
          className="flex items-center gap-1 text-xs px-3 py-1.5 text-allegro-orange rounded-md font-medium hover:bg-green-50 transition"
        >
          <Eye className="w-3.5 h-3.5" /> View
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Order Management</h1>
        <p className="text-gray-500 mt-1 text-sm">View and manage all orders</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total Orders" value={total} icon={Package} color="bg-blue-500" delay={0} />
        <StatCard label="Pending" value={statusCounts.pending || 0} icon={Clock} color="bg-amber-500" delay={1} />
        <StatCard label="Shipped" value={statusCounts.shipped || 0} icon={TruckIcon} color="bg-purple-500" delay={2} />
        <StatCard label="Delivered" value={statusCounts.delivered || 0} icon={CheckCircle} color="bg-emerald-500" delay={3} />
      </div>

      <DataTable
        columns={columns}
        data={orders}
        loading={loading}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        emptyMessage="No orders found"
        rowKey={(item) => item._id}
        actions={
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        }
      />
    </div>
  );
}
