'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  IndianRupee,
  ShoppingCart,
  Pill,
  AlertTriangle,
  Clock,
  Users,
  RefreshCw,
  TrendingUp,
  ArrowRight,
  ShieldAlert,
  LayoutGrid,
  ChevronRight,
  Boxes,
  Truck,
  Receipt,
  Building2,
  RotateCcw,
  BarChart3,
  UserCheck,
  Bell,
  Settings,
  Wallet,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useRealtime } from '@/context/RealtimeContext';
import { canAccessRoute } from '@/lib/permissions';
import { formatCurrency } from '@/lib/utils';
import { DashboardStats, Batch, SaleInvoice } from '@/types';

interface OperationCard {
  href: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
}

const OPERATION_CARDS: OperationCard[] = [
  {
    href: '/pos',
    title: 'POS & Billing',
    subtitle: 'Fast GST invoice & dispensing',
    icon: ShoppingCart,
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-600',
  },
  {
    href: '/medicines',
    title: 'Medicine Master',
    subtitle: 'Drugs, HSN & schedule catalog',
    icon: Pill,
    iconBg: 'bg-blue-50',
    iconColor: 'text-blue-600',
  },
  {
    href: '/inventory',
    title: 'Inventory & Batches',
    subtitle: 'Stock levels, racks & FEFO',
    icon: Boxes,
    iconBg: 'bg-purple-50',
    iconColor: 'text-purple-600',
  },
  {
    href: '/purchases',
    title: 'Purchases (GRN)',
    subtitle: 'Supplier invoices & stock-in',
    icon: Truck,
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-600',
  },
  {
    href: '/sales',
    title: 'Sales History',
    subtitle: 'Bills, receipts & tax records',
    icon: Receipt,
    iconBg: 'bg-amber-50',
    iconColor: 'text-amber-600',
  },
  {
    href: '/suppliers',
    title: 'Suppliers',
    subtitle: 'Distributors & credit payables',
    icon: Building2,
    iconBg: 'bg-blue-50',
    iconColor: 'text-blue-600',
  },
  {
    href: '/customers',
    title: 'Customers',
    subtitle: 'Patient profiles & credit dues',
    icon: Users,
    iconBg: 'bg-purple-50',
    iconColor: 'text-purple-600',
  },
  {
    href: '/returns',
    title: 'Returns',
    subtitle: 'Sales & purchase returns',
    icon: RotateCcw,
    iconBg: 'bg-rose-50',
    iconColor: 'text-rose-600',
  },
  {
    href: '/reports',
    title: 'Reports & Analytics',
    subtitle: 'GST, profit & stock reports',
    icon: BarChart3,
    iconBg: 'bg-amber-50',
    iconColor: 'text-amber-600',
  },
  {
    href: '/staff',
    title: 'Staff & Roles',
    subtitle: 'Team access & permissions',
    icon: UserCheck,
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-600',
  },
  {
    href: '/notifications',
    title: 'Notifications',
    subtitle: 'Expiry & reorder alerts',
    icon: Bell,
    iconBg: 'bg-rose-50',
    iconColor: 'text-rose-600',
  },
  {
    href: '/settings',
    title: 'Settings',
    subtitle: 'Store profile & preferences',
    icon: Settings,
    iconBg: 'bg-slate-100',
    iconColor: 'text-slate-600',
  },
];

export default function DashboardPage() {
  const router = useRouter();
  const { store, user } = useAuth();
  const { refreshTrigger } = useRealtime();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [nearExpiryBatches, setNearExpiryBatches] = useState<Batch[]>([]);
  const [lowStockBatches, setLowStockBatches] = useState<Batch[]>([]);
  const [recentSales, setRecentSales] = useState<SaleInvoice[]>([]);
  const [chartMode, setChartMode] = useState<'area' | 'bar'>('area');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    try {
      const [statsData, nearExp, lowStock, salesData] = await Promise.all([
        api.getDashboardStats(),
        api.getNearExpiryBatches(90),
        api.getLowStockBatches(),
        api.getSales().catch(() => [] as SaleInvoice[]),
      ]);

      setStats(statsData);
      setNearExpiryBatches(nearExp.slice(0, 5));
      setLowStockBatches(lowStock.slice(0, 5));
      setRecentSales(Array.isArray(salesData) ? salesData.slice(0, 5) : []);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(() => {
      fetchDashboardData();
    }, 15000);
    return () => clearInterval(interval);
  }, [fetchDashboardData]);

  useEffect(() => {
    if (refreshTrigger > 0) {
      fetchDashboardData();
    }
  }, [refreshTrigger, fetchDashboardData]);

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const visibleOperations = useMemo(
    () => OPERATION_CARDS.filter((card) => canAccessRoute(user?.role, card.href)),
    [user?.role]
  );

  const weeklyRevenue = useMemo(() => {
    if (!stats?.dailySalesChart) return 0;
    return stats.dailySalesChart.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  }, [stats?.dailySalesChart]);

  const todayRevenue = stats?.todaySalesAmount ?? stats?.todayRevenue ?? 0;
  const totalOutstanding = (stats?.customerOutstanding ?? 0) + (stats?.supplierOutstanding ?? 0);
  const collectionPercent =
    todayRevenue + totalOutstanding > 0
      ? Math.round((todayRevenue / (todayRevenue + totalOutstanding)) * 100)
      : 0;

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Loading pharmacy operations metrics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Pharmacy Operations Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time business performance for {store?.name || 'Primary Store'} • DL:{' '}
            {store?.dlNumber || '20B/21B'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleManualRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl shadow-sm transition disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={() => router.push('/pos')}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md shadow-emerald-600/20 transition"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>New POS Bill (F2)</span>
          </button>
        </div>
      </div>

      {/* Row 1: 4 Clean Horizontal Stat Strip Cards (Reference Pattern) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white px-5 py-4 rounded-2xl border border-slate-200/80 border-l-4 border-l-emerald-500 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Today&apos;s Sales</p>
            <p className="text-[10px] text-emerald-600 font-medium mt-0.5">Invoices generated</p>
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats?.todaySalesCount ?? 0}</p>
        </div>

        <div className="bg-white px-5 py-4 rounded-2xl border border-slate-200/80 border-l-4 border-l-emerald-600 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Today&apos;s Revenue</p>
            <p className="text-[10px] text-emerald-600 font-medium mt-0.5">Gross collection</p>
          </div>
          <p className="text-2xl font-bold text-slate-900">{formatCurrency(todayRevenue)}</p>
        </div>

        <div className="bg-white px-5 py-4 rounded-2xl border border-slate-200/80 border-l-4 border-l-blue-500 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Catalog SKUs</p>
            <p className="text-[10px] text-slate-400 font-medium mt-0.5">Registered drugs</p>
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats?.totalMedicines ?? 0}</p>
        </div>

        <div className="bg-white px-5 py-4 rounded-2xl border border-slate-200/80 border-l-4 border-l-amber-500 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Stock &amp; Expiry Alerts</p>
            <p className="text-[10px] text-amber-600 font-medium mt-0.5">
              {stats?.lowStockCount ?? 0} low • {stats?.nearExpiryCount ?? 0} expiring
            </p>
          </div>
          <p className="text-2xl font-bold text-amber-600">
            {(stats?.lowStockCount ?? 0) + (stats?.nearExpiryCount ?? 0)}
          </p>
        </div>
      </div>

      {/* Row 2: Pharmacy Operations 4-Column Quick Action Grid (Reference Pattern) */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <LayoutGrid className="w-4 h-4 text-emerald-600" />
          <h2 className="text-sm font-bold text-slate-900">Pharmacy Operations</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {visibleOperations.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.href}
                onClick={() => router.push(card.href)}
                className="group bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-emerald-200 transition-all flex items-center justify-between text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl ${card.iconBg} ${card.iconColor} flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate group-hover:text-emerald-700 transition-colors">
                      {card.title}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{card.subtitle}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all flex-shrink-0 ml-2" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Row 3: Asymmetric 2-Column Content Grid (Reference Pattern) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Main Column (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* 7-Day Sales & Revenue Overview Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900">7-Day Sales &amp; Revenue Overview</h2>
                  <p className="text-[11px] text-slate-500">Daily gross turnover in INR (₹)</p>
                </div>
              </div>

              {/* Pill Toggle (Reference Pattern) */}
              <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setChartMode('area')}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                    chartMode === 'area'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Trend
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('bar')}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg transition ${
                    chartMode === 'bar'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Daily Bars
                </button>
              </div>
            </div>

            {/* 4 Mini Summary Tiles Inside Card (Reference Pattern) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
              <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-3">
                <p className="text-base font-bold text-emerald-700">{formatCurrency(todayRevenue)}</p>
                <p className="text-[11px] text-emerald-600 font-medium mt-0.5">Today Revenue</p>
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                <p className="text-base font-bold text-slate-900">{stats?.todaySalesCount ?? 0}</p>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5">Today Bills</p>
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                <p className="text-base font-bold text-slate-900">{formatCurrency(weeklyRevenue)}</p>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5">7-Day Total</p>
              </div>
              <div className="bg-purple-50/60 border border-purple-100 rounded-xl p-3">
                <p className="text-base font-bold text-purple-700">{stats?.activeCustomersCount ?? 0}</p>
                <p className="text-[11px] text-purple-600 font-medium mt-0.5">Customers</p>
              </div>
            </div>

            {/* Chart */}
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartMode === 'area' ? (
                  <AreaChart
                    data={stats?.dailySalesChart || []}
                    margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#059669" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#059669" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip
                      formatter={(val: any) => [formatCurrency(Number(val)), 'Revenue']}
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderRadius: '12px',
                        color: '#FFF',
                        fontSize: '12px',
                        border: 'none',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="amount"
                      stroke="#059669"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#revenueGrad)"
                    />
                  </AreaChart>
                ) : (
                  <BarChart
                    data={stats?.dailySalesChart || []}
                    margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip
                      formatter={(val: any) => [formatCurrency(Number(val)), 'Revenue']}
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderRadius: '12px',
                        color: '#FFF',
                        fontSize: '12px',
                        border: 'none',
                      }}
                    />
                    <Bar dataKey="amount" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>

            {/* Embedded Batches Nearing Expiration Table (Reference Class-wise table pattern) */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-rose-500" />
                  <h3 className="text-xs font-bold text-slate-900">
                    Batches Nearing Expiration (&lt; 90 Days)
                  </h3>
                </div>
                <button
                  onClick={() => router.push('/inventory?filter=near-expiry')}
                  className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-1"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-[11px] text-slate-500 bg-slate-50/80 uppercase border-b border-slate-100">
                    <tr>
                      <th className="py-2 px-3 rounded-l-lg">Medicine</th>
                      <th className="py-2 px-3">Batch</th>
                      <th className="py-2 px-3">Expiry</th>
                      <th className="py-2 px-3 text-right rounded-r-lg">Units</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {nearExpiryBatches.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-slate-400">
                          No batches nearing expiration
                        </td>
                      </tr>
                    ) : (
                      nearExpiryBatches.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-2.5 px-3 font-semibold text-slate-800">{b.medicineName}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">{b.batchNumber}</td>
                          <td className="py-2.5 px-3 font-medium text-rose-600">{b.expiryDate}</td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900">{b.quantity}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Low Stock Watchlist Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <h2 className="text-sm font-bold text-slate-900">Low Stock Reorder Alerts</h2>
              </div>
              <button
                onClick={() => router.push('/inventory?filter=low-stock')}
                className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-1"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[11px] text-slate-500 bg-slate-50/80 uppercase border-b border-slate-100">
                  <tr>
                    <th className="py-2 px-3 rounded-l-lg">Medicine</th>
                    <th className="py-2 px-3">Supplier</th>
                    <th className="py-2 px-3 text-right rounded-r-lg">Remaining Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lowStockBatches.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-6 text-center text-slate-400">
                        Stock levels are healthy across all medicines
                      </td>
                    </tr>
                  ) : (
                    lowStockBatches.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3 font-semibold text-slate-800">{b.medicineName}</td>
                        <td className="py-2.5 px-3 text-slate-500">
                          {b.supplierName || 'Primary Distributor'}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                            {b.quantity} left
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Side Column (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Revenue & Dues Status Card (Reference Fee Collection Status Pattern) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Wallet className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">Collection &amp; Dues Status</h2>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5">
              {/* Clean Donut Ring */}
              <div className="relative w-24 h-24 flex-shrink-0 flex items-center justify-center">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="#F1F5F9"
                    strokeWidth="12"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={`${(collectionPercent / 100) * 238.76} 238.76`}
                  />
                </svg>
                <span className="absolute text-base font-bold text-slate-900">{collectionPercent}%</span>
              </div>

              {/* Status Pills */}
              <div className="flex-1 w-full space-y-2.5">
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-emerald-50/80 border border-emerald-100">
                  <span className="flex items-center gap-2 text-xs font-medium text-emerald-800">
                    <span className="w-2 h-2 rounded-full bg-emerald-600" />
                    Collected Today
                  </span>
                  <span className="text-xs font-bold text-emerald-900">
                    {formatCurrency(todayRevenue)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-amber-50/80 border border-amber-100">
                  <span className="flex items-center gap-2 text-xs font-medium text-amber-800">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    Outstanding Dues
                  </span>
                  <span className="text-xs font-bold text-amber-900">
                    {formatCurrency(totalOutstanding)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Verification & Alert Queue Card (Reference Verification Queue Pattern) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
            <div className="flex items-center gap-2 mb-1">
              <ShieldAlert className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">Verification &amp; Alert Queue</h2>
            </div>
            <p className="text-[11px] text-slate-500 mb-4">
              Items requiring prompt pharmacist or administrator review
            </p>

            <div className="space-y-2.5">
              <button
                onClick={() => router.push('/inventory?filter=near-expiry')}
                className="w-full flex items-center justify-between p-3.5 rounded-xl bg-rose-50/60 border border-rose-100 hover:bg-rose-50 transition text-left group"
              >
                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">Near Expiry Batches</p>
                    <p className="text-[11px] text-rose-600">
                      {stats?.nearExpiryCount ?? 0} batches expiring within 90 days
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-rose-400 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                onClick={() => router.push('/inventory?filter=low-stock')}
                className="w-full flex items-center justify-between p-3.5 rounded-xl bg-amber-50/60 border border-amber-100 hover:bg-amber-50 transition text-left group"
              >
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">Low Stock Reorder Items</p>
                    <p className="text-[11px] text-amber-700">
                      {stats?.lowStockCount ?? 0} items below reorder level
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-amber-400 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                onClick={() => router.push('/notifications')}
                className="w-full flex items-center justify-between p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-100 hover:bg-emerald-50 transition text-left group"
              >
                <div className="flex items-center gap-3">
                  <IndianRupee className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">Credit &amp; Payment Alerts</p>
                    <p className="text-[11px] text-emerald-700">
                      Review customer &amp; supplier notifications
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-emerald-400 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </div>

          {/* Fast-Moving Medicines */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 mb-0.5">Fast-Moving Medicines</h2>
            <p className="text-[11px] text-slate-500 mb-4">Top 5 by dispensed units this week</p>

            <div className="space-y-2.5">
              {!stats?.topMedicines || stats.topMedicines.length === 0 ? (
                <div className="py-8 text-center text-slate-400">
                  <p className="text-xs font-medium text-slate-500">No sales recorded yet</p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Dispensed medicines will appear here as billing occurs
                  </p>
                </div>
              ) : (
                stats.topMedicines.slice(0, 5).map((med, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 border border-slate-100"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{med.name}</p>
                        <p className="text-[10px] text-slate-500">{med.brandName || 'Generics'}</p>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0 ml-2">
                      <p className="font-bold text-slate-800">{med.quantity} packs</p>
                      <p className="text-[10px] text-slate-500">{formatCurrency(med.revenue)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Store Updates (Reference Recent School Updates Pattern) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500" />
                <h2 className="text-sm font-bold text-slate-900">Recent Store Updates</h2>
              </div>
              <button
                onClick={() => router.push('/sales')}
                className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold"
              >
                All Sales
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {recentSales.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-xs font-medium text-slate-500">No recent updates yet</p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    New POS bills and store activities will appear here
                  </p>
                </div>
              ) : (
                recentSales.map((sale) => (
                  <div key={sale.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate">
                        Invoice {sale.invoiceNumber} • {sale.customerName || 'Walk-in Customer'}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {sale.paymentMethod} • {new Date(sale.saleDate || sale.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 flex-shrink-0">
                      {formatCurrency(sale.totalAmount)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
