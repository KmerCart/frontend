'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard, Users, Store, Package, ShoppingBag, Ticket, RotateCcw, FolderTree, ChevronLeft, LogOut, Menu, X, Settings
} from 'lucide-react';
import authService from '@/services/auth.service';

const navItems = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Products', icon: ShoppingBag },
  { href: '/admin/orders', label: 'Orders', icon: Package },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/vendors', label: 'Vendors', icon: Store },
  { href: '/admin/categories', label: 'Categories', icon: FolderTree },
  { href: '/admin/coupons', label: 'Coupons', icon: Ticket },
  { href: '/admin/returns', label: 'Returns', icon: RotateCcw },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    if (!currentUser || currentUser.role !== 'admin') {
      router.push('/');
      return;
    }
    setUser(currentUser);
  }, []);

  useEffect(() => { setMobileOpen(false); }, [pathname]);

  if (!user) return null;

  const isActive = (href: string) =>
    pathname === href || (href !== '/admin' && pathname?.startsWith(href));

  return (
    <div className="flex min-h-[calc(100vh-80px)]">
      {/* Desktop Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-100 hidden lg:flex flex-col">
        <div className="p-4 border-b border-gray-100">
          <Link href="/" className="flex items-center gap-2 text-sm text-gray-500 hover:text-allegro-orange transition group">
            <span className="flex p-1.5 rounded-lg ring-1 ring-gray-200 group-hover:ring-allegro-orange/40 transition-all">
              <img src="/images/kmercart.jpeg" alt="KmerCart" className="h-11 w-11 object-contain" />
            </span>
            <ChevronLeft className="w-4 h-4" />
            Back to Store
          </Link>
          <div className="flex items-center gap-2 mt-3">
            <h2 className="text-lg font-bold text-gray-900">Admin Panel</h2>
            <span className="text-[10px] font-semibold bg-red-50 text-red-600 px-1.5 py-0.5 rounded">ADMIN</span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-0.5">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                isActive(item.href)
                  ? 'bg-allegro-orange/10 text-allegro-orange'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <item.icon className="w-[18px] h-[18px]" />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="p-3 border-t border-gray-100">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-500 to-green-700 flex items-center justify-center text-white text-xs font-bold">
              {(user?.firstName?.[0] || 'A').toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900 truncate">{user?.firstName} {user?.lastName}</p>
              <p className="text-xs text-gray-400 truncate">{user?.email}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 bg-white border-b border-gray-100 z-40 flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <button onClick={() => setMobileOpen(true)} className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg">
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-bold text-gray-900">Admin</span>
          <span className="text-[10px] font-semibold bg-red-50 text-red-600 px-1.5 py-0.5 rounded">ADMIN</span>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/30" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-72 bg-white shadow-xl flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <h2 className="font-bold text-gray-900">Admin Panel</h2>
              <button onClick={() => setMobileOpen(false)} className="p-1 text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-0.5">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive(item.href)
                      ? 'bg-allegro-orange/10 text-allegro-orange'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <item.icon className="w-[18px] h-[18px]" />
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="p-3 border-t border-gray-100">
              <Link href="/" className="flex items-center gap-2 px-3 py-2 text-sm text-gray-500 hover:text-allegro-orange transition">
                <ChevronLeft className="w-4 h-4" /> Back to Store
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 bg-gray-50/50 p-4 pt-16 lg:p-8">
        {children}
      </main>
    </div>
  );
}
