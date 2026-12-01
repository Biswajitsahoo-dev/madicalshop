'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        router.replace('/dashboard');
      } else {
        router.replace('/login');
      }
    }
  }, [isAuthenticated, isLoading, router]);

  return (
    <div className="flex h-screen items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-3 text-center p-6">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-600">Loading MediCare ERP...</p>
        <a
          href={isAuthenticated ? "/dashboard" : "/login"}
          className="mt-2 text-xs font-semibold text-emerald-600 hover:text-emerald-700 underline"
        >
          {isAuthenticated ? "Go to Dashboard →" : "Go to Sign In →"}
        </a>
      </div>
    </div>
  );
}
