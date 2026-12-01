// src/context/NotificationContext.tsx
'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { NotificationItem } from '@/types';
import { api } from '@/lib/api';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
}

interface NotificationContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  toasts: Toast[];
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  addNotification: (item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => void;
  showToast: (type: 'success' | 'error' | 'warning' | 'info', title: string, message?: string) => void;
  dismissToast: (id: string) => void;
  refreshNotifications: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const fetchLiveNotifications = useCallback(async () => {
    try {
      const items = await api.getNotifications();
      // Filter out any stale mock notifications from previous versions
      const cleaned = (items || []).filter((n) => !n.id.startsWith('notif-'));
      setNotifications(cleaned);
      if (typeof window !== 'undefined') {
        localStorage.setItem('medicare_notifications', JSON.stringify(cleaned));
      }
    } catch {
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('medicare_notifications');
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            const cleaned = (parsed || []).filter((n: any) => !n.id?.startsWith('notif-'));
            setNotifications(cleaned);
          } catch {}
        }
      }
    }
  }, []);

  useEffect(() => {
    // Clear out stale mock notifications in storage if any exist
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('medicare_notifications');
      if (saved && saved.includes('notif-1')) {
        localStorage.removeItem('medicare_notifications');
      }
    }

    fetchLiveNotifications();

    // Periodic sync every 20s
    const interval = setInterval(fetchLiveNotifications, 20000);
    return () => clearInterval(interval);
  }, [fetchLiveNotifications]);

  const saveNotifications = (items: NotificationItem[]) => {
    setNotifications(items);
    if (typeof window !== 'undefined') {
      localStorage.setItem('medicare_notifications', JSON.stringify(items));
    }
  };

  const markAsRead = (id: string) => {
    const updated = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    saveNotifications(updated);
    api.markNotificationRead(id).catch(() => {});
  };

  const markAllAsRead = () => {
    const updated = notifications.map((n) => ({ ...n, read: true }));
    saveNotifications(updated);
    api.markAllNotificationsRead().catch(() => {});
  };

  const addNotification = (item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => {
    const newItem: NotificationItem = {
      ...item,
      id: `alert-${Date.now()}`,
      timestamp: new Date().toISOString(),
      read: false,
    };
    const updated = [newItem, ...notifications];
    saveNotifications(updated);
  };

  const showToast = (type: 'success' | 'error' | 'warning' | 'info', title: string, message?: string) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    const newToast: Toast = { id, type, title, message };
    setToasts((prev) => [...prev, newToast]);

    setTimeout(() => {
      dismissToast(id);
    }, 4000);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        toasts,
        markAsRead,
        markAllAsRead,
        addNotification,
        showToast,
        dismissToast,
        refreshNotifications: fetchLiveNotifications,
      }}
    >
      {children}
      {/* Toast Notification Container */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto p-4 rounded-xl shadow-lg border flex items-start gap-3 transition-all transform translate-y-0 ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : toast.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-900'
                : toast.type === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-blue-50 border-blue-200 text-blue-900'
            }`}
          >
            <div className="flex-1">
              <h4 className="font-semibold text-sm">{toast.title}</h4>
              {toast.message && <p className="text-xs mt-0.5 opacity-90">{toast.message}</p>}
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              className="text-gray-400 hover:text-gray-600 text-xs p-1"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
