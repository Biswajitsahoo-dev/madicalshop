// src/context/RealtimeContext.tsx
'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { socketService } from '@/lib/socket';
import { useAuth } from './AuthContext';
import { api } from '@/lib/api';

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
  const [isConnected, setIsConnected] = useState(false);
  const [isBackendLive, setIsBackendLive] = useState(false);
  const [lastEventTime, setLastEventTime] = useState<Date | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const triggerRefresh = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
    setLastEventTime(new Date());
  }, []);

  // Check health and manage socket
  useEffect(() => {
    const token = api.getToken();
    socketService.connect(token);

    const checkBackend = async () => {
      const health = await api.checkHealth();
      setIsBackendLive(health.status !== 'offline');
    };
    checkBackend();

    const unsubConnect = socketService.on('realtime:connected', () => {
      setIsConnected(true);
      setIsBackendLive(true);
    });

    const unsubDisconnect = socketService.on('disconnect', () => {
      setIsConnected(false);
    });

    const unsubSale = socketService.on('sales:created', () => {
      triggerRefresh();
    });

    const unsubPurchase = socketService.on('purchases:created', () => {
      triggerRefresh();
    });

    const unsubInventory = socketService.on('inventory:updated', () => {
      triggerRefresh();
    });

    // Requirement Section 17: REST Polling every 15 seconds
    const pollInterval = setInterval(() => {
      checkBackend();
      triggerRefresh();
    }, 15000);

    return () => {
      clearInterval(pollInterval);
      unsubConnect();
      unsubDisconnect();
      unsubSale();
      unsubPurchase();
      unsubInventory();
      socketService.disconnect();
    };
  }, [user, triggerRefresh]);

  return (
    <RealtimeContext.Provider
      value={{
        isConnected,
        isBackendLive,
        lastEventTime,
        triggerRefresh,
        refreshTrigger,
      }}
    >
      {children}
    </RealtimeContext.Provider>
  );
};

export const useRealtime = () => {
  const context = useContext(RealtimeContext);
  if (!context) {
    throw new Error('useRealtime must be used within a RealtimeProvider');
  }
  return context;
};
