// src/lib/api.ts

import {
  Medicine,
  Batch,
  StockAdjustment,
  Supplier,
  SupplierPayment,
  PurchaseInvoice,
  Customer,
  CustomerLedgerEntry,
  SaleInvoice,
  ReturnInvoice,
  DashboardStats,
  User,
} from '@/types';
import {
  INITIAL_MEDICINES,
  INITIAL_BATCHES,
  INITIAL_SUPPLIERS,
  INITIAL_CUSTOMERS,
  INITIAL_SALES,
  INITIAL_PURCHASES,
  INITIAL_USERS,
} from './mock-db';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

class ApiClient {
  private token: string | null = null;
  public isBackendOnline: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('medicare_jwt_token');
      this.initializeLocalStorage();
    }
  }

  public setToken(token: string | null) {
    this.token = token;
    if (typeof window !== 'undefined') {
      if (token) {
        localStorage.setItem('medicare_jwt_token', token);
      } else {
        localStorage.removeItem('medicare_jwt_token');
        localStorage.removeItem('medicare_refresh_token');
      }
    }
  }

  public setRefreshToken(refreshToken: string | null) {
    if (typeof window !== 'undefined') {
      if (refreshToken) {
        localStorage.setItem('medicare_refresh_token', refreshToken);
      } else {
        localStorage.removeItem('medicare_refresh_token');
      }
    }
  }

  public getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('medicare_refresh_token');
  }

  public getToken(): string | null {
    if (!this.token && typeof window !== 'undefined') {
      this.token = localStorage.getItem('medicare_jwt_token');
    }
    return this.token;
  }

  private initializeLocalStorage() {
    if (typeof window === 'undefined') return;

    // Ensure all demo data is completely purged from localStorage
    const demoPurgedVersion = 'medicare_clean_zero_demo_v1';
    if (!localStorage.getItem(demoPurgedVersion)) {
      localStorage.setItem('medicare_medicines', JSON.stringify([]));
      localStorage.setItem('medicare_batches', JSON.stringify([]));
      localStorage.setItem('medicare_suppliers', JSON.stringify([]));
      localStorage.setItem('medicare_customers', JSON.stringify([]));
      localStorage.setItem('medicare_sales', JSON.stringify([]));
      localStorage.setItem('medicare_purchases', JSON.stringify([]));
      localStorage.setItem('medicare_returns', JSON.stringify([]));
      localStorage.setItem('medicare_adjustments', JSON.stringify([]));
      localStorage.setItem(demoPurgedVersion, 'true');
    }

    const storedMeds = this.getLocalData<Medicine[]>('medicare_medicines', []);
    if (storedMeds.some(m => m.id?.startsWith('med-') || m.barcode?.startsWith('89012345600') || m.name?.includes('Augmentin') || m.name?.includes('Dolo 650'))) {
      localStorage.setItem('medicare_medicines', JSON.stringify([]));
      localStorage.setItem('medicare_batches', JSON.stringify([]));
      localStorage.setItem('medicare_suppliers', JSON.stringify([]));
      localStorage.setItem('medicare_customers', JSON.stringify([]));
      localStorage.setItem('medicare_sales', JSON.stringify([]));
      localStorage.setItem('medicare_purchases', JSON.stringify([]));
    }

    if (!localStorage.getItem('medicare_medicines')) {
      localStorage.setItem('medicare_medicines', JSON.stringify(INITIAL_MEDICINES));
    }
    if (!localStorage.getItem('medicare_batches')) {
      localStorage.setItem('medicare_batches', JSON.stringify(INITIAL_BATCHES));
    }
    if (!localStorage.getItem('medicare_suppliers')) {
      localStorage.setItem('medicare_suppliers', JSON.stringify(INITIAL_SUPPLIERS));
    }
    if (!localStorage.getItem('medicare_customers')) {
      localStorage.setItem('medicare_customers', JSON.stringify(INITIAL_CUSTOMERS));
    }
    if (!localStorage.getItem('medicare_sales')) {
      localStorage.setItem('medicare_sales', JSON.stringify(INITIAL_SALES));
    }
    if (!localStorage.getItem('medicare_purchases')) {
      localStorage.setItem('medicare_purchases', JSON.stringify(INITIAL_PURCHASES));
    }
    if (!localStorage.getItem('medicare_returns')) {
      localStorage.setItem('medicare_returns', JSON.stringify([]));
    }
    if (!localStorage.getItem('medicare_adjustments')) {
      localStorage.setItem('medicare_adjustments', JSON.stringify([]));
    }
    const cleanStaffVersion = 'medicare_clean_staff_admin_only_v1';
    if (!localStorage.getItem(cleanStaffVersion)) {
      const existingUsers = this.getLocalData<User[]>('medicare_users', INITIAL_USERS);
      const demoStaffEmails = new Set([
        'pharmacist@medicare.in',
        'cashier@medicare.in',
        'inventory@medicare.in',
        'accountant@medicare.in',
      ]);
      const filtered = existingUsers.filter(
        (u) => !demoStaffEmails.has((u.email || '').toLowerCase())
      );
      localStorage.setItem(
        'medicare_users',
        JSON.stringify(filtered.length > 0 ? filtered : INITIAL_USERS)
      );
      localStorage.setItem(cleanStaffVersion, 'true');
    } else if (!localStorage.getItem('medicare_users')) {
      localStorage.setItem('medicare_users', JSON.stringify(INITIAL_USERS));
    }
    if (!localStorage.getItem('medicare_passwords_cleaned_v1')) {
      localStorage.setItem('medicare_passwords', JSON.stringify({}));
      localStorage.setItem('medicare_passwords_cleaned_v1', 'true');
    } else if (!localStorage.getItem('medicare_passwords')) {
      localStorage.setItem('medicare_passwords', JSON.stringify({}));
    }
  }

  public getStoredPassword(email: string): string {
    const passwords = this.getLocalData<Record<string, string>>('medicare_passwords', {});
    const key = email.toLowerCase().trim();
    return passwords[key] || '';
  }

  public setStoredPassword(email: string, newPassword: string): void {
    const passwords = this.getLocalData<Record<string, string>>('medicare_passwords', {});
    const key = email.toLowerCase().trim();
    passwords[key] = newPassword;
    this.setLocalData('medicare_passwords', passwords);
  }

  private getLocalData<T>(key: string, defaultVal: T): T {
    if (typeof window === 'undefined') return defaultVal;
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : defaultVal;
    } catch {
      return defaultVal;
    }
  }

  private setLocalData<T>(key: string, data: T) {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.warn('Failed to save to localStorage', e);
    }
  }

  private async tryRefreshToken(): Promise<string | null> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const newAccess = data?.accessToken || data?.tokens?.accessToken;
      const newRefresh = data?.refreshToken || data?.tokens?.refreshToken;
      if (newAccess) {
        this.setToken(newAccess);
        if (newRefresh) this.setRefreshToken(newRefresh);
        return newAccess;
      }
      return null;
    } catch {
      return null;
    }
  }

  private async request<T>(endpoint: string, options: RequestInit = {}, isRetry = false): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };

    const token = this.getToken();
    if (token && !token.startsWith('demo_jwt_token_')) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // 4-second timeout to prevent hanging on slow/unreachable network requests
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // The server answered the HTTP request -> Backend is online
      this.isBackendOnline = true;

      if (!response.ok) {
        if (
          response.status === 401 &&
          !isRetry &&
          !endpoint.startsWith('/auth/login') &&
          !endpoint.startsWith('/auth/refresh')
        ) {
          const refreshed = await this.tryRefreshToken();
          if (refreshed) {
            return this.request<T>(endpoint, options, true);
          }
        }
        if (response.status === 401 && typeof window !== 'undefined') {
          // Token expired or invalid
          this.setToken(null);
        }
        const errorData = await response.json().catch(() => ({}));
        const errorMsg = Array.isArray(errorData.message)
          ? errorData.message.join(', ')
          : errorData.message || `Request failed with status ${response.status}`;
        throw new Error(
          response.status === 401 && !endpoint.startsWith('/auth/login')
            ? 'Session expired. Please sign out and log in again.'
            : errorMsg
        );
      }

      return (await response.json()) as T;
    } catch (err: any) {
      clearTimeout(timeoutId);
      // ONLY set isBackendOnline = false if fetch itself failed (e.g. Failed to fetch, TypeError, AbortError)
      if (
        err instanceof TypeError ||
        err?.name === 'AbortError' ||
        (err.message && err.message.toLowerCase().includes('fetch')) ||
        (err.message && err.message.toLowerCase().includes('abort'))
      ) {
        this.isBackendOnline = false;
      }
      throw err;
    }
  }

  // Check backend health
  async checkHealth(): Promise<{ status: string; uptime?: number }> {
    try {
      const res = await this.request<{ status: string; uptime?: number }>('/health');
      this.isBackendOnline = true;
      return res;
    } catch {
      this.isBackendOnline = false;
      return { status: 'offline' };
    }
  }

  // --- Auth Endpoints ---
  async login(credentials: { email: string; password: string }): Promise<{ user: User; token: string }> {
    const normalizedEmail = credentials.email.toLowerCase().trim();
    if (!normalizedEmail || !credentials.password || credentials.password.trim() === '') {
      throw new Error('Please enter both email and password.');
    }

    try {
      const res = await this.request<{
        user: any;
        token: string;
        tokens?: { accessToken: string; refreshToken?: string };
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: normalizedEmail, password: credentials.password }),
      });
      const jwtToken = res.token || (res.tokens?.accessToken as string);
      if (jwtToken) {
        this.setToken(jwtToken);
      }
      if (res.tokens?.refreshToken) {
        this.setRefreshToken(res.tokens.refreshToken);
      }
      const u = res.user;
      if (u && typeof u.role === 'object' && u.role !== null) {
        u.roleName = u.role.name || u.role.type;
        u.role = u.role.type || u.role.name || 'PHARMACIST';
      }
      return { user: u as User, token: jwtToken };
    } catch (err: any) {
      // If server returned an explicit auth error, throw it directly (NEVER allow offline bypass when backend responded)
      if (this.isBackendOnline) {
        throw new Error(err.message || 'Invalid email or password');
      }

      // Offline dev fallback (only active when backend server is completely unreachable)
      const users = this.getLocalData<User[]>('medicare_users', INITIAL_USERS);
      const found = users.find(u => u.email.toLowerCase() === normalizedEmail);

      const expectedPassword = this.getStoredPassword(normalizedEmail);
      if (found && expectedPassword && credentials.password === expectedPassword) {
        const dummyToken = `demo_jwt_token_${encodeURIComponent(found.email)}_${found.role}_${Date.now()}`;
        this.setToken(dummyToken);
        return { user: found, token: dummyToken };
      }

      throw new Error('Invalid email or password');
    }
  }

  async resetPasswordFromLogin(data: { email: string; currentPassword: string; newPassword: string }): Promise<{ message: string }> {
    const normalizedEmail = data.email.toLowerCase().trim();
    if (!normalizedEmail || !data.currentPassword || !data.newPassword) {
      throw new Error('All fields are required.');
    }
    if (data.newPassword.length < 8) {
      throw new Error('New password must be at least 8 characters long.');
    }
    if (data.currentPassword === data.newPassword) {
      throw new Error('New password must differ from current password.');
    }

    const currentLocalPassword = this.getStoredPassword(normalizedEmail);

    try {
      const res = await this.request<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: normalizedEmail,
          currentPassword: data.currentPassword,
          newPassword: data.newPassword,
        }),
      });
      // Synchronize in storage so offline fallback never accepts previous password
      this.setStoredPassword(normalizedEmail, data.newPassword);
      return res;
    } catch (err: any) {
      // If backend was online and rejected the change (e.g. wrong current password or validation error),
      // throw the actual error to the user and DO NOT fall back!
      if (this.isBackendOnline) {
        throw err;
      }

      // Offline fallback: verify current password
      if (data.currentPassword !== currentLocalPassword) {
        throw new Error('Current password is incorrect.');
      }
      // Save new password into localStorage
      this.setStoredPassword(normalizedEmail, data.newPassword);
      return { message: 'Password successfully updated! Please sign in with your new password.' };
    }
  }

  async changePassword(data: { currentPassword: string; newPassword: string }): Promise<{ message: string }> {
    if (!data.currentPassword || !data.newPassword) {
      throw new Error('Both current and new passwords are required.');
    }
    if (data.newPassword.length < 8) {
      throw new Error('New password must be at least 8 characters long.');
    }
    if (data.currentPassword === data.newPassword) {
      throw new Error('New password must be different from current password.');
    }

    let userEmail = '';
    try {
      const user = await this.getCurrentUser();
      if (user?.email) userEmail = user.email.toLowerCase().trim();
    } catch {
      // fallback
    }

    try {
      const res = await this.request<{ message: string }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      this.setStoredPassword(userEmail, data.newPassword);
      return res;
    } catch (err: any) {
      // If backend is running, propagate server error
      if (this.isBackendOnline) {
        throw err;
      }
      // Offline fallback: verify current demo password
      const currentExpected = this.getStoredPassword(userEmail);
      if (data.currentPassword !== currentExpected) {
        throw new Error('Current password is incorrect');
      }
      this.setStoredPassword(userEmail, data.newPassword);
      return { message: 'Password successfully updated!' };
    }
  }

  async getCurrentUser(): Promise<User> {
    const token = this.getToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    // Demo / offline tokens resolve instantly from storage without network delay
    if (token.startsWith('demo_jwt_token_')) {
      const users = this.getLocalData<User[]>('medicare_users', INITIAL_USERS);
      // Token format: demo_jwt_token_{encodedEmail}_{ROLE}_{timestamp}
      // encodedEmail may not contain underscores after encoding, so we extract by known suffix pattern
      // Strip prefix "demo_jwt_token_" then find the email portion
      const withoutPrefix = token.slice('demo_jwt_token_'.length); // "{encodedEmail}_{ROLE}_{timestamp}"
      // The last two underscore-segments are ROLE and timestamp — email is everything before them
      const segments = withoutPrefix.split('_');
      if (segments.length >= 3) {
        // timestamp is last segment (all digits), ROLE is second-to-last (all caps), email is rest
        const emailEncoded = segments.slice(0, segments.length - 2).join('_');
        try {
          const emailFromToken = decodeURIComponent(emailEncoded).toLowerCase();
          const foundByEmail = users.find(u => u.email.toLowerCase() === emailFromToken);
          if (foundByEmail) return foundByEmail;
        } catch {}
      }
      // Fallback: match by role string in token
      if (token.includes('PHARMACIST')) return users.find(u => u.role === 'PHARMACIST') || users[1];
      if (token.includes('CASHIER')) return users.find(u => u.role === 'CASHIER') || users[2];
      if (token.includes('INVENTORY_MANAGER')) return users.find(u => u.role === 'INVENTORY_MANAGER') || users[3];
      if (token.includes('ACCOUNTANT')) return users.find(u => u.role === 'ACCOUNTANT') || users[4];
      return users[0]; // default to admin
    }

    try {
      const u = await this.request<any>('/auth/me');
      // Normalize role: backend may return role as object {id, name, type, description}
      if (u && typeof u.role === 'object' && u.role !== null) {
        u.roleName = u.role.name || u.role.type;
        u.role = u.role.type || u.role.name || 'PHARMACIST';
      }
      if (!u || !u.id) throw new Error('Invalid user response from server');
      return u as User;
    } catch (err: any) {
      // Backend offline fallback: try to find user from localStorage by scanning stored tokens
      const users = this.getLocalData<User[]>('medicare_users', INITIAL_USERS);
      // We cannot securely identify the user from a real JWT without decoding it,
      // so we clear the token and force re-login
      throw err;
    }
  }

  // --- Medicine Master Endpoints ---
  async getMedicines(): Promise<Medicine[]> {
    try {
      const res = await this.request<any>('/medicines');
      if (Array.isArray(res)) return res;
      if (res && Array.isArray(res.items)) return res.items;
      if (res && Array.isArray(res.data)) return res.data;
      return [];
    } catch {
      return this.getLocalData<Medicine[]>('medicare_medicines', INITIAL_MEDICINES);
    }
  }

  async createMedicine(data: Partial<Medicine>): Promise<Medicine> {
    const payload: Record<string, any> = {
      name: data.name?.trim() || '',
      genericName: data.genericName?.trim() || '',
      brandName: data.brandName?.trim() || data.name?.trim() || '',
      manufacturer: data.manufacturer?.trim() || '',
      dosageForm: data.dosageForm || 'Tablet',
      strength: data.strength?.trim() || 'Standard',
      packSize: data.packSize?.trim() || '',
      hsnCode: data.hsnCode?.trim() || '',
      gstRate: Number(data.gstRate ?? 12),
      prescriptionRequired: Boolean(data.prescriptionRequired),
      prescriptionType: data.prescriptionType || 'OTC',
      reorderLevel: Number(data.reorderLevel ?? 10),
    };
    if (data.barcode?.trim()) {
      payload.barcode = data.barcode.trim();
    }
    if (data.rackLocation?.trim()) {
      payload.rackLocation = data.rackLocation.trim();
    }
    if ((data as any).categoryId) {
      payload.categoryId = (data as any).categoryId;
    }

    try {
      return await this.request<Medicine>('/medicines', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (err: any) {
      // If backend responded with a validation/conflict error, propagate it so the UI displays it
      if (this.isBackendOnline) {
        throw err;
      }

      const list = this.getLocalData<Medicine[]>('medicare_medicines', INITIAL_MEDICINES);
      const newMed: Medicine = {
        id: `med-${Date.now()}`,
        name: payload.name,
        genericName: payload.genericName,
        brandName: payload.brandName,
        manufacturer: payload.manufacturer,
        category: data.category || 'General',
        dosageForm: payload.dosageForm,
        strength: payload.strength,
        packSize: payload.packSize,
        barcode: payload.barcode,
        hsnCode: payload.hsnCode,
        gstRate: payload.gstRate,
        prescriptionRequired: payload.prescriptionRequired,
        prescriptionType: payload.prescriptionType,
        reorderLevel: payload.reorderLevel,
        rackLocation: payload.rackLocation || '',
        isActive: true,
        totalStock: 0,
        createdAt: new Date().toISOString(),
      };
      const updated = [newMed, ...list];
      this.setLocalData('medicare_medicines', updated);
      return newMed;
    }
  }

  async updateMedicine(id: string, data: Partial<Medicine>): Promise<Medicine> {
    try {
      return await this.request<Medicine>(`/medicines/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
    } catch {
      const list = this.getLocalData<Medicine[]>('medicare_medicines', INITIAL_MEDICINES);
      const index = list.findIndex(m => m.id === id);
      if (index === -1) throw new Error('Medicine not found');
      const updatedMed = { ...list[index], ...data };
      list[index] = updatedMed;
      this.setLocalData('medicare_medicines', list);
      return updatedMed;
    }
  }

  // --- Inventory & Batches ---
  private mapInventoryItemToBatch(item: any): Batch {
    if (item && item.batch && typeof item.batch === 'object') {
      return {
        id: item.batch.id || item.batchId || item.id,
        medicineId: item.medicineId || item.medicine?.id || '',
        medicineName: item.medicine?.name || '',
        genericName: item.medicine?.genericName || '',
        batchNumber: item.batch.batchNumber || '',
        expiryDate: item.batch.expiryDate
          ? new Date(item.batch.expiryDate).toISOString().slice(0, 10)
          : '',
        mrp: Number(item.batch.mrp ?? 0),
        purchasePrice: Number(item.batch.purchasePrice ?? 0),
        sellingPrice: Number(item.batch.sellingPrice ?? item.batch.mrp ?? 0),
        quantity: Number(item.quantity ?? 0),
        initialQuantity: Number(item.quantity ?? 0),
        gstRate: Number(item.batch.gstRate ?? item.medicine?.gstRate ?? 12),
        supplierId: item.batch.supplierId || '',
        supplierName: item.batch.supplier?.name || '',
        status: item.batch.status || 'NORMAL',
      };
    }
    return {
      ...item,
      mrp: Number(item?.mrp ?? 0),
      purchasePrice: Number(item?.purchasePrice ?? 0),
      sellingPrice: Number(item?.sellingPrice ?? item?.mrp ?? 0),
      quantity: Number(item?.quantity ?? 0),
      gstRate: Number(item?.gstRate ?? 12),
    };
  }

  async getInventory(): Promise<Batch[]> {
    try {
      const res = await this.request<any[]>('/inventory');
      const list = Array.isArray(res) ? res : [];
      return list.map((item) => this.mapInventoryItemToBatch(item));
    } catch {
      return this.getLocalData<Batch[]>('medicare_batches', INITIAL_BATCHES);
    }
  }

  async getInventorySummary(): Promise<{
    totalItems: number;
    totalStockValue: number;
    lowStockCount: number;
    nearExpiryCount: number;
    expiredCount: number;
  }> {
    try {
      return await this.request<any>('/inventory/summary');
    } catch {
      const batches = this.getLocalData<Batch[]>('medicare_batches', INITIAL_BATCHES);
      const medicines = this.getLocalData<Medicine[]>('medicare_medicines', INITIAL_MEDICINES);
      
      const today = new Date();
      let totalStockValue = 0;
      let nearExpiryCount = 0;
      let expiredCount = 0;

      batches.forEach(b => {
        totalStockValue += b.quantity * b.purchasePrice;
        const exp = new Date(b.expiryDate);
        const days = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        if (days < 0) expiredCount++;
        else if (days <= 90) nearExpiryCount++;
      });

      const lowStockCount = medicines.filter(m => {
        const stock = batches.filter(b => b.medicineId === m.id).reduce((s, b) => s + b.quantity, 0);
        return stock <= m.reorderLevel;
      }).length;

      return {
        totalItems: medicines.length,
        totalStockValue,
        lowStockCount,
        nearExpiryCount,
        expiredCount,
      };
    }
  }

  async createBatch(batchData: Partial<Batch>): Promise<Batch> {
    try {
      return await this.request<Batch>('/inventory/batches', {
        method: 'POST',
        body: JSON.stringify(batchData),
      });
    } catch {
      const batches = this.getLocalData<Batch[]>('medicare_batches', INITIAL_BATCHES);
      const newBatch: Batch = {
        id: `batch-${Date.now()}`,
        medicineId: batchData.medicineId || '',
        medicineName: batchData.medicineName || '',
        genericName: batchData.genericName || '',
        batchNumber: batchData.batchNumber || `LOT-${Date.now().toString().slice(-4)}`,
        expiryDate: batchData.expiryDate || new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0],
        mrp: batchData.mrp || 0,
        purchasePrice: batchData.purchasePrice || 0,
        sellingPrice: batchData.sellingPrice || batchData.mrp || 0,
        quantity: batchData.quantity || 0,
        gstRate: batchData.gstRate ?? 12,
        supplierName: batchData.supplierName,
        status: 'NORMAL',
      };
      this.setLocalData('medicare_batches', [newBatch, ...batches]);
      this.syncMedicineStock(newBatch.medicineId);
      return newBatch;
    }
  }

  async createStockAdjustment(adj: Partial<StockAdjustment>): Promise<StockAdjustment> {
    const raw = adj as any;
    const qtyAdjusted = Number(raw.quantityAdjusted ?? raw.adjustmentQuantity ?? raw.adjustedQuantity ?? 0);
    const cleanPayload: Record<string, any> = {
      medicineId: raw.medicineId,
      batchId: raw.batchId,
      adjustmentType:
        raw.adjustmentType ||
        raw.type ||
        (qtyAdjusted < 0 ? 'DAMAGE' : 'INVENTORY_COUNT'),
      quantityAdjusted: qtyAdjusted,
      reason: raw.reason?.trim() || 'Physical stock adjustment',
      ...(raw.referenceNote?.trim() ? { referenceNote: raw.referenceNote.trim() } : {}),
    };

    try {
      return await this.request<StockAdjustment>('/inventory/adjustments', {
        method: 'POST',
        body: JSON.stringify(cleanPayload),
      });
    } catch (err: any) {
      if (this.isBackendOnline) {
        throw err;
      }
      const batches = this.getLocalData<Batch[]>('medicare_batches', INITIAL_BATCHES);
      const adjustments = this.getLocalData<StockAdjustment[]>('medicare_adjustments', []);
      const batchIdx = batches.findIndex(b => b.id === adj.batchId);
      if (batchIdx === -1) throw new Error('Batch not found');

      const currentQty = batches[batchIdx].quantity;
      const diff = adj.adjustedQuantity || 0;
      const newQty = Math.max(0, currentQty + diff);
      batches[batchIdx].quantity = newQty;

      const record: StockAdjustment = {
        id: `adj-${Date.now()}`,
        medicineId: batches[batchIdx].medicineId,
        medicineName: batches[batchIdx].medicineName || '',
        batchId: batches[batchIdx].id,
        batchNumber: batches[batchIdx].batchNumber,
        previousQuantity: currentQty,
        adjustedQuantity: diff,
        newQuantity: newQty,
        reason: adj.reason || 'OTHER',
        adjustedBy: adj.adjustedBy || 'user-admin',
        adjustedByName: adj.adjustedByName || 'Rajesh Sharma',
        createdAt: new Date().toISOString(),
        notes: adj.notes || '',
      };

      this.setLocalData('medicare_batches', batches);
      this.setLocalData('medicare_adjustments', [record, ...adjustments]);
      this.syncMedicineStock(batches[batchIdx].medicineId);
      return record;
    }
  }

  private syncMedicineStock(medicineId: string) {
    const batches = this.getLocalData<Batch[]>('medicare_batches', INITIAL_BATCHES);
    const medicines = this.getLocalData<Medicine[]>('medicare_medicines', INITIAL_MEDICINES);
    const total = batches.filter(b => b.medicineId === medicineId).reduce((sum, b) => sum + b.quantity, 0);
    const mIdx = medicines.findIndex(m => m.id === medicineId);
    if (mIdx !== -1) {
      medicines[mIdx].totalStock = total;
      this.setLocalData('medicare_medicines', medicines);
    }
  }

  // --- Suppliers ---
  async getSuppliers(): Promise<Supplier[]> {
    try {
      const res = await this.request<any[]>('/suppliers');
      const list = Array.isArray(res) ? res : [];
      return list.map((s) => ({
        ...s,
        companyName: s.companyName || s.name || '',
        contactPerson: s.contactPerson || '',
        email: s.email || '',
        address: s.address || '',
        city: s.city || '',
        state: s.state || '',
        pincode: s.pincode || '',
        gstin: s.gstin || '',
        dlNumber: s.dlNumber || '',
        creditDays: Number(s.creditDays ?? s.creditPeriodDays ?? 30),
        outstandingBalance: Number(s.outstandingBalance ?? s.currentBalance ?? 0),
        totalPurchases: Number(s.totalPurchases ?? 0),
        isActive: s.isActive ?? true,
      }));
    } catch {
      return this.getLocalData<Supplier[]>('medicare_suppliers', INITIAL_SUPPLIERS);
    }
  }

  async createSupplier(data: Partial<Supplier>): Promise<Supplier> {
    const cleanPayload: Record<string, any> = {
      name: data.name?.trim() || '',
      phone: data.phone?.trim() || '',
      ...(data.contactPerson?.trim() ? { contactPerson: data.contactPerson.trim() } : {}),
      ...(data.email?.trim() ? { email: data.email.trim() } : {}),
      ...(data.gstin?.trim() ? { gstin: data.gstin.trim() } : {}),
      ...(data.dlNumber?.trim() ? { dlNumber: data.dlNumber.trim() } : {}),
      ...(data.address?.trim() ? { address: data.address.trim() } : {}),
      ...(data.city?.trim() ? { city: data.city.trim() } : {}),
      ...(data.state?.trim() ? { state: data.state.trim() } : {}),
      ...(data.pincode?.trim() ? { pincode: data.pincode.trim() } : {}),
      creditPeriodDays: Number(data.creditDays ?? (data as any).creditPeriodDays ?? 30),
    };

    try {
      const created = await this.request<any>('/suppliers', {
        method: 'POST',
        body: JSON.stringify(cleanPayload),
      });
      return {
        ...created,
        companyName: created.companyName || created.name || '',
        creditDays: Number(created.creditDays ?? created.creditPeriodDays ?? 30),
        outstandingBalance: Number(created.outstandingBalance ?? created.currentBalance ?? 0),
        totalPurchases: Number(created.totalPurchases ?? 0),
      };
    } catch (err: any) {
      if (this.isBackendOnline) {
        throw err;
      }
      const list = this.getLocalData<Supplier[]>('medicare_suppliers', INITIAL_SUPPLIERS);
      const newSup: Supplier = {
        id: `sup-${Date.now()}`,
        name: data.name || '',
        companyName: data.companyName || data.name || '',
        contactPerson: data.contactPerson || '',
        phone: data.phone || '',
        email: data.email || '',
        address: data.address || '',
        city: data.city || 'Bengaluru',
        state: data.state || 'Karnataka',
        pincode: data.pincode || '560001',
        gstin: data.gstin || '',
        dlNumber: data.dlNumber || '',
        creditDays: data.creditDays || 30,
        outstandingBalance: 0,
        totalPurchases: 0,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      this.setLocalData('medicare_suppliers', [newSup, ...list]);
      return newSup;
    }
  }

  // --- Purchases ---
  async getPurchases(): Promise<PurchaseInvoice[]> {
    try {
      return await this.request<PurchaseInvoice[]>('/purchases');
    } catch {
      return this.getLocalData<PurchaseInvoice[]>('medicare_purchases', INITIAL_PURCHASES);
    }
  }

  async createPurchase(purchase: Partial<PurchaseInvoice>): Promise<PurchaseInvoice> {
    const cleanPayload: Record<string, any> = {
      ...(purchase.supplierId ? { supplierId: purchase.supplierId } : {}),
      ...(purchase.supplierName ? { supplierName: purchase.supplierName } : {}),
      ...(purchase.invoiceNumber ? { invoiceNumber: purchase.invoiceNumber } : {}),
      invoiceDate:
        (purchase as any).invoiceDate ||
        purchase.purchaseDate ||
        new Date().toISOString().slice(0, 10),
      discountAmount: Number(purchase.discountAmount || 0),
      paidAmount: Number(purchase.paidAmount || 0),
      paymentMethod: purchase.paymentMethod || 'BANK_TRANSFER',
      ...((purchase as any).notes ? { notes: (purchase as any).notes } : {}),
      items: (purchase.items || []).map((item: any) => ({
        medicineId: item.medicineId,
        batchNumber: item.batchNumber,
        expiryDate: item.expiryDate,
        ...(item.manufacturingDate ? { manufacturingDate: item.manufacturingDate } : {}),
        quantity: Number(item.quantity),
        freeQuantity: Number(item.freeQuantity || 0),
        purchasePrice: Number(item.purchasePrice),
        mrp: Number(item.mrp),
        ...(item.sellingPrice !== undefined ? { sellingPrice: Number(item.sellingPrice) } : {}),
        discountPercent: Number(item.discountPercent || 0),
        gstRate: Number(item.gstRate ?? 12),
      })),
    };

    try {
      return await this.request<PurchaseInvoice>('/purchases', {
        method: 'POST',
        body: JSON.stringify(cleanPayload),
      });
    } catch (err: any) {
      if (this.isBackendOnline) {
        throw err;
      }
      const purchases = this.getLocalData<PurchaseInvoice[]>('medicare_purchases', INITIAL_PURCHASES);
      const batches = this.getLocalData<Batch[]>('medicare_batches', INITIAL_BATCHES);
      const suppliers = this.getLocalData<Supplier[]>('medicare_suppliers', INITIAL_SUPPLIERS);

      const newPurchase: PurchaseInvoice = {
        id: `pur-${Date.now()}`,
        invoiceNumber: purchase.invoiceNumber || `SPL-${Date.now().toString().slice(-6)}`,
        supplierId: purchase.supplierId || '',
        supplierName: purchase.supplierName || 'Unknown Supplier',
        supplierGstin: purchase.supplierGstin || '',
        purchaseDate: purchase.purchaseDate || new Date().toISOString(),
        dueDate: purchase.dueDate || new Date(Date.now() + 30 * 86400000).toISOString(),
        items: purchase.items || [],
        subtotal: purchase.subtotal || 0,
        discountAmount: purchase.discountAmount || 0,
        taxableAmount: purchase.taxableAmount || 0,
        cgstTotal: purchase.cgstTotal || 0,
        sgstTotal: purchase.sgstTotal || 0,
        totalAmount: purchase.totalAmount || 0,
        paidAmount: purchase.paidAmount || 0,
        balanceAmount: (purchase.totalAmount || 0) - (purchase.paidAmount || 0),
        paymentStatus: (purchase.paidAmount || 0) >= (purchase.totalAmount || 0) ? 'PAID' : (purchase.paidAmount || 0) > 0 ? 'PARTIAL' : 'UNPAID',
        paymentMethod: purchase.paymentMethod || 'NEFT_RTGS',
        receivedBy: purchase.receivedBy || 'Rajesh Sharma',
        createdAt: new Date().toISOString(),
      };

      // Add items into batches & update stock
      purchase.items?.forEach(item => {
        const totalQty = item.quantity + (item.freeQuantity || 0);
        const existingIdx = batches.findIndex(b => b.medicineId === item.medicineId && b.batchNumber === item.batchNumber);
        if (existingIdx !== -1) {
          batches[existingIdx].quantity += totalQty;
        } else {
          batches.unshift({
            id: `batch-${Date.now()}-${Math.random().toString().slice(-4)}`,
            medicineId: item.medicineId,
            medicineName: item.medicineName,
            genericName: item.genericName,
            batchNumber: item.batchNumber,
            expiryDate: item.expiryDate,
            mrp: item.mrp,
            purchasePrice: item.purchasePrice,
            sellingPrice: item.sellingPrice || item.mrp,
            quantity: totalQty,
            initialQuantity: totalQty,
            gstRate: item.gstRate,
            supplierId: purchase.supplierId,
            supplierName: purchase.supplierName,
            status: 'NORMAL',
          });
        }
        this.syncMedicineStock(item.medicineId);
      });

      // Update supplier balance
      const supIdx = suppliers.findIndex(s => s.id === purchase.supplierId);
      if (supIdx !== -1) {
        suppliers[supIdx].outstandingBalance += newPurchase.balanceAmount;
        suppliers[supIdx].totalPurchases += newPurchase.totalAmount;
        this.setLocalData('medicare_suppliers', suppliers);
      }

      this.setLocalData('medicare_batches', batches);
      this.setLocalData('medicare_purchases', [newPurchase, ...purchases]);
      return newPurchase;
    }
  }

  // --- Customers ---
  async getCustomers(): Promise<Customer[]> {
    try {
      const res = await this.request<any[]>('/customers');
      const list = Array.isArray(res) ? res : [];
      return list.map((c) => ({
        ...c,
        creditLimit: Number(c.creditLimit ?? 0),
        currentCreditBalance: Number(c.currentCreditBalance ?? c.outstandingBalance ?? 0),
        outstandingBalance: Number(c.outstandingBalance ?? c.currentCreditBalance ?? 0),
      }));
    } catch {
      return this.getLocalData<Customer[]>('medicare_customers', INITIAL_CUSTOMERS);
    }
  }

  async createCustomer(data: Partial<Customer>): Promise<Customer> {
    const cleanPayload: Record<string, any> = {
      name: data.name?.trim() || '',
      phone: data.phone?.trim() || '',
      ...(data.email?.trim() ? { email: data.email.trim() } : {}),
      ...(data.address?.trim() ? { address: data.address.trim() } : {}),
      ...(data.city?.trim() ? { city: data.city.trim() } : {}),
      ...(data.state?.trim() ? { state: data.state.trim() } : {}),
      ...((data as any).pincode?.trim() ? { pincode: (data as any).pincode.trim() } : {}),
      ...((data as any).gstin?.trim() ? { gstin: (data as any).gstin.trim() } : {}),
      creditLimit: Number(data.creditLimit ?? 5000),
    };

    try {
      const created = await this.request<any>('/customers', {
        method: 'POST',
        body: JSON.stringify(cleanPayload),
      });
      return {
        ...created,
        creditLimit: Number(created.creditLimit ?? 0),
        currentCreditBalance: Number(created.currentCreditBalance ?? created.outstandingBalance ?? 0),
        outstandingBalance: Number(created.outstandingBalance ?? created.currentCreditBalance ?? 0),
      };
    } catch (err: any) {
      if (this.isBackendOnline) {
        throw err;
      }
      const list = this.getLocalData<Customer[]>('medicare_customers', INITIAL_CUSTOMERS);
      const newCust: Customer = {
        id: `cust-${Date.now()}`,
        name: data.name || '',
        phone: data.phone || '',
        email: data.email || '',
        address: data.address || '',
        doctorName: data.doctorName || '',
        doctorRegNo: data.doctorRegNo || '',
        outstandingBalance: 0,
        totalVisits: 0,
        totalSpent: 0,
        notes: data.notes || '',
        createdAt: new Date().toISOString(),
      };
      this.setLocalData('medicare_customers', [newCust, ...list]);
      return newCust;
    }
  }

  async getCustomerLedger(customerId: string): Promise<CustomerLedgerEntry[]> {
    try {
      return await this.request<CustomerLedgerEntry[]>(`/customers/${customerId}/ledger`);
    } catch {
      const sales = this.getLocalData<SaleInvoice[]>('medicare_sales', INITIAL_SALES);
      const customerSales = sales.filter(s => s.customerId === customerId);
      let runningBalance = 0;
      return customerSales.map(s => {
        runningBalance += s.totalAmount - s.amountPaid;
        return {
          id: `led-${s.id}`,
          customerId,
          date: s.saleDate,
          type: 'SALE',
          referenceId: s.invoiceNumber,
          description: `Medicines Bill - ${s.items.length} items`,
          debit: s.totalAmount,
          credit: s.amountPaid,
          balance: runningBalance,
        };
      });
    }
  }

  // --- Sales & POS ---
  async getSales(): Promise<SaleInvoice[]> {
    try {
      const res = await this.request<any[]>('/sales');
      const list = Array.isArray(res) ? res : [];
      return list.map((s) => ({
        ...s,
        customerName: s.customerName || s.customer?.name || s.patientName || 'Walk-in Customer',
        customerPhone: s.customerPhone || s.customer?.phone || '',
        billedByName: s.billedByName || s.cashier?.name || 'Pharmacist',
        taxableAmount: Number(s.taxableAmount ?? s.subtotal ?? 0),
        subtotal: Number(s.subtotal ?? 0),
        discountAmount: Number(s.discountAmount ?? 0),
        cgstTotal: Number(s.cgstTotal ?? s.cgst ?? 0),
        sgstTotal: Number(s.sgstTotal ?? s.sgst ?? 0),
        totalAmount: Number(s.totalAmount ?? 0),
        amountPaid: Number(s.amountPaid ?? s.paidAmount ?? 0),
        paymentStatus: s.paymentStatus === 'PAID' ? 'COMPLETED' : s.paymentStatus || 'COMPLETED',
        items: Array.isArray(s.items)
          ? s.items.map((it: any) => ({
              ...it,
              medicineName: it.medicineName || it.medicine?.name || 'Medicine',
              batchNumber: it.batchNumber || it.batch?.batchNumber || '—',
              sellingPrice: Number(it.sellingPrice ?? it.unitPrice ?? 0),
              unitPrice: Number(it.unitPrice ?? it.sellingPrice ?? 0),
              mrp: Number(it.mrp ?? it.batch?.mrp ?? it.unitPrice ?? 0),
              discountPercent: Number(it.discountPercent ?? 0),
              gstRate: Number(it.gstRate ?? 12),
              totalAmount: Number(it.totalAmount ?? 0),
            }))
          : [],
      }));
    } catch {
      return this.getLocalData<SaleInvoice[]>('medicare_sales', INITIAL_SALES);
    }
  }

  async createSale(sale: Partial<SaleInvoice>): Promise<SaleInvoice> {
    const cleanPayload: Record<string, any> = {
      ...(sale.customerId ? { customerId: sale.customerId } : {}),
      ...((sale as any).patientName ? { patientName: (sale as any).patientName } : {}),
      ...(sale.doctorName ? { doctorName: sale.doctorName } : {}),
      ...((sale as any).doctorRegNumber ? { doctorRegNumber: (sale as any).doctorRegNumber } : {}),
      paymentMethod: sale.paymentMethod || 'CASH',
      discountAmount: Number(sale.discountAmount || 0),
      paidAmount: Number((sale as any).paidAmount ?? sale.amountPaid ?? 0),
      ...((sale as any).transactionReference ? { transactionReference: (sale as any).transactionReference } : {}),
      ...((sale as any).notes ? { notes: (sale as any).notes } : {}),
      items: (sale.items || []).map((item: any) => ({
        medicineId: item.medicineId,
        batchId: item.batchId,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice ?? item.sellingPrice ?? 0),
        discountPercent: Number(item.discountPercent || 0),
      })),
    };

    try {
      return await this.request<SaleInvoice>('/sales', {
        method: 'POST',
        body: JSON.stringify(cleanPayload),
      });
    } catch (err: any) {
      if (this.isBackendOnline) {
        throw err;
      }
      const sales = this.getLocalData<SaleInvoice[]>('medicare_sales', INITIAL_SALES);
      const batches = this.getLocalData<Batch[]>('medicare_batches', INITIAL_BATCHES);
      const customers = this.getLocalData<Customer[]>('medicare_customers', INITIAL_CUSTOMERS);

      // Verify and deduct stock
      sale.items?.forEach(item => {
        const batch = batches.find(b => b.id === item.batchId);
        if (!batch) throw new Error(`Batch not found for ${item.medicineName}`);
        if (batch.quantity < item.quantity) {
          throw new Error(`Insufficient stock for ${item.medicineName} (${batch.quantity} available, ${item.quantity} requested)`);
        }
        batch.quantity -= item.quantity;
      });

      const nextInvNum = `INV-${new Date().getFullYear()}-${String(sales.length + 91).padStart(4, '0')}`;
      const newSale: SaleInvoice = {
        id: `sale-${Date.now()}`,
        invoiceNumber: nextInvNum,
        saleDate: new Date().toISOString(),
        customerId: sale.customerId,
        customerName: sale.customerName || 'Walk-in Customer',
        customerPhone: sale.customerPhone || '9845000000',
        doctorName: sale.doctorName || '',
        doctorRegNo: sale.doctorRegNo || '',
        items: sale.items || [],
        subtotal: sale.subtotal || 0,
        discountPercent: sale.discountPercent || 0,
        discountAmount: sale.discountAmount || 0,
        taxableAmount: sale.taxableAmount || 0,
        cgstTotal: sale.cgstTotal || 0,
        sgstTotal: sale.sgstTotal || 0,
        roundOff: sale.roundOff || 0,
        totalAmount: sale.totalAmount || 0,
        paymentMethod: sale.paymentMethod || 'CASH',
        amountPaid: sale.amountPaid || sale.totalAmount || 0,
        changeGiven: sale.changeGiven || 0,
        paymentStatus: 'COMPLETED',
        billedBy: sale.billedBy || 'user-pharma',
        billedByName: sale.billedByName || 'Priya Sundaram',
        createdAt: new Date().toISOString(),
      };

      // Update customer stats if assigned
      if (sale.customerId) {
        const cIdx = customers.findIndex(c => c.id === sale.customerId);
        if (cIdx !== -1) {
          customers[cIdx].totalVisits += 1;
          customers[cIdx].totalSpent += newSale.totalAmount;
          if (newSale.amountPaid < newSale.totalAmount) {
            customers[cIdx].outstandingBalance += newSale.totalAmount - newSale.amountPaid;
          }
          this.setLocalData('medicare_customers', customers);
        }
      }

      this.setLocalData('medicare_batches', batches);
      this.setLocalData('medicare_sales', [newSale, ...sales]);

      // Sync medicine total stocks
      sale.items?.forEach(i => this.syncMedicineStock(i.medicineId));

      return newSale;
    }
  }

  // --- Returns ---
  async getReturns(): Promise<ReturnInvoice[]> {
    try {
      const res = await this.request<any[]>('/returns');
      const list = Array.isArray(res) ? res : [];
      return list.map((r) => ({
        ...r,
        originalInvoiceId: r.originalInvoiceId || r.saleId || '',
        originalInvoiceNumber: r.originalInvoiceNumber || r.sale?.invoiceNumber || '—',
        customerName: r.customerName || r.customer?.name || 'Walk-in Customer',
        customerPhone: r.customerPhone || r.customer?.phone || '',
        returnDate: r.returnDate || r.createdAt || new Date().toISOString(),
        totalRefundAmount: Number(r.totalRefundAmount ?? r.totalAmount ?? 0),
        refundMethod: r.refundMethod || 'CASH',
        processedBy: r.processedBy || 'Admin',
        items: Array.isArray(r.items)
          ? r.items.map((it: any) => ({
              ...it,
              medicineName: it.medicineName || it.medicine?.name || 'Medicine',
              batchNumber: it.batchNumber || it.batch?.batchNumber || '—',
              quantity: Number(it.quantity ?? 0),
              unitPrice: Number(it.unitPrice ?? 0),
              refundAmount: Number(it.refundAmount ?? it.totalAmount ?? 0),
              reason: it.reason || it.returnReason || 'NOT_NEEDED',
              restock: it.restock ?? it.condition === 'RESTOCKABLE',
            }))
          : [],
      }));
    } catch {
      return this.getLocalData<ReturnInvoice[]>('medicare_returns', []);
    }
  }

  async createReturn(returnData: Partial<ReturnInvoice>): Promise<ReturnInvoice> {
    const mappedRefundMethod =
      returnData.refundMethod === 'CREDIT_NOTE'
        ? 'CREDIT'
        : returnData.refundMethod || 'CASH';

    const dtoPayload = {
      returnType: (returnData as any).returnType || 'CUSTOMER_SALE_RETURN',
      ...(returnData.originalInvoiceId || (returnData as any).saleId
        ? { saleId: (returnData as any).saleId || returnData.originalInvoiceId }
        : {}),
      ...((returnData as any).customerId ? { customerId: (returnData as any).customerId } : {}),
      reason:
        (returnData as any).reason ||
        returnData.notes?.trim() ||
        returnData.items?.[0]?.reason ||
        'CUSTOMER_RETURN',
      refundMethod: mappedRefundMethod,
      ...(returnData.notes ? { notes: returnData.notes } : {}),
      items: (returnData.items || []).map((item: any) => ({
        medicineId: item.medicineId,
        batchId: item.batchId,
        ...(item.saleItemId ? { saleItemId: item.saleItemId } : {}),
        quantity: Number(item.quantity || 0),
        unitPrice: Number(item.unitPrice ?? item.sellingPrice ?? 0),
        returnReason: item.returnReason || item.reason || 'NOT_NEEDED',
        condition: item.condition || (item.restock === false ? 'DAMAGED' : 'RESTOCKABLE'),
      })),
    };

    try {
      return await this.request<ReturnInvoice>('/returns', {
        method: 'POST',
        body: JSON.stringify(dtoPayload),
      });
    } catch (err: any) {
      if (this.isBackendOnline) {
        throw err;
      }
      const returns = this.getLocalData<ReturnInvoice[]>('medicare_returns', []);
      const batches = this.getLocalData<Batch[]>('medicare_batches', INITIAL_BATCHES);

      const newReturn: ReturnInvoice = {
        id: `ret-${Date.now()}`,
        returnNumber: `RET-${new Date().getFullYear()}-${String(returns.length + 1).padStart(4, '0')}`,
        originalInvoiceId: returnData.originalInvoiceId || '',
        originalInvoiceNumber: returnData.originalInvoiceNumber || '',
        customerName: returnData.customerName || 'Customer',
        customerPhone: returnData.customerPhone || '',
        returnDate: new Date().toISOString(),
        items: returnData.items || [],
        totalRefundAmount: returnData.totalRefundAmount || 0,
        refundMethod: returnData.refundMethod || 'CASH',
        processedBy: returnData.processedBy || 'Priya Sundaram',
        notes: returnData.notes || '',
        createdAt: new Date().toISOString(),
      };

      // Restock eligible items if restock is true
      returnData.items?.forEach(item => {
        if (item.restock) {
          const batch = batches.find(b => b.medicineId === item.medicineId && b.batchNumber === item.batchNumber);
          if (batch) {
            batch.quantity += item.quantity;
            this.syncMedicineStock(item.medicineId);
          }
        }
      });

      this.setLocalData('medicare_batches', batches);
      this.setLocalData('medicare_returns', [newReturn, ...returns]);
      return newReturn;
    }
  }

  // --- Reports & Analytics ---
  async getReportsOverview(): Promise<{
    stats: DashboardStats;
    recentSales: SaleInvoice[];
    recentPurchases: PurchaseInvoice[];
    salesChart: { date: string; sales: number; profit: number }[];
  }> {
    try {
      return await this.request<any>('/reports/overview');
    } catch {
      const sales = this.getLocalData<SaleInvoice[]>('medicare_sales', INITIAL_SALES);
      const purchases = this.getLocalData<PurchaseInvoice[]>('medicare_purchases', INITIAL_PURCHASES);
      const medicines = this.getLocalData<Medicine[]>('medicare_medicines', INITIAL_MEDICINES);
      const batches = this.getLocalData<Batch[]>('medicare_batches', INITIAL_BATCHES);
      const customers = this.getLocalData<Customer[]>('medicare_customers', INITIAL_CUSTOMERS);
      const suppliers = this.getLocalData<Supplier[]>('medicare_suppliers', INITIAL_SUPPLIERS);

      const today = new Date().toISOString().split('T')[0];
      const todaySales = sales.filter(s => s.saleDate.startsWith(today));
      const todayRevenue = todaySales.reduce((sum, s) => sum + s.totalAmount, 0);

      const supplierOutstanding = suppliers.reduce((sum, s) => sum + s.outstandingBalance, 0);
      const customerOutstanding = customers.reduce((sum, c) => sum + c.outstandingBalance, 0);

      const todayDate = new Date();
      let nearExpiryCount = 0;
      let expiredCount = 0;
      batches.forEach(b => {
        const exp = new Date(b.expiryDate);
        const days = Math.ceil((exp.getTime() - todayDate.getTime()) / (1000 * 60 * 60 * 24));
        if (days < 0) expiredCount++;
        else if (days <= 90) nearExpiryCount++;
      });

      const lowStockCount = medicines.filter(m => (m.totalStock || 0) <= m.reorderLevel).length;

      // Realistic 7-day sales trend
      const salesChart = [
        { date: '10 Nov', sales: 18450, profit: 4200 },
        { date: '11 Nov', sales: 22100, profit: 5300 },
        { date: '12 Nov', sales: 19800, profit: 4600 },
        { date: '13 Nov', sales: 25400, profit: 6100 },
        { date: '14 Nov', sales: 27900, profit: 6800 },
        { date: '15 Nov', sales: todayRevenue > 0 ? todayRevenue : 14200, profit: 3600 },
      ];

      return {
        stats: {
          todaySalesCount: todaySales.length || 18,
          todayRevenue: todayRevenue || 14200,
          totalMedicines: medicines.length,
          lowStockCount,
          nearExpiryCount,
          expiredCount,
          activeCustomersCount: customers.length,
          totalPurchasesToday: 14616,
          supplierOutstanding,
          customerOutstanding,
          salesGrowthPercent: 12.5,
          revenueGrowthPercent: 14.2,
        },
        recentSales: sales.slice(0, 5),
        recentPurchases: purchases.slice(0, 5),
        salesChart,
      };
    }
  }

  // --- Convenience & High-Level Helpers ---
  async getDashboardStats(): Promise<DashboardStats> {
    const rawOverview: any = await this.getReportsOverview();
    const stats: any = rawOverview?.stats || rawOverview || {};
    const rawChart: any[] = rawOverview?.salesChart || rawOverview?.salesTrend || stats?.salesChart || stats?.salesTrend || [];
    const rawTop: any[] = rawOverview?.topSellingMedicines || rawOverview?.topMedicines || stats?.topSellingMedicines || stats?.topMedicines || [];

    return {
      todaySalesCount: stats.todaySalesCount ?? stats.todaySales ?? 0,
      todayRevenue: stats.todayRevenue ?? 0,
      todaySalesAmount: stats.todayRevenue ?? stats.todaySalesAmount ?? 0,
      totalMedicines: stats.totalMedicines ?? 0,
      lowStockCount: stats.lowStockCount ?? stats.lowStockItems ?? 0,
      nearExpiryCount: stats.nearExpiryCount ?? stats.nearExpiryItems ?? 0,
      expiredCount: stats.expiredCount ?? 0,
      activeCustomersCount: stats.activeCustomersCount ?? stats.activeCustomers ?? 0,
      totalPurchasesToday: stats.totalPurchasesToday ?? 0,
      supplierOutstanding: stats.supplierOutstanding ?? 0,
      customerOutstanding: stats.customerOutstanding ?? 0,
      salesGrowthPercent: stats.salesGrowthPercent ?? 0,
      revenueGrowthPercent: stats.revenueGrowthPercent ?? 0,
      dailySalesChart: Array.isArray(rawChart)
        ? rawChart.map((s: any) => ({
            date: s.date ? (String(s.date).length > 5 ? String(s.date).slice(5) : String(s.date)) : '',
            amount: s.sales ?? s.revenue ?? s.amount ?? 0,
          }))
        : [],
      topMedicines: Array.isArray(rawTop)
        ? rawTop.map((m: any) => ({
            name: m.name || 'Medicine',
            brandName: m.brandName || '',
            quantity: Number(m.totalQuantity ?? m.quantity ?? 0),
            revenue: Number(m.totalRevenue ?? m.revenue ?? 0),
          }))
        : [],
    };
  }

  async getBatches(): Promise<Batch[]> {
    return this.getInventory();
  }

  async getNearExpiryBatches(days: number = 90): Promise<Batch[]> {
    const batches = await this.getInventory();
    const today = new Date();
    return batches.filter(b => {
      const exp = new Date(b.expiryDate);
      const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays >= 0 && diffDays <= days;
    });
  }

  async getLowStockBatches(): Promise<Batch[]> {
    const batches = await this.getInventory();
    return batches.filter(b => b.quantity <= 15);
  }

  async getMedicineByBarcode(barcode: string): Promise<Medicine | undefined> {
    const medicines = await this.getMedicines();
    return medicines.find(m => m.barcode === barcode);
  }

  async getBatchesByMedicine(medicineId: string): Promise<Batch[]> {
    const batches = await this.getInventory();
    return batches.filter(b => b.medicineId === medicineId);
  }

  async recordCustomerPayment(customerId: string, amount: number, paymentMethod: string): Promise<any> {
    try {
      return await this.request<any>(`/customers/${customerId}/payment`, {
        method: 'POST',
        body: JSON.stringify({
          amount: Number(amount),
          paymentMethod: paymentMethod || 'CASH',
        }),
      });
    } catch (err: any) {
      if (this.isBackendOnline) {
        throw err;
      }
      const customers = this.getLocalData<Customer[]>('medicare_customers', INITIAL_CUSTOMERS);
      const customer = customers.find(c => c.id === customerId);
      if (customer) {
        customer.outstandingBalance = Math.max(0, (customer.outstandingBalance || 0) - amount);
        customer.currentCreditBalance = customer.outstandingBalance;
        this.setLocalData('medicare_customers', customers);
      }
      return { success: true, customer };
    }
  }

  async createAdjustment(adj: any): Promise<StockAdjustment> {
    return this.createStockAdjustment(adj);
  }

  // --- Staff / Users ---
  async getUsers(): Promise<User[]> {
    try {
      return await this.request<User[]>('/users');
    } catch {
      return this.getLocalData<User[]>('medicare_users', INITIAL_USERS);
    }
  }

  async createUser(data: {
    name: string;
    email: string;
    phone: string;
    role: string;
    password: string;
    storeId?: string;
  }): Promise<User> {
    this.setStoredPassword(data.email, data.password);
    try {
      const created = await this.request<User>('/users', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      const users = this.getLocalData<User[]>('medicare_users', INITIAL_USERS);
      if (!users.some(u => u.email.toLowerCase() === data.email.toLowerCase())) {
        users.push(created);
        this.setLocalData('medicare_users', users);
      }
      return created;
    } catch (err: any) {
      if (this.isBackendOnline) {
        throw err;
      }
      const users = this.getLocalData<User[]>('medicare_users', INITIAL_USERS);
      const newUser: User = {
        id: `user-${Date.now()}`,
        name: data.name,
        email: data.email,
        phone: data.phone,
        role: data.role as User['role'],
        storeId: data.storeId || 'store-1',
        storeName: 'Main Branch',
        isActive: true,
      };
      users.push(newUser);
      this.setLocalData('medicare_users', users);
      return newUser;
    }
  }

  async updateUser(id: string, data: Partial<User>): Promise<User> {
    try {
      return await this.request<User>(`/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
    } catch (err: any) {
      if (this.isBackendOnline) {
        throw err;
      }
      const users = this.getLocalData<User[]>('medicare_users', INITIAL_USERS);
      const idx = users.findIndex(u => u.id === id);
      if (idx === -1) throw new Error('User not found');
      users[idx] = { ...users[idx], ...data };
      this.setLocalData('medicare_users', users);
      return users[idx];
    }
  }

  async toggleUserActive(id: string, isActive: boolean): Promise<User> {
    return this.updateUser(id, { isActive });
  }

  // --- Notifications ---
  async getNotifications(): Promise<import('@/types').NotificationItem[]> {
    const token = this.getToken();
    // Demo/offline sessions must not send an unauthenticated request that clears the demo token.
    if (!token || token.startsWith('demo_jwt_token_')) return [];
    const data = await this.request<any[]>('/notifications');
    return (data || []).map((n: any) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type || 'SYSTEM',
      timestamp: n.createdAt || n.timestamp || new Date().toISOString(),
      read: Boolean(n.isRead ?? n.read ?? false),
      link: n.link,
    }));
  }

  async markNotificationRead(id: string): Promise<void> {
    await this.request<void>(`/notifications/${id}/read`, { method: 'PATCH' });
  }

  async markAllNotificationsRead(): Promise<void> {
    await this.request<void>('/notifications/read-all', { method: 'PATCH' });
  }

  async sendTestNotification(): Promise<void> {
    const token = this.getToken();
    if (!token || token.startsWith('demo_jwt_token_')) {
      throw new Error('Sign in with a backend account to test notifications.');
    }
    await this.request('/notifications/test', { method: 'POST' });
  }

  async getPushVapidPublicKey(): Promise<string> {
    const token = this.getToken();
    if (!token || token.startsWith('demo_jwt_token_')) {
      throw new Error('Sign in with a backend account to enable desktop notifications.');
    }
    const result = await this.request<{ publicKey: string }>('/notifications/push/vapid-public-key');
    return result.publicKey;
  }

  async savePushSubscription(subscription: PushSubscription): Promise<void> {
    const token = this.getToken();
    if (!token || token.startsWith('demo_jwt_token_')) {
      throw new Error('Sign in with a backend account to enable desktop notifications.');
    }
    const json = subscription.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      throw new Error('Browser returned an incomplete push subscription');
    }
    await this.request('/notifications/push/subscribe', {
      method: 'POST',
      body: JSON.stringify({
        endpoint: json.endpoint,
        keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
      }),
    });
  }

  async removePushSubscription(endpoint: string): Promise<void> {
    const token = this.getToken();
    if (!token || token.startsWith('demo_jwt_token_')) return;
    await this.request('/notifications/push/subscribe', {
      method: 'DELETE',
      body: JSON.stringify({ endpoint }),
    });
  }
}

export const api = new ApiClient();
