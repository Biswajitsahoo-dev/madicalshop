// src/components/layout/Sidebar.tsx
'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingCart,
  Boxes,
  Pill,
  Truck,
  Building2,
  Users,
  RotateCcw,
  BarChart3,
  Receipt,
  UserCheck,
  UserCircle,
  Bell,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Search,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import { canAccessRoute } from '@/lib/permissions';

interface SidebarProps {
  isOpen: boolean;
  onClose?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  highlight?: boolean;
  hasBadge?: boolean;
}

interface NavGroup {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items: NavItem[];
}

export const TOP_NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/pos', label: 'POS & Billing', icon: ShoppingCart, highlight: true },
];

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'inventory',
    label: 'Inventory & Catalog',
    icon: Boxes,
    items: [
      { href: '/inventory', label: 'Inventory', icon: Boxes },
      { href: '/medicines', label: 'Medicine Master', icon: Pill },
      { href: '/purchases', label: 'Purchases', icon: Truck },
    ],
  },
  {
    id: 'sales',
    label: 'Sales & Parties',
    icon: Receipt,
    items: [
      { href: '/sales', label: 'Sales History', icon: Receipt },
      { href: '/suppliers', label: 'Suppliers', icon: Building2 },
      { href: '/customers', label: 'Customers', icon: Users },
      { href: '/returns', label: 'Returns', icon: RotateCcw },
    ],
  },
  {
    id: 'admin',
    label: 'Reports & Admin',
    icon: BarChart3,
    items: [
      { href: '/reports', label: 'Reports & Analytics', icon: BarChart3 },
      { href: '/staff', label: 'Staff & Roles', icon: UserCheck },
      { href: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export const BOTTOM_NAV_ITEMS: NavItem[] = [
  { href: '/notifications', label: 'Notifications', icon: Bell, hasBadge: true },
  { href: '/profile', label: 'My Profile', icon: UserCircle },
];

export const NAV_ITEMS: NavItem[] = [
  ...TOP_NAV_ITEMS,
  ...NAV_GROUPS.flatMap((g) => g.items),
  ...BOTTOM_NAV_ITEMS,
];

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  isCollapsed = false,
  onToggleCollapse,
}) => {
  const pathname = usePathname();
  const { store, user } = useAuth();
  const { unreadCount } = useNotifications();
  const [menuSearch, setMenuSearch] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    inventory: true,
    sales: true,
    admin: true,
  });

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const normalizedQuery = menuSearch.trim().toLowerCase();

  const visibleTopItems = useMemo(
    () =>
      TOP_NAV_ITEMS.filter(
        (item) =>
          canAccessRoute(user?.role, item.href) &&
          (!normalizedQuery || item.label.toLowerCase().includes(normalizedQuery))
      ),
    [user?.role, normalizedQuery]
  );

  const visibleGroups = useMemo(
    () =>
      NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter(
          (item) =>
            canAccessRoute(user?.role, item.href) &&
            (!normalizedQuery ||
              item.label.toLowerCase().includes(normalizedQuery) ||
              group.label.toLowerCase().includes(normalizedQuery))
        ),
      })).filter((group) => group.items.length > 0),
    [user?.role, normalizedQuery]
  );

  const visibleBottomItems = useMemo(
    () =>
      BOTTOM_NAV_ITEMS.filter(
        (item) =>
          canAccessRoute(user?.role, item.href) &&
          (!normalizedQuery || item.label.toLowerCase().includes(normalizedQuery))
      ),
    [user?.role, normalizedQuery]
  );

  const renderNavLink = (item: NavItem) => {
    const Icon = item.icon;
    const isActive =
      pathname === item.href ||
      (item.href !== '/dashboard' && pathname.startsWith(item.href));

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onClose}
        title={isCollapsed ? item.label : undefined}
        className={cn(
          'flex items-center text-xs font-medium rounded-xl transition-all group relative',
          isCollapsed ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2',
          isActive
            ? 'bg-emerald-50 text-emerald-700 font-semibold'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
          item.highlight && !isActive && 'text-emerald-700 bg-emerald-50/40 hover:bg-emerald-50'
        )}
      >
        <div className={cn('flex items-center gap-2.5', isCollapsed && 'justify-center')}>
          <Icon
            className={cn(
              'w-4 h-4 transition-colors flex-shrink-0',
              isActive ? 'text-emerald-600' : 'text-slate-400 group-hover:text-slate-600',
              item.highlight && 'text-emerald-600'
            )}
          />
          {!isCollapsed && <span className="truncate">{item.label}</span>}
        </div>

        {/* Badges when expanded */}
        {!isCollapsed && item.hasBadge && unreadCount > 0 && (
          <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-red-500 text-white leading-none">
            {unreadCount}
          </span>
        )}
        {!isCollapsed && item.highlight && !isActive && (
          <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-600 px-1.5 py-0.5 bg-emerald-100/60 rounded-md">
            Quick
          </span>
        )}

        {/* Badge dot when collapsed */}
        {isCollapsed && item.hasBadge && unreadCount > 0 && (
          <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-500" />
        )}
      </Link>
    );
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Main Sidebar */}
      <aside
        className={cn(
          'flex flex-col bg-white border-r border-slate-200 transition-all duration-300 ease-in-out',
          // Mobile: fixed off-canvas overlay
          'fixed inset-y-0 left-0 z-50',
          isOpen ? 'translate-x-0' : '-translate-x-full',
          // Desktop: static in-flow flex item (never overlaps main content!)
          'lg:static lg:inset-auto lg:z-auto lg:translate-x-0 flex-shrink-0',
          // Responsive width
          isCollapsed ? 'lg:w-20 w-64' : 'w-64'
        )}
      >
        {/* Logo & Header */}
        <div
          className={cn(
            'flex items-center h-16 border-b border-slate-100',
            isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
          )}
        >
          <Link
            href="/dashboard"
            className={cn('flex items-center gap-2.5 overflow-hidden', isCollapsed && 'justify-center')}
          >
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-emerald-600 text-white shadow-xs flex-shrink-0">
              <Pill className="w-5 h-5" />
            </div>
            {!isCollapsed && (
              <div className="min-w-0">
                <span className="text-base font-bold tracking-tight text-slate-900 flex items-center gap-1">
                  MediCare{' '}
                  <span className="text-emerald-600 font-semibold text-xs px-1.5 py-0.5 rounded-sm bg-emerald-50 border border-emerald-200">
                    ERP
                  </span>
                </span>
                <p className="text-[10px] text-slate-500 truncate max-w-[130px] font-medium">
                  {store?.branchCode || 'SaaS Pharmacy'}
                </p>
              </div>
            )}
          </Link>

          {/* Mobile Close Button */}
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Outlet Card (Expanded mode only) */}
        {!isCollapsed && (
          <div className="px-3 py-2.5 mx-3 mt-3 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
              <span>CURRENT OUTLET</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <p className="text-xs font-semibold text-slate-800 mt-0.5 truncate">
              {store?.name || 'Main Branch'}
            </p>
            <p className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
              DL: {store?.dlNumber?.split('/')[0] || 'DL-20B'}
            </p>
          </div>
        )}

        {/* Search Menu Input (Expanded mode only, matching reference UI) */}
        {!isCollapsed && (
          <div className="px-3 mt-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Search menu..."
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200/80 rounded-xl text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
              />
              {menuSearch && (
                <button
                  onClick={() => setMenuSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Clear search"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-3 space-y-1.5 overflow-y-auto overflow-x-hidden">
          {/* Top Direct Links */}
          <div className="space-y-0.5">
            {visibleTopItems.map((item) => renderNavLink(item))}
          </div>

          {/* Collapsible Groups */}
          {visibleGroups.map((group) => {
            const GroupIcon = group.icon;
            const isGroupOpen = normalizedQuery ? true : !!openGroups[group.id];
            const hasActiveChild = group.items.some(
              (item) => pathname === item.href || pathname.startsWith(item.href)
            );

            if (isCollapsed) {
              return (
                <div key={group.id} className="pt-1.5 border-t border-slate-100 space-y-0.5">
                  {group.items.map((item) => renderNavLink(item))}
                </div>
              );
            }

            return (
              <div key={group.id} className="pt-1">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className={cn(
                    'w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider rounded-lg transition-colors',
                    hasActiveChild ? 'text-emerald-700' : 'text-slate-400 hover:text-slate-600'
                  )}
                >
                  <span className="flex items-center gap-2 truncate">
                    <GroupIcon className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="truncate">{group.label}</span>
                  </span>
                  <ChevronDown
                    className={cn(
                      'w-3.5 h-3.5 transition-transform duration-200',
                      isGroupOpen ? 'rotate-0' : '-rotate-90'
                    )}
                  />
                </button>
                {isGroupOpen && (
                  <div className="mt-0.5 space-y-0.5">
                    {group.items.map((item) => renderNavLink(item))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Bottom Direct Links */}
          {visibleBottomItems.length > 0 && (
            <div className="pt-1.5 border-t border-slate-100 space-y-0.5">
              {visibleBottomItems.map((item) => renderNavLink(item))}
            </div>
          )}

          {normalizedQuery &&
            visibleTopItems.length === 0 &&
            visibleGroups.length === 0 &&
            visibleBottomItems.length === 0 && (
              <p className="text-[11px] text-slate-400 text-center py-4">
                No menu items match &ldquo;{menuSearch}&rdquo;
              </p>
            )}
        </nav>

        {/* Desktop Collapse Toggle Button */}
        {onToggleCollapse && (
          <div className="hidden lg:flex items-center border-t border-slate-100 px-3 py-2">
            <button
              onClick={onToggleCollapse}
              className={cn(
                'flex items-center gap-2 p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg text-xs font-medium w-full transition',
                isCollapsed ? 'justify-center' : 'justify-start'
              )}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <>
                  <ChevronLeft className="w-4 h-4" />
                  <span className="text-[11px] text-slate-500">Collapse Sidebar</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* User Role Footer - Clickable link to Profile for all roles */}
        <Link
          href="/profile"
          onClick={onClose}
          className="p-3 border-t border-slate-100 bg-slate-50/60 hover:bg-slate-100/90 transition group block"
          title="View & Edit Profile"
        >
          <div className={cn('flex items-center gap-3', isCollapsed && 'justify-center')}>
            <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs flex-shrink-0 group-hover:scale-105 transition-transform">
              {user?.name?.charAt(0) || 'U'}
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-800 truncate group-hover:text-emerald-700 transition-colors">
                  {user?.name || 'Operator'}
                </p>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-medium text-emerald-600 uppercase tracking-wider">
                    {typeof user?.role === 'object' && user?.role !== null
                      ? (user.role as any).type || (user.role as any).name || 'PHARMACIST'
                      : user?.role || 'PHARMACIST'}
                  </span>
                  <span className="text-[10px] text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    Profile →
                  </span>
                </div>
              </div>
            )}
          </div>
        </Link>
      </aside>
    </>
  );
};
