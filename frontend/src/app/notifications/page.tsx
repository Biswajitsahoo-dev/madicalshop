'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell, Package, AlertTriangle, Calendar, TrendingUp, ShoppingCart,
  CheckCheck, X, Trash2, Loader2, RefreshCw,
} from 'lucide-react';
import { NotificationItem } from '@/types';
import { api } from '@/lib/api';
import { useNotifications } from '@/context/NotificationContext';

const ICONS: Record<NotificationItem['type'], React.ReactNode> = {
  LOW_STOCK: <Package className="w-4 h-4 text-amber-600" />,
  NEAR_EXPIRY: <Calendar className="w-4 h-4 text-orange-600" />,
  EXPIRED: <AlertTriangle className="w-4 h-4 text-rose-600" />,
  NEW_SALE: <TrendingUp className="w-4 h-4 text-emerald-600" />,
  NEW_PURCHASE: <ShoppingCart className="w-4 h-4 text-blue-600" />,
  PAYMENT_DUE: <Bell className="w-4 h-4 text-violet-600" />,
  SYSTEM: <Bell className="w-4 h-4 text-slate-600" />,
  SYSTEM_ALERT: <Bell className="w-4 h-4 text-slate-600" />,
};

const BG: Record<NotificationItem['type'], string> = {
  LOW_STOCK: 'bg-amber-50 border-amber-200',
  NEAR_EXPIRY: 'bg-orange-50 border-orange-200',
  EXPIRED: 'bg-rose-50 border-rose-200',
  NEW_SALE: 'bg-emerald-50 border-emerald-200',
  NEW_PURCHASE: 'bg-blue-50 border-blue-200',
  PAYMENT_DUE: 'bg-violet-50 border-violet-200',
  SYSTEM: 'bg-slate-50 border-slate-200',
  SYSTEM_ALERT: 'bg-slate-50 border-slate-200',
};

function timeAgo(ts: string): string {
  const diff = Date.now() - new Date(ts).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const { markAllAsRead, markAsRead: markContextAsRead, browserPermission, pushEnabled, enablePushNotifications, disablePushNotifications, notifications: contextNotifications } = useNotifications();

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getNotifications();
      setNotifications(data);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setNotifications(contextNotifications);
  }, [contextNotifications]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    markContextAsRead(id);
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    markAllAsRead();
  };

  const dismiss = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const filtered = filter === 'UNREAD' ? notifications.filter((n) => !n.read) : notifications;
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Bell className="w-6 h-6 text-blue-600" />
            Notifications
            {unreadCount > 0 && (
              <span className="bg-rose-500 text-white text-xs font-bold rounded-full px-2 py-0.5">
                {unreadCount}
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Stock alerts, expiry warnings, payment reminders, and system updates
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={loadNotifications}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-slate-200 bg-white hover:bg-slate-50 rounded-lg shadow-sm transition"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-500" /> Refresh
          </button>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 border border-blue-200 bg-blue-50 hover:bg-blue-100 rounded-lg transition"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">Desktop notifications</p>
          <p className="mt-1 text-xs text-slate-500">
            {pushEnabled ? 'This browser is subscribed to push alerts.' : 'Enable browser push to receive alerts when this website is closed.'}
            {browserPermission === 'denied' ? ' Permission is blocked in browser settings.' : ''}
          </p>
        </div>
        {pushEnabled ? (
          <button
            onClick={() => void disablePushNotifications().catch((error) => window.alert(error.message))}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Disable desktop alerts
          </button>
        ) : (
          <button
            onClick={() => void enablePushNotifications().catch((error) => window.alert(error.message))}
            disabled={browserPermission === 'denied'}
            className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Enable desktop alerts
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">Desktop notifications</p>
          <p className="mt-1 text-xs text-slate-500">
            {pushEnabled ? 'This browser is subscribed to push alerts.' : 'Enable browser push to receive alerts when this website is closed.'}
            {browserPermission === 'denied' ? ' Permission is blocked in browser settings.' : ''}
          </p>
        </div>
        {pushEnabled ? (
          <button onClick={() => void disablePushNotifications().catch((error) => window.alert(error.message))}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            Disable desktop alerts
          </button>
        ) : (
          <button onClick={() => void enablePushNotifications().catch((error) => window.alert(error.message))}
            disabled={browserPermission === 'denied'}
            className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
            Enable desktop alerts
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {(['ALL', 'UNREAD'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold border transition ${
              filter === f
                ? 'bg-blue-600 text-white border-blue-600 shadow'
                : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
            }`}
          >
            {f === 'ALL' ? `All (${notifications.length})` : `Unread (${unreadCount})`}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400">
          <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading notifications...
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-slate-400">
          <Bell className="w-10 h-10 mb-3 opacity-30" />
          <p className="text-sm font-medium">
            {filter === 'UNREAD' ? 'No unread notifications' : 'No notifications yet'}
          </p>
          <p className="text-xs mt-1">Stock alerts and updates will appear here</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.read && markRead(n.id)}
              className={`flex items-start gap-4 p-4 rounded-xl border transition cursor-pointer ${
                BG[n.type]
              } ${!n.read ? 'ring-1 ring-inset ring-blue-200/60 shadow-sm' : 'opacity-80'}`}
            >
              {/* Icon */}
              <div className="mt-0.5 flex-shrink-0 w-8 h-8 rounded-full bg-white/70 flex items-center justify-center shadow-sm">
                {ICONS[n.type]}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className={`text-sm font-semibold ${!n.read ? 'text-slate-900' : 'text-slate-600'}`}>
                    {n.title}
                    {!n.read && (
                      <span className="ml-2 inline-block w-1.5 h-1.5 rounded-full bg-blue-500 align-middle" />
                    )}
                  </p>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <span className="text-xs text-slate-400">{timeAgo(n.timestamp)}</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); dismiss(n.id); }}
                      className="text-slate-300 hover:text-slate-500 transition p-0.5 rounded"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
                {n.link && (
                  <a
                    href={n.link}
                    onClick={(e) => e.stopPropagation()}
                    className="mt-1.5 inline-block text-xs font-semibold text-blue-600 hover:underline"
                  >
                    View Details →
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(
          [
            { type: 'EXPIRED', label: 'Expired Stock', color: 'text-rose-600 bg-rose-50 border-rose-100' },
            { type: 'NEAR_EXPIRY', label: 'Near Expiry', color: 'text-orange-600 bg-orange-50 border-orange-100' },
            { type: 'LOW_STOCK', label: 'Low Stock', color: 'text-amber-600 bg-amber-50 border-amber-100' },
            { type: 'PAYMENT_DUE', label: 'Payment Due', color: 'text-violet-600 bg-violet-50 border-violet-100' },
          ] as const
        ).map(({ type, label, color }) => {
          const count = notifications.filter((n) => n.type === type).length;
          return (
            <div key={type} className={`rounded-xl border p-3 ${color}`}>
              <p className="text-xs font-medium opacity-70">{label}</p>
              <p className="text-2xl font-bold mt-0.5">{count}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
