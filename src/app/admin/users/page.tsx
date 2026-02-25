'use client';

import { useState, useEffect, useCallback } from 'react';
import { UserCheck, UserX, Users, ShieldCheck, Store, User } from 'lucide-react';
import adminApi from '@/services/adminApi';
import { DataTable, StatCard, StatusBadge } from '@/components/admin';
import type { Column } from '@/components/admin';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [searchDebounced, setSearchDebounced] = useState('');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setSearchDebounced(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(timeout);
  }, [search]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.getUsers(page, 20, roleFilter || undefined, searchDebounced || undefined);
      setUsers(data.users || []);
      setTotalPages(data.pagination?.pages || 1);
      setTotal(data.pagination?.total || 0);
    } catch (error) {
      console.error('Failed to fetch users', error);
    } finally {
      setLoading(false);
    }
  }, [page, roleFilter, searchDebounced]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const toggleUserStatus = async (userId: string) => {
    setTogglingId(userId);
    try {
      const result = await adminApi.toggleUserActive(userId);
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, isActive: result.isActive } : u))
      );
    } catch (error) {
      console.error('Failed to toggle user status', error);
    } finally {
      setTogglingId(null);
    }
  };

  const roleCounts = users.reduce((acc: any, u: any) => {
    acc[u.role] = (acc[u.role] || 0) + 1;
    return acc;
  }, {});

  const columns: Column<any>[] = [
    {
      key: 'user',
      label: 'User',
      render: (item) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center text-gray-600 text-sm font-bold shrink-0">
            {(item.firstName?.[0] || '').toUpperCase()}{(item.lastName?.[0] || '').toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900">{item.firstName} {item.lastName}</p>
            <p className="text-xs text-gray-400 truncate">{item.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (item) => <StatusBadge status={item.role} />,
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (item) => <StatusBadge status={item.isActive ? 'active' : 'inactive'} />,
    },
    {
      key: 'emailVerified',
      label: 'Verified',
      render: (item) => (
        <span className={`text-xs ${item.isEmailVerified ? 'text-emerald-600' : 'text-gray-400'}`}>
          {item.isEmailVerified ? 'Yes' : 'No'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      label: 'Joined',
      sortable: true,
      render: (item) => (
        <span className="text-sm text-gray-500">{new Date(item.createdAt).toLocaleDateString()}</span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (item) => (
        <button
          onClick={() => toggleUserStatus(item._id)}
          disabled={togglingId === item._id || item.role === 'admin'}
          className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium transition ${
            item.role === 'admin'
              ? 'text-gray-300 cursor-not-allowed'
              : item.isActive
                ? 'text-red-600 hover:bg-red-50'
                : 'text-emerald-600 hover:bg-emerald-50'
          } disabled:opacity-50`}
        >
          {item.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
          {item.isActive ? 'Deactivate' : 'Activate'}
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
        <p className="text-gray-500 mt-1 text-sm">Manage all registered users</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total" value={total} icon={Users} color="bg-blue-500" delay={0} />
        <StatCard label="Customers" value={roleCounts.customer || 0} icon={User} color="bg-cyan-500" delay={1} />
        <StatCard label="Vendors" value={roleCounts.vendor || 0} icon={Store} color="bg-purple-500" delay={2} />
        <StatCard label="Admins" value={roleCounts.admin || 0} icon={ShieldCheck} color="bg-red-500" delay={3} />
      </div>

      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name or email..."
        emptyMessage="No users found"
        rowKey={(item) => item._id}
        actions={
          <select
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-allegro-orange/40"
          >
            <option value="">All Roles</option>
            <option value="customer">Customer</option>
            <option value="vendor">Vendor</option>
            <option value="admin">Admin</option>
          </select>
        }
      />
    </div>
  );
}
