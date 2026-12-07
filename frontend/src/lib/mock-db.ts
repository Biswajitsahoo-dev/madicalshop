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

// Clean empty database with zero demo / dummy records
export const INITIAL_USERS: User[] = [];
export const INITIAL_MEDICINES: Medicine[] = [];
export const INITIAL_BATCHES: Batch[] = [];
export const INITIAL_SUPPLIERS: Supplier[] = [];
export const INITIAL_CUSTOMERS: Customer[] = [];
export const INITIAL_SALES: SaleInvoice[] = [];
export const INITIAL_PURCHASES: PurchaseInvoice[] = [];
export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];
