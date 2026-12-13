// src/types/index.ts

export type UserRole = 'ADMIN' | 'PHARMACIST' | 'CASHIER' | 'INVENTORY_MANAGER' | 'ACCOUNTANT';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  storeId: string;
  storeName: string;
  phone?: string;
  isActive: boolean;
  avatar?: string;
}

export interface Store {
  id: string;
  name: string;
  branchCode: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  gstin: string;
  dlNumber: string; // Drug License Number (e.g., 20B/21B)
}

export type PrescriptionType = 'OTC' | 'SCHEDULE_H' | 'SCHEDULE_H1' | 'SCHEDULE_X';

export interface Medicine {
  id: string;
  name: string;
  genericName: string;
  brandName: string;
  manufacturer: string;
  category: string;
  dosageForm: string; // Tablet, Capsule, Syrup, Injection, Ointment, etc.
  strength: string; // e.g., 500mg, 650mg, 100ml
  packSize: string; // e.g., 10 Tablets / Strip, 100ml Bottle
  barcode?: string; // EAN/barcode for POS scan
  hsnCode: string; // e.g., 30049099
  gstRate: number; // 0, 5, 12, 18 (%)
  prescriptionRequired: boolean;
  prescriptionType: PrescriptionType;
  reorderLevel: number;
  rackLocation?: string;
  isActive: boolean;
  totalStock?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Batch {
  id: string;
  medicineId: string;
  medicineName?: string;
  genericName?: string;
  batchNumber: string;
  expiryDate: string; // YYYY-MM-DD
  manufacturingDate?: string;
  mrp: number; // Maximum Retail Price
  purchasePrice: number; // Purchase rate per pack
  sellingPrice: number; // Selling price (usually <= MRP)
  quantity: number; // Available stock quantity
  initialQuantity?: number;
  gstRate: number;
  supplierId?: string;
  supplierName?: string;
  status?: 'NORMAL' | 'LOW_STOCK' | 'NEAR_EXPIRY' | 'EXPIRED' | 'OUT_OF_STOCK';
  daysToExpiry?: number;
}

export interface StockAdjustment {
  id: string;
  medicineId: string;
  medicineName: string;
  batchId: string;
  batchNumber: string;
  previousQuantity: number;
  adjustedQuantity: number; // difference (+ or -)
  newQuantity: number;
  reason: 'DAMAGED' | 'EXPIRED' | 'AUDIT_CORRECTION' | 'THEFT' | 'CUSTOMER_RETURN' | 'OTHER';
  adjustedBy: string;
  adjustedByName: string;
  createdAt: string;
  notes?: string;
}

export interface Supplier {
  id: string;
  name: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  gstin: string;
  dlNumber: string;
  creditDays: number;
  outstandingBalance: number;
  totalPurchases: number;
  isActive: boolean;
  createdAt: string;
}

export interface SupplierPayment {
  id: string;
  supplierId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: 'CASH' | 'NEFT_RTGS' | 'UPI' | 'CHEQUE';
  referenceNumber: string;
  notes?: string;
}

export interface PurchaseItem {
  medicineId: string;
  medicineName: string;
  genericName?: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  freeQuantity?: number; // e.g. 10 + 1 scheme
  purchasePrice: number;
  mrp: number;
  sellingPrice: number;
  gstRate: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  totalAmount: number;
}

export interface PurchaseInvoice {
  id: string;
  invoiceNumber: string; // Supplier's invoice number
  purchaseOrderNumber?: string;
  supplierId: string;
  supplierName: string;
  supplierGstin?: string;
  purchaseDate: string;
  invoiceDate?: string;
  dueDate: string;
  items: PurchaseItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount?: number;
  taxableAmount: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal?: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  paymentStatus: 'PAID' | 'PARTIAL' | 'UNPAID';
  paymentMethod?: string;
  notes?: string;
  receivedBy: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  creditLimit?: number;
  currentCreditBalance?: number;
  doctorName?: string;
  doctorRegNo?: string;
  outstandingBalance: number;
  totalVisits: number;
  totalSpent: number;
  notes?: string;
  createdAt: string;
}

export interface CustomerLedgerEntry {
  id: string;
  customerId: string;
  date: string;
  type: 'SALE' | 'PAYMENT' | 'RETURN';
  referenceId: string;
  description: string;
  debit: number; // charges
  credit: number; // payments
  balance: number;
}

export interface SaleItem {
  medicineId: string;
  medicineName: string;
  genericName?: string;
  batchId: string;
  batchNumber: string;
  expiryDate: string;
  packSize?: string;
  hsnCode: string;
  mrp: number;
  sellingPrice: number;
  quantity: number; // packs or units
  discountPercent: number;
  discountAmount: number;
  gstRate: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  totalAmount: number;
  prescriptionRequired?: boolean;
}

export type PaymentMethod = 'CASH' | 'UPI' | 'CARD' | 'SPLIT' | 'CREDIT';

export interface SaleInvoice {
  id: string;
  invoiceNumber: string;
  saleDate: string;
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  patientName?: string;
  doctorName?: string;
  doctorRegNo?: string;
  doctorRegNumber?: string;
  items: SaleItem[];
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  taxAmount?: number;
  taxableAmount: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal?: number;
  roundOff: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  paidAmount?: number;
  changeGiven: number;
  paymentStatus: 'COMPLETED' | 'PENDING' | 'REFUNDED';
  billedBy: string;
  billedByName: string;
  createdAt: string;
}

export interface ReturnItem {
  saleItemId?: string;
  medicineId: string;
  medicineName: string;
  batchNumber: string;
  quantity: number;
  unitPrice: number;
  refundAmount: number;
  reason: 'EXPIRED' | 'DAMAGED' | 'WRONG_ITEM' | 'DOCTOR_STOPPED' | 'NOT_NEEDED';
  restock: boolean;
}

export interface ReturnInvoice {
  id: string;
  returnNumber: string;
  originalInvoiceId: string;
  originalInvoiceNumber: string;
  customerName: string;
  customerPhone?: string;
  returnDate: string;
  items: ReturnItem[];
  totalRefundAmount: number;
  refundMethod: 'CASH' | 'CREDIT_NOTE' | 'UPI';
  processedBy: string;
  notes?: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'LOW_STOCK' | 'NEAR_EXPIRY' | 'EXPIRED' | 'NEW_SALE' | 'NEW_PURCHASE' | 'PAYMENT_DUE' | 'SYSTEM' | 'SYSTEM_ALERT';
  timestamp: string;
  read: boolean;
  link?: string;
}

export interface DashboardStats {
  todaySalesCount: number;
  todayRevenue: number;
  todaySalesAmount?: number;
  totalMedicines: number;
  lowStockCount: number;
  nearExpiryCount: number;
  expiredCount: number;
  activeCustomersCount: number;
  totalPurchasesToday: number;
  supplierOutstanding: number;
  customerOutstanding: number;
  salesGrowthPercent: number;
  revenueGrowthPercent: number;
  dailySalesChart?: { date: string; amount: number }[];
  topMedicines?: { name: string; brandName?: string; quantity: number; revenue: number }[];
}
