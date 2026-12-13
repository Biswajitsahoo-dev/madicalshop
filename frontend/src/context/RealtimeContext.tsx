// src/context/RealtimeContext.tsx
'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { socketService } from '@/lib/socket';
import { useAuth } from './AuthContext';
import { api } from '@/lib/api';
import { useNotifications } from './NotificationContext';
import { NotificationItem } from '@/types';

interface RealtimeContextType {
  isConnected: boolean;
  isBackendLive: boolean;
  lastEventTime: Date | null;
  triggerRefresh: () => void;
  refreshTrigger: number;
}

const RealtimeContext = createContext<RealtimeContextType | undefined>(undefined);

export const RealtimeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { receiveRealtimeNotification, refreshNotifications } = useNotifications();
  const [isConnected, setIsConnected] = useState(false);
  const [isBackendLive, setIsBackendLive] = useState(false);
  const [lastEventTime, setLastEventTime] = useState<Date | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const triggerRefresh = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
    setLastEventTime(new Date());
  }, []);

  useEffect(() => {
    const token = api.getToken();
    if (!user || !token || token.startsWith('demo_jwt_token_')) {
      socketService.disconnect();
      setIsConnected(false);
      setIsBackendLive(false);
      return;
    }

    const unsubConnect = socketService.on('realtime:connected', () => {
      setIsConnected(true);
      setIsBackendLive(true);
    });
    const unsubDisconnect = socketService.on('disconnect', () => setIsConnected(false));
    const unsubSale = socketService.on('sales:created', triggerRefresh);
    const unsubPurchase = socketService.on('purchases:created', triggerRefresh);
    const unsubInventory = socketService.on('inventory:updated', triggerRefresh);
    const unsubNotification = socketService.on('notifications:created', (raw: any) => {
      const item: NotificationItem = {
        id: String(raw.id),
        title: String(raw.title || 'MediCare ERP alert'),
        message: String(raw.message || 'You have a new alert.'),
        type: raw.type || 'SYSTEM',
        timestamp: raw.timestamp || new Date().toISOString(),
        read: Boolean(raw.read),
        link: raw.link,
      };
      receiveRealtimeNotification(item);
      triggerRefresh();
    });

    let active = true;
    const checkBackend = async () => {
      try {
        const health = await api.checkHealth();
        if (active) setIsBackendLive(health.status !== 'offline');
      } catch {
        if (active) setIsBackendLive(false);
      }
    };

    void socketService.connect(token);
    void checkBackend();
    const pollInterval = window.setInterval(() => {
      void checkBackend();
      triggerRefresh();
    }, 15000);

    return () => {
      active = false;
      window.clearInterval(pollInterval);
      unsubConnect();
      unsubDisconnect();
      unsubSale();
      unsubPurchase();
      unsubInventory();
      unsubNotification();
      socketService.disconnect();
    };
  }, [user, triggerRefresh, receiveRealtimeNotification]);

  useEffect(() => {
    if (!user) return;
    void refreshNotifications();
  }, [user, refreshNotifications]);

  return (
    <RealtimeContext.Provider value={{
      isConnected,
      isBackendLive,
      lastEventTime,
      triggerRefresh,
      refreshTrigger,
    }}>
      {children}
    </RealtimeContext.Provider>
  );
};

export const useRealtime = () => {
  const context = useContext(RealtimeContext);
  if (!context) throw new Error('useRealtime must be used within a RealtimeProvider');
  return context;
};
