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
  browserPermission: NotificationPermission | 'unsupported';
  pushEnabled: boolean;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  addNotification: (item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => void;
  receiveRealtimeNotification: (item: NotificationItem) => void;
  showToast: (type: 'success' | 'error' | 'warning' | 'info', title: string, message?: string) => void;
  dismissToast: (id: string) => void;
  refreshNotifications: () => Promise<void>;
  enablePushNotifications: () => Promise<void>;
  disablePushNotifications: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const [pushEnabled, setPushEnabled] = useState(false);

  const fetchLiveNotifications = useCallback(async () => {
    try {
      const items = await api.getNotifications();
      const cleaned = (items || []).filter((n) => !n.id.startsWith('notif-'));
      setNotifications(cleaned);
      localStorage.setItem('medicare_notifications', JSON.stringify(cleaned));
    } catch {
      const saved = localStorage.getItem('medicare_notifications');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setNotifications((parsed || []).filter((n: any) => !n.id?.startsWith('notif-')));
        } catch {
          // Ignore invalid local cache; server remains the source of truth.
        }
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setBrowserPermission('Notification' in window ? Notification.permission : 'unsupported');

    const saved = localStorage.getItem('medicare_notifications');
    if (saved && saved.includes('notif-1')) localStorage.removeItem('medicare_notifications');

    void fetchLiveNotifications();
    const interval = window.setInterval(() => void fetchLiveNotifications(), 20000);
    return () => window.clearInterval(interval);
  }, [fetchLiveNotifications]);

  const saveNotifications = useCallback((items: NotificationItem[]) => {
    setNotifications(items);
    if (typeof window !== 'undefined') {
      localStorage.setItem('medicare_notifications', JSON.stringify(items));
    }
  }, []);

  const markAsRead = useCallback((id: string) => {
    setNotifications((current) => {
      const updated = current.map((item) => item.id === id ? { ...item, read: true } : item);
      localStorage.setItem('medicare_notifications', JSON.stringify(updated));
      return updated;
    });
    void api.markNotificationRead(id).catch(() => {});
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((current) => {
      const updated = current.map((item) => ({ ...item, read: true }));
      localStorage.setItem('medicare_notifications', JSON.stringify(updated));
      return updated;
    });
    void api.markAllNotificationsRead().catch(() => {});
  }, []);

  const addNotification = useCallback((item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => {
    const newItem: NotificationItem = {
      ...item,
      id: `alert-${Date.now()}`,
      timestamp: new Date().toISOString(),
      read: false,
    };
    setNotifications((current) => {
      const updated = [newItem, ...current];
      localStorage.setItem('medicare_notifications', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const receiveRealtimeNotification = useCallback((item: NotificationItem) => {
    setNotifications((current) => {
      if (current.some((existing) => existing.id === item.id)) return current;
      const updated = [item, ...current].slice(0, 100);
      localStorage.setItem('medicare_notifications', JSON.stringify(updated));
      return updated;
    });

    const toastType = item.type === 'LOW_STOCK' || item.type === 'EXPIRED' ? 'warning'
      : item.type === 'NEAR_EXPIRY' || item.type === 'PAYMENT_DUE' ? 'warning' : 'info';
    const toastId = `toast-${item.id}`;
    setToasts((current) => [...current, {
      id: toastId,
      type: toastType,
      title: item.title,
      message: item.message,
    }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== toastId));
    }, 5000);

    // When the user has not enabled Web Push, show an OS notification while this tab
    // is backgrounded. With Push enabled, the service worker handles the OS notification.
    if (
      !pushEnabled &&
      typeof document !== 'undefined' &&
      document.visibilityState === 'hidden' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        const browserNotification = new Notification('MediCare ERP', {
          body: 'You have a new pharmacy management alert.',
          tag: item.id,
        });
        browserNotification.onclick = () => {
          window.focus();
          if (item.link?.startsWith('/')) window.location.assign(item.link);
          browserNotification.close();
        };
      } catch {
        // Browser push requires a registered service worker and VAPID configuration.
      }
    }
  }, [pushEnabled]);

  const showToast = useCallback((type: 'success' | 'error' | 'warning' | 'info', title: string, message?: string) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((current) => [...current, { id, type, title, message }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const enablePushNotifications = useCallback(async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      throw new Error('This browser does not support web push notifications.');
    }

    const permission = await Notification.requestPermission();
    setBrowserPermission(permission);
    if (permission !== 'granted') {
      throw new Error(permission === 'denied'
        ? 'Notifications are blocked in browser settings.'
        : 'Notification permission was not granted.');
    }

    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    const publicKey = await api.getPushVapidPublicKey();
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
      });
    }

    await api.savePushSubscription(subscription);
    setPushEnabled(true);
    showToast('success', 'Desktop notifications enabled', 'Push alerts can now arrive when this website is closed.');
  }, [showToast]);

  const disablePushNotifications = useCallback(async () => {
    if (!('serviceWorker' in navigator)) return;
    const registration = await navigator.serviceWorker.getRegistration('/');
    const subscription = await registration?.pushManager.getSubscription();
    if (subscription) {
      await api.removePushSubscription(subscription.endpoint);
      await subscription.unsubscribe();
    }
    setPushEnabled(false);
    showToast('info', 'Desktop notifications disabled');
  }, [showToast]);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    let cancelled = false;
    navigator.serviceWorker.getRegistration('/').then(async (registration) => {
      const subscription = await registration?.pushManager.getSubscription();
      if (!cancelled) setPushEnabled(Boolean(subscription));
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <NotificationContext.Provider value={{
      notifications,
      unreadCount,
      toasts,
      browserPermission,
      pushEnabled,
      markAsRead,
      markAllAsRead,
      addNotification,
      receiveRealtimeNotification,
      showToast,
      dismissToast,
      refreshNotifications: fetchLiveNotifications,
      enablePushNotifications,
      disablePushNotifications,
    }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div key={toast.id} className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-4 shadow-lg transition-all ${
            toast.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : toast.type === 'error' ? 'bg-red-50 border-red-200 text-red-900'
              : toast.type === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-blue-50 border-blue-200 text-blue-900'
          }`}>
            <div className="flex-1">
              <h4 className="text-sm font-semibold">{toast.title}</h4>
              {toast.message && <p className="mt-0.5 text-xs opacity-90">{toast.message}</p>}
            </div>
            <button onClick={() => dismissToast(toast.id)} className="p-1 text-xs text-gray-400 hover:text-gray-600" aria-label="Dismiss notification">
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
  if (!context) throw new Error('useNotifications must be used within a NotificationProvider');
  return context;
};
