'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Bell, Check, CheckCheck, Trash2, Package, Tag, Star, AlertCircle } from 'lucide-react';
import notificationsApi, { Notification } from '@/services/notificationsApi';
import authService from '@/services/auth.service';

const iconMap: Record<string, any> = {
  order: Package,
  review: Star,
  promo: Tag,
  default: Bell,
};

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    if (!authService.isAuthenticated()) { router.push('/login'); return; }
    fetchNotifications();
  }, [page]);

  const fetchNotifications = async () => {
    try {
      const data = await notificationsApi.getNotifications(page, 20);
      const items = data.notifications || data || [];
      if (page === 1) {
        setNotifications(items);
      } else {
        setNotifications((prev) => [...prev, ...items]);
      }
      setHasMore(data.pagination ? page < data.pagination.pages : false);
    } catch (error) {
      console.error('Failed to fetch notifications', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationsApi.markAsRead(id);
      setNotifications((prev) => prev.map((n) => n._id === id ? { ...n, isRead: true } : n));
    } catch (error) {
      console.error('Failed to mark as read', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (error) {
      console.error('Failed to mark all as read', error);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await notificationsApi.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
    } catch (error) {
      console.error('Failed to delete notification', error);
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-allegro-orange"></div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-gray-500 mt-1">{unreadCount} unread</p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllAsRead}
            className="flex items-center gap-2 text-sm text-allegro-orange hover:text-orange-600 transition"
          >
            <CheckCheck className="w-4 h-4" /> Mark all as read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No notifications</h3>
          <p className="text-gray-500">You&apos;re all caught up!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((notification, index) => {
            const Icon = iconMap[notification.type] || iconMap.default;
            return (
              <motion.div
                key={notification._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
                className={`bg-white rounded-xl shadow-sm p-4 flex items-start gap-4 group transition ${
                  !notification.isRead ? 'border-l-4 border-allegro-orange' : ''
                }`}
              >
                <div className={`p-2 rounded-lg ${!notification.isRead ? 'bg-allegro-orange/10' : 'bg-gray-100'}`}>
                  <Icon className={`w-5 h-5 ${!notification.isRead ? 'text-allegro-orange' : 'text-gray-400'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className={`text-sm ${!notification.isRead ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
                    {notification.title}
                  </h4>
                  <p className="text-sm text-gray-500 mt-0.5">{notification.message}</p>
                  <p className="text-xs text-gray-400 mt-1">
                    {new Date(notification.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
                  {!notification.isRead && (
                    <button onClick={() => handleMarkAsRead(notification._id)} className="p-1.5 text-gray-400 hover:text-green-600 rounded" title="Mark as read">
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                  <button onClick={() => handleDelete(notification._id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded" title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            );
          })}
          {hasMore && (
            <button
              onClick={() => setPage(page + 1)}
              className="w-full py-3 text-sm text-allegro-orange hover:text-orange-600 transition"
            >
              Load more
            </button>
          )}
        </div>
      )}
    </div>
  );
}
