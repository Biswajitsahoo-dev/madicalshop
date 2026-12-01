// src/lib/mock-db.ts

import { Medicine, Batch, Supplier, Customer, SaleInvoice, PurchaseInvoice, ReturnInvoice, NotificationItem, User, Store } from '@/types';

export const CURRENT_STORE: Store = {
  id: 'store-1',
  name: 'MediCare Pharmacy - Indiranagar Main',
  branchCode: 'BLR-IND-01',
  address: '#458, 100 Feet Road, HAL 2nd Stage, Indiranagar',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560038',
  phone: '+91 80 2525 8899',
  gstin: '29ABCDE1234F1Z5',
  dlNumber: 'KA-B1-20B-184920 / 21B-184921',
};

export const INITIAL_USERS: User[] = [
  {
    id: 'user-admin',
    name: 'Rajesh Sharma',
    email: 'admin@medicare.in',
    role: 'ADMIN',
    storeId: 'store-1',
    storeName: CURRENT_STORE.name,
    phone: '+91 98450 12345',
    isActive: true,
  },
  {
    id: 'user-pharma',
    name: 'Priya Sundaram (Reg. Pharmacist)',
    email: 'pharmacist@medicare.in',
    role: 'PHARMACIST',
    storeId: 'store-1',
    storeName: CURRENT_STORE.name,
    phone: '+91 98450 67890',
    isActive: true,
  },
  {
    id: 'user-billing',
    name: 'Anil Kumar (Cashier)',
    email: 'cashier@medicare.in',
    role: 'CASHIER',
    storeId: 'store-1',
    storeName: CURRENT_STORE.name,
    phone: '+91 98450 54321',
    isActive: true,
  },
  {
    id: 'user-inv',
    name: 'Kavitha Ramesh',
    email: 'inventory@medicare.in',
    role: 'INVENTORY_MANAGER',
    storeId: 'store-1',
    storeName: CURRENT_STORE.name,
    phone: '+91 98450 99887',
    isActive: true,
  },
  {
    id: 'user-acct',
    name: 'Suresh Iyer (Accountant)',
    email: 'accountant@medicare.in',
    role: 'ACCOUNTANT',
    storeId: 'store-1',
    storeName: CURRENT_STORE.name,
    phone: '+91 98450 77665',
    isActive: true,
  },
];

// Clean empty database with zero demo / dummy records
export const INITIAL_MEDICINES: Medicine[] = [];
export const INITIAL_BATCHES: Batch[] = [];
export const INITIAL_SUPPLIERS: Supplier[] = [];
export const INITIAL_CUSTOMERS: Customer[] = [];
export const INITIAL_SALES: SaleInvoice[] = [];
export const INITIAL_PURCHASES: PurchaseInvoice[] = [];
export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];
