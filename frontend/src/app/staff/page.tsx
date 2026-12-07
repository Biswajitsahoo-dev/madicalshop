'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Users, Plus, Shield, Mail, Phone, Store, Edit2, X, CheckCircle2, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { UserRole } from '@/types';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  storeId: string;
  storeName: string;
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
}

const ROLE_COLORS: Record<UserRole, string> = {
  ADMIN: 'bg-violet-100 text-violet-800',
  PHARMACIST: 'bg-blue-100 text-blue-800',
  CASHIER: 'bg-emerald-100 text-emerald-800',
  INVENTORY_MANAGER: 'bg-amber-100 text-amber-800',
  ACCOUNTANT: 'bg-rose-100 text-rose-800',
};

const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  ADMIN: ['All permissions — Full system access'],
  PHARMACIST: ['Medicines', 'Inventory', 'Sales (POS)', 'Purchases', 'Reports', 'Customers'],
  CASHIER: ['Sales (POS)', 'Customers', 'View Inventory'],
  INVENTORY_MANAGER: ['Inventory', 'Medicines', 'Purchases', 'Suppliers'],
  ACCOUNTANT: ['Reports', 'View Sales', 'View Purchases', 'GST Reports'],
};

const ROLE_BADGE_COLORS: Record<UserRole, string> = {
  ADMIN: 'bg-violet-100 text-violet-700 border-violet-200',
  PHARMACIST: 'bg-blue-100 text-blue-700 border-blue-200',
  CASHIER: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  INVENTORY_MANAGER: 'bg-amber-100 text-amber-700 border-amber-200',
  ACCOUNTANT: 'bg-rose-100 text-rose-700 border-rose-200',
};

const ROLE_SECTION_COLORS: Record<UserRole, string> = {
  ADMIN: 'border-violet-200 bg-violet-50',
  PHARMACIST: 'border-blue-200 bg-blue-50',
  CASHIER: 'border-emerald-200 bg-emerald-50',
  INVENTORY_MANAGER: 'border-amber-200 bg-amber-50',
  ACCOUNTANT: 'border-rose-200 bg-rose-50',
};

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  role: 'CASHIER' as UserRole,
  password: '',
  storeId: '',
};

export default function StaffPage() {
  const { store, user } = useAuth();
  const realStoreId =
    user?.storeId || (store?.id && !store.id.startsWith('store-') ? store.id : '');
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<UserRole | 'ALL'>('ALL');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const users = await api.getUsers();
      setStaff(
        users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          phone: u.phone || '',
          // Normalize role: backend may return an object { type, name } or a plain string
          role: (typeof u.role === 'object' && u.role !== null
            ? (u.role as any).type || (u.role as any).name || 'PHARMACIST'
            : u.role || 'PHARMACIST') as UserRole,
          storeId: u.storeId || 'store-1',
          storeName: u.storeName || (u as any).store?.name || 'Main Branch',
          isActive: u.isActive !== false,
          createdAt: (u as any).createdAt || new Date().toISOString().split('T')[0],
          lastLogin: (u as any).lastLogin,
        }))
      );
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const filtered = staff.filter((s) => roleFilter === 'ALL' || s.role === roleFilter);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.name || !form.email || !form.password) {
      setError('Name, email and password are required.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setSaving(true);
    try {
      await api.createUser({
        name: form.name,
        email: form.email,
        phone: form.phone,
        role: form.role,
        password: form.password,
        storeId:
          form.storeId && !form.storeId.startsWith('store-')
            ? form.storeId
            : realStoreId || undefined,
      });
      setSaved(true);
      setModalOpen(false);
      setForm({ ...EMPTY_FORM, storeId: realStoreId });
      await loadStaff();
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(err?.message || 'Failed to create staff member.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (member: StaffMember) => {
    setTogglingId(member.id);
    try {
      await api.toggleUserActive(member.id, !member.isActive);
      setStaff((prev) =>
        prev.map((s) => (s.id === member.id ? { ...s, isActive: !s.isActive } : s))
      );
    } catch (err: any) {
      console.error(err);
    } finally {
      setTogglingId(null);
    }
  };

  const roleCounts = (Object.keys(ROLE_PERMISSIONS) as UserRole[]).map((role) => ({
    role,
    count: staff.filter((s) => s.role === role).length,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" /> Staff Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">Manage pharmacists, cashiers and inventory staff roles</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadStaff}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-slate-200 bg-white hover:bg-slate-50 rounded-lg shadow-sm transition"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-500" /> Refresh
          </button>
          <button
            onClick={() => { setForm({ ...EMPTY_FORM }); setError(null); setModalOpen(true); }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow transition"
          >
            <Plus className="w-4 h-4" /> Add Staff
          </button>
        </div>
      </div>

      {/* Success Banner */}
      {saved && (
        <div className="flex items-center gap-2 px-4 py-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4" /> Staff member created successfully!
        </div>
      )}

      {/* Role Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(['ALL', ...Object.keys(ROLE_PERMISSIONS)] as (UserRole | 'ALL')[]).map((r) => (
          <button
            key={r}
            onClick={() => setRoleFilter(r)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              roleFilter === r
                ? 'bg-blue-600 text-white border-blue-600 shadow'
                : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-blue-700'
            }`}
          >
            {r === 'ALL' ? `All Staff (${staff.length})` : `${r.replace('_', ' ')} (${roleCounts.find(rc => rc.role === r)?.count || 0})`}
          </button>
        ))}
      </div>

      {/* Staff Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading staff...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <Users className="w-10 h-10 mb-2 opacity-30" />
            <p className="text-sm">No staff members found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  <th className="text-left px-5 py-3">Name</th>
                  <th className="text-left px-5 py-3">Contact</th>
                  <th className="text-center px-5 py-3">Role</th>
                  <th className="text-left px-5 py-3">Branch</th>
                  <th className="text-center px-5 py-3">Joined</th>
                  <th className="text-center px-5 py-3">Status</th>
                  <th className="text-center px-5 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50/60 transition">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold ${ROLE_COLORS[member.role]}`}>
                          {member.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">{member.name}</p>
                          <p className="text-xs text-slate-400">ID: {member.id.slice(0, 8)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1 text-slate-600 text-xs">
                          <Mail className="w-3 h-3" /> {member.email}
                        </div>
                        <div className="flex items-center gap-1 text-slate-500 text-xs">
                          <Phone className="w-3 h-3" /> {member.phone || '—'}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      {(() => {
                        const roleStr = String(typeof member.role === 'object' && member.role !== null
                          ? (member.role as any).type || (member.role as any).name || 'PHARMACIST'
                          : member.role || 'PHARMACIST') as UserRole;
                        return (
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border ${ROLE_BADGE_COLORS[roleStr] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                            {roleStr.replace(/_/g, ' ')}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1 text-slate-600 text-xs">
                        <Store className="w-3 h-3" /> {member.storeName}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-center text-xs text-slate-500">
                      {member.createdAt?.split('T')[0] || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        member.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {member.isActive ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                        {member.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      {(() => {
                        const roleStr = String(typeof member.role === 'object' && member.role !== null
                          ? (member.role as any).type || (member.role as any).name || 'PHARMACIST'
                          : member.role || 'PHARMACIST');
                        if (roleStr === 'ADMIN') {
                          return (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">
                              <Shield className="w-3 h-3" /> Protected
                            </span>
                          );
                        }
                        return (
                          <button
                            onClick={() => toggleActive(member)}
                            disabled={togglingId === member.id}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                              member.isActive
                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                            } disabled:opacity-50`}
                          >
                            {togglingId === member.id ? (
                              <Loader2 className="w-3 h-3 animate-spin inline" />
                            ) : member.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        );
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Role Permissions Reference */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
        <h2 className="text-sm font-bold text-slate-700 flex items-center gap-2 mb-4">
          <Shield className="w-4 h-4 text-blue-600" /> Role Permissions Reference
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(Object.entries(ROLE_PERMISSIONS) as [UserRole, string[]][]).map(([role, perms]) => (
            <div key={role} className={`rounded-xl border p-4 ${ROLE_SECTION_COLORS[role]}`}>
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border mb-3 ${ROLE_BADGE_COLORS[role]}`}>
                {role.replace('_', ' ')}
              </span>
              <ul className="space-y-1">
                {perms.map((perm) => (
                  <li key={perm} className="flex items-center gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                    {perm}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Add Staff Modal */}
      {modalOpen && (
        <div className="fixed inset-0 !mt-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-600" /> Add New Staff Member
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="flex items-start gap-2 px-4 py-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g. Ramesh Sharma"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address *</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="staff@pharmacy.in"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="+91 98765 43210"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Role *</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm((p) => ({ ...p, role: e.target.value as UserRole }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="PHARMACIST">Pharmacist</option>
                  <option value="CASHIER">POS Cashier</option>
                  <option value="INVENTORY_MANAGER">Inventory Manager</option>
                  <option value="ACCOUNTANT">Accountant</option>
                  <option value="ADMIN">Admin</option>
                </select>
                {form.role && (
                  <p className="mt-1 text-xs text-slate-500">
                    Access: {ROLE_PERMISSIONS[form.role].join(', ')}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Initial Password *</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Min. 8 characters"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Branch</label>
                <select
                  value={form.storeId || realStoreId}
                  onChange={(e) => setForm((p) => ({ ...p, storeId: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  {realStoreId ? (
                    <option value={realStoreId}>
                      {store?.name || 'Main Branch'} ({store?.branchCode || 'MAIN'})
                    </option>
                  ) : (
                    <option value="">Main Branch</option>
                  )}
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow transition disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  {saving ? 'Creating...' : 'Create Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
