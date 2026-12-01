// src/lib/permissions.ts

import { UserRole } from '@/types';

/**
 * Standard Role Permissions Mapping aligned with Role Permissions Reference:
 * - ADMIN: All permissions — Full system access
 * - PHARMACIST: Medicines, Inventory, Sales (POS), Purchases, Reports, Customers
 * - CASHIER: Sales (POS), Customers, View Inventory
 * - INVENTORY_MANAGER: Inventory, Medicines, Purchases, Suppliers
 * - ACCOUNTANT: Reports, View Sales, View Purchases, GST Reports
 */
export const ROUTE_PERMISSIONS: Record<string, UserRole[]> = {
  '/dashboard': ['ADMIN', 'PHARMACIST', 'CASHIER', 'INVENTORY_MANAGER', 'ACCOUNTANT'],
  '/profile': ['ADMIN', 'PHARMACIST', 'CASHIER', 'INVENTORY_MANAGER', 'ACCOUNTANT'],
  '/pos': ['ADMIN', 'PHARMACIST', 'CASHIER'],
  '/sales': ['ADMIN', 'PHARMACIST', 'CASHIER', 'ACCOUNTANT'],
  '/inventory': ['ADMIN', 'PHARMACIST', 'CASHIER', 'INVENTORY_MANAGER'],
  '/medicines': ['ADMIN', 'PHARMACIST', 'INVENTORY_MANAGER'],
  '/purchases': ['ADMIN', 'PHARMACIST', 'INVENTORY_MANAGER', 'ACCOUNTANT'],
  '/suppliers': ['ADMIN', 'INVENTORY_MANAGER'],
  '/customers': ['ADMIN', 'PHARMACIST', 'CASHIER'],
  '/returns': ['ADMIN', 'PHARMACIST', 'CASHIER', 'INVENTORY_MANAGER'],
  '/reports': ['ADMIN', 'PHARMACIST', 'ACCOUNTANT'],
  '/staff': ['ADMIN'],
  '/settings': ['ADMIN'],
  '/notifications': ['ADMIN', 'PHARMACIST', 'CASHIER', 'INVENTORY_MANAGER', 'ACCOUNTANT'],
};

export function canAccessRoute(role: UserRole | any | undefined, pathname: string): boolean {
  if (!role) return false;
  const roleType = (typeof role === 'object' && role !== null ? role.type || role.name : role) as UserRole;
  if (roleType === 'ADMIN') return true; // Full system access

  // Normalize path (ignore trailing slashes, extract root path)
  const cleanPath = pathname.split('?')[0].replace(/\/+$/, '') || '/';

  // Check exact route or prefix
  const matchedRoute = Object.keys(ROUTE_PERMISSIONS).find(
    (route) => cleanPath === route || cleanPath.startsWith(`${route}/`)
  );

  if (!matchedRoute) return true; // Unprotected route
  return ROUTE_PERMISSIONS[matchedRoute].includes(roleType);
}

export function getAllowedNavItems<T extends { href: string }>(items: T[], role: UserRole | any | undefined): T[] {
  if (!role) return [];
  const roleType = (typeof role === 'object' && role !== null ? role.type || role.name : role) as UserRole;
  if (roleType === 'ADMIN') return items;
  return items.filter((item) => canAccessRoute(roleType, item.href));
}
