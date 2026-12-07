// src/context/AuthContext.tsx
'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Store } from '@/types';
import { api } from '@/lib/api';
import { CURRENT_STORE, INITIAL_USERS } from '@/lib/mock-db';

interface AuthContextType {
  user: User | null;
  store: Store;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => void;
  switchRole: (userId: string) => void;
  setStore: (store: Store) => void;
  updateProfile: (data: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const STORES_LIST: Store[] = [
  CURRENT_STORE,
  {
    id: 'store-2',
    name: 'MediCare Pharmacy - Koramangala 5th Block',
    branchCode: 'BLR-KOR-02',
    address: '#102, Jyoti Nivas College Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560095',
    phone: '+91 80 2553 4411',
    gstin: '29ABCDE1234F1Z5',
    dlNumber: 'KA-B1-20B-199201 / 21B-199202',
  },
  {
    id: 'store-3',
    name: 'MediCare Pharmacy - Whitefield ITPL',
    branchCode: 'BLR-WTF-03',
    address: 'Ascendas Park Square Mall, GR Floor',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560066',
    phone: '+91 80 2841 9000',
    gstin: '29ABCDE1234F1Z5',
    dlNumber: 'KA-B2-20B-220199 / 21B-220200',
  },
];

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [store, setStoreState] = useState<Store>(CURRENT_STORE);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    // Safety timer: if getCurrentUser() takes too long (e.g. backend offline),
    // stop showing spinner after 5s — user stays logged in if token exists
    const safetyTimer = setTimeout(() => {
      if (isMounted) {
        setIsLoading(false);
        // Don't clear the user — let them stay on the current page
        // The session will be re-validated on the next API call
      }
    }, 5000);

    const token = api.getToken();
    if (token) {
      api.getCurrentUser()
        .then((u) => {
          if (!isMounted) return;
          clearTimeout(safetyTimer);
          if (u && u.id) {
            // Normalize role in case backend returned an object
            if (u.role && typeof u.role === 'object') {
              (u as any).role = (u.role as any).type || (u.role as any).name || 'PHARMACIST';
            }
            setUser(u);
            if ((u as any).store && (u as any).store.id) {
              setStoreState((u as any).store);
              localStorage.setItem('medicare_active_store', JSON.stringify((u as any).store));
            }
          } else {
            api.setToken(null);
            setUser(null);
          }
        })
        .catch(() => {
          if (!isMounted) return;
          clearTimeout(safetyTimer);
          // Backend offline — if it's a demo token, leave user logged in (offline mode)
          const currentToken = api.getToken();
          if (currentToken && currentToken.startsWith('demo_jwt_token_')) {
            // Keep user logged in — getCurrentUser() already resolves from localStorage for demo tokens
            // This catch means something else went wrong; just set loading false
          } else {
            // Real token but backend is unreachable — try to restore from localStorage
            const storedUsers = typeof window !== 'undefined'
              ? (() => { try { return JSON.parse(localStorage.getItem('medicare_users') || '[]'); } catch { return []; } })()
              : [];
            if (storedUsers.length > 0) {
              // Don't auto-login — just set loading false and let redirect happen
            }
            api.setToken(null);
            setUser(null);
          }
        })
        .finally(() => {
          if (isMounted) {
            clearTimeout(safetyTimer);
            setIsLoading(false);
          }
        });
    } else {
      clearTimeout(safetyTimer);
      setUser(null);
      setIsLoading(false);
    }

    const savedStore = localStorage.getItem('medicare_active_store');
    if (savedStore) {
      try {
        setStoreState(JSON.parse(savedStore));
      } catch {}
    }

    return () => {
      isMounted = false;
      clearTimeout(safetyTimer);
    };
  }, []);

  const login = async (email: string, pass: string) => {
    if (!email || !pass || pass.trim() === '') {
      throw new Error('Please enter both email and password.');
    }
    setIsLoading(true);
    try {
      const res = await api.login({ email, password: pass });
      setUser(res.user);
      if ((res.user as any)?.store?.id) {
        setStoreState((res.user as any).store);
        localStorage.setItem('medicare_active_store', JSON.stringify((res.user as any).store));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    api.setToken(null);
    setUser(null);
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  };

  const switchRole = (userId: string) => {
    const found = INITIAL_USERS.find((u) => u.id === userId);
    if (found) {
      setUser(found);
      api.setToken(`demo_jwt_token_${encodeURIComponent(found.email)}_${found.role}_${Date.now()}`);
    }
  };

  const setStore = (newStore: Store) => {
    setStoreState(newStore);
    if (typeof window !== 'undefined') {
      localStorage.setItem('medicare_active_store', JSON.stringify(newStore));
    }
  };

  const updateProfile = (data: Partial<User>) => {
    if (!user) return;
    const updated = { ...user, ...data };
    setUser(updated);

    if (typeof window !== 'undefined') {
      try {
        const users = JSON.parse(localStorage.getItem('medicare_users') || '[]');
        const idx = users.findIndex((u: any) => u.id === user.id || u.email === user.email);
        if (idx !== -1) {
          users[idx] = { ...users[idx], ...data };
          localStorage.setItem('medicare_users', JSON.stringify(users));
        }
      } catch (e) {
        console.warn('Failed to update user profile in storage', e);
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        store,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        switchRole,
        setStore,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
