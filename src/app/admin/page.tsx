'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users, Package, Store, Banknote, ShoppingBag, AlertTriangle,
  Star, UserPlus, Clock, ArrowRight, TrendingUp, BarChart3, Eye,
} from 'lucide-react';
import adminApi from '@/services/adminApi';
import { StatCard, ChartCard, RevenueChart, OrdersBarChart, DonutChart, StatusBadge } from '@/components/admin';
import { useCurrency } from '@/contexts/CurrencyContext';

export default function AdminDashboard() {
  const { formatPrice } = useCurrency();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await adminApi.getDashboardStats();
        setStats(data);
      } catch (error) {
        console.error('Failed to fetch stats', error);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-gray-200 border-t-allegro-orange"></div>
        <p className="text-sm text-gray-400">Loading dashboard...</p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3">
        <AlertTriangle className="w-8 h-8 text-amber-500" />
        <p className="text-sm text-gray-500">Failed to load dashboard data</p>
        <button onClick={() => window.location.reload()} className="text-sm text-allegro-orange hover:underline">
          Retry
        </button>
      </div>
    );
  }

  const mainCards = [
    { label: 'Total Revenue', value: formatPrice(stats.totalRevenue || 0), icon: Banknote, color: 'bg-gradient-to-br from-green-600 to-emerald-500' },
    { label: 'Total Orders', value: (stats.totalOrders || 0).toLocaleString(), icon: Package, color: 'bg-gradient-to-br from-blue-500 to-blue-600' },
    { label: 'Total Products', value: (stats.totalProducts || 0).toLocaleString(), icon: ShoppingBag, color: 'bg-gradient-to-br from-emerald-500 to-emerald-600' },
    { label: 'Total Users', value: (stats.totalUsers || 0).toLocaleString(), icon: Users, color: 'bg-gradient-to-br from-purple-500 to-purple-600' },
  ];

  const secondaryCards = [
    { label: 'Vendors', value: stats.totalVendors || 0, icon: Store, color: 'bg-indigo-500' },
    { label: 'Customers', value: stats.totalCustomers || 0, icon: Users, color: 'bg-cyan-500' },
    { label: 'Featured', value: stats.featuredProducts || 0, icon: Star, color: 'bg-amber-500' },
    { label: 'Out of Stock', value: stats.outOfStockProducts || 0, icon: AlertTriangle, color: 'bg-red-500' },
    { label: 'Pending Orders', value: stats.pendingOrders || 0, icon: Clock, color: 'bg-yellow-500' },
    { label: 'New Today', value: stats.newUsersToday || 0, icon: UserPlus, color: 'bg-teal-500' },
  ];

  const orderStatusData = stats.ordersByStatus
    ? Object.entries(stats.ordersByStatus).map(([name, value]) => ({ name, value: value as number }))
    : [];

  const userRoleData = stats.usersByRole
    ? Object.entries(stats.usersByRole).map(([name, value]) => ({ name, value: value as number }))
    : [];

  const revenueByDay = (stats.revenueByDay || []).map((d: any) => ({
    date: d._id,
    revenue: d.revenue || 0,
    orders: d.orders || 0,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1 text-sm">Overview of your store performance</p>
      </div>

      {/* Main KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {mainCards.map((card, i) => (
          <StatCard key={card.label} {...card} delay={i} />
        ))}
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {secondaryCards.map((card, i) => (
          <StatCard key={card.label} {...card} delay={i + 4} />
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ChartCard
          title="Revenue Trend"
          subtitle="Last 30 days"
          className="lg:col-span-2"
          action={
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
              <span>{formatPrice(stats.revenueLast7Days || 0)} (7d)</span>
            </div>
          }
        >
          {revenueByDay.length > 0 ? (
            <RevenueChart data={revenueByDay} />
          ) : (
            <div className="flex items-center justify-center h-[280px] text-sm text-gray-400">
              No revenue data yet
            </div>
          )}
        </ChartCard>

        <ChartCard title="Orders by Status" subtitle="All time">
          {orderStatusData.length > 0 ? (
            <DonutChart data={orderStatusData} />
          ) : (
            <div className="flex items-center justify-center h-[220px] text-sm text-gray-400">
              No orders yet
            </div>
          )}
        </ChartCard>
      </div>

      {/* Second Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ChartCard
          title="Daily Orders"
          subtitle="Last 30 days"
          className="lg:col-span-2"
        >
          {revenueByDay.length > 0 ? (
            <OrdersBarChart data={revenueByDay} />
          ) : (
            <div className="flex items-center justify-center h-[280px] text-sm text-gray-400">
              No orders data yet
            </div>
          )}
        </ChartCard>

        <ChartCard title="Users by Role">
          {userRoleData.length > 0 ? (
            <DonutChart
              data={userRoleData.map((d) => ({
                ...d,
                color: d.name === 'admin' ? '#EF4444' : d.name === 'vendor' ? '#8B5CF6' : '#3B82F6',
              }))}
            />
          ) : (
            <div className="flex items-center justify-center h-[220px] text-sm text-gray-400">
              No user data
            </div>
          )}
        </ChartCard>
      </div>

      {/* Bottom Section: Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Orders */}
        <ChartCard
          title="Recent Orders"
          action={
            <Link href="/admin/orders" className="flex items-center gap-1 text-xs text-allegro-orange hover:underline">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          }
        >
          {stats.recentOrders?.length > 0 ? (
            <div className="space-y-3">
              {stats.recentOrders.slice(0, 6).map((order: any) => (
                <div key={order._id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center shrink-0">
                      <Package className="w-4 h-4 text-gray-500" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{order.orderNumber || 'Order'}</p>
                      <p className="text-xs text-gray-400">
                        {order.customerId?.firstName} {order.customerId?.lastName} &middot; {new Date(order.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusBadge status={order.status} />
                    <span className="text-sm font-semibold text-gray-900 tabular-nums">
                      {formatPrice(order.total || 0)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-sm py-8 text-center">No recent orders</p>
          )}
        </ChartCard>

        {/* Top Products + Pending Vendors */}
        <div className="space-y-4">
          <ChartCard
            title="Top Products"
            action={
              <Link href="/admin/products" className="flex items-center gap-1 text-xs text-allegro-orange hover:underline">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            }
          >
            {stats.topProducts?.length > 0 ? (
              <div className="space-y-2.5">
                {stats.topProducts.slice(0, 5).map((product: any, i: number) => (
                  <div key={product._id || i} className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-bold text-gray-400 w-4">#{i + 1}</span>
                      <p className="text-sm text-gray-900 truncate">{product.name}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {product.rating > 0 && (
                        <span className="text-xs text-amber-500 flex items-center gap-0.5">
                          <Star className="w-3 h-3 fill-current" /> {product.rating?.toFixed(1)}
                        </span>
                      )}
                      <span className="text-xs font-medium text-gray-500 tabular-nums">
                        {formatPrice(product.price || 0)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-400 text-sm py-4 text-center">No sales data yet</p>
            )}
          </ChartCard>

          <ChartCard
            title="Pending Vendor Approvals"
            action={
              stats.pendingVendorApprovals > 0 && (
                <Link href="/admin/vendors" className="flex items-center gap-1 text-xs text-allegro-orange hover:underline">
                  Review <ArrowRight className="w-3 h-3" />
                </Link>
              )
            }
          >
            {stats.pendingVendors?.length > 0 ? (
              <div className="space-y-2.5">
                {stats.pendingVendors.map((vendor: any) => (
                  <div key={vendor._id} className="flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{vendor.firstName} {vendor.lastName}</p>
                      <p className="text-xs text-gray-400 truncate">{vendor.vendorProfile?.businessName || vendor.email}</p>
                    </div>
                    <StatusBadge status="pending" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm text-emerald-600 py-2">
                <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                </div>
                All vendors approved
              </div>
            )}
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
