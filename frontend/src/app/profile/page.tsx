'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { UserRole } from '@/types';
import {
  UserCircle,
  Mail,
  Phone,
  Shield,
  Store,
  CheckCircle2,
  Lock,
  Key,
  Eye,
  EyeOff,
  Save,
  AlertCircle,
  FileText,
  BadgeCheck,
  Building2,
  MapPin,
  Clock,
  Sparkles,
} from 'lucide-react';

const ROLE_THEMES: Record<UserRole, { badge: string; border: string; bg: string; text: string; label: string }> = {
  ADMIN: {
    badge: 'bg-violet-100 text-violet-800 border-violet-200',
    border: 'border-violet-500',
    bg: 'bg-violet-50',
    text: 'text-violet-700',
    label: 'System Administrator',
  },
  PHARMACIST: {
    badge: 'bg-blue-100 text-blue-800 border-blue-200',
    border: 'border-blue-500',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    label: 'Registered Pharmacist',
  },
  CASHIER: {
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    border: 'border-emerald-500',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    label: 'POS Cashier & Billing Operator',
  },
  INVENTORY_MANAGER: {
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    border: 'border-amber-500',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    label: 'Inventory & Procurement Manager',
  },
  ACCOUNTANT: {
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
    border: 'border-rose-500',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    label: 'Financial Accountant & Tax Officer',
  },
};

const ROLE_PERMISSIONS_LIST: Record<UserRole, { title: string; modules: string[]; note: string }> = {
  ADMIN: {
    title: 'Full System Administrator Access',
    modules: [
      'POS & High-Speed Retail Billing',
      'Sales Ledger & Historical Invoices',
      'Medicine Catalog & Schedule H/H1 Masters',
      'FEFO Batch Inventory & Stock Adjustments',
      'Purchase Orders & GRN Voucher Entry',
      'Suppliers & Vendor Management',
      'Customer CRM & Credit Accounts',
      'Customer & Supplier Returns Processing',
      'Financial Reports & GSTR-1 Tax Summaries',
      'Staff Directory & Multi-Role Governance',
      'Store Info, Tax Rates & License Settings',
      'Real-Time WebSocket Sync & Notifications',
    ],
    note: 'Superuser access granted. Authorized to configure system parameters, register stores, and manage staff credentials.',
  },
  PHARMACIST: {
    title: 'Registered Pharmacist Privileges',
    modules: [
      'Medicines Master (Schedule H/H1/X Verification)',
      'Batch Inventory & FEFO Expiry Tracking',
      'POS & Retail Prescription Dispensing',
      'Sales Ledger & Patient Records',
      'Purchases & Goods Received Notes (GRN)',
      'Customers & Patient Credit Profiles',
      'Sales Returns & Restocking',
      'Schedule H1 Regulatory Register & Dispense Reports',
      'System Notifications & Drug Recall Alerts',
    ],
    note: 'Legally authorized under Drugs and Cosmetics Act (Form 20B/21B) to verify prescriptions and dispense Schedule H, H1 & X medicines.',
  },
  CASHIER: {
    title: 'Point of Sale & Billing Privileges',
    modules: [
      'POS & High-Speed Checkout Billing',
      'Customer Search & Profile Registration',
      'View Batch Inventory & Available Stocks',
      'Sales History & Thermal Receipt Re-print',
      'Customer Sales Returns & Credit Note Issue',
      'System Notifications & Low-Stock Alerts',
    ],
    note: 'Optimized for front-counter billing operations, cash/UPI collections, customer loyalty, and receipt printing.',
  },
  INVENTORY_MANAGER: {
    title: 'Procurement & Warehouse Privileges',
    modules: [
      'Inventory Stock Adjustments & FEFO Batch Controls',
      'Medicine Catalog SKU & Rack Location Management',
      'Purchase Invoices (GRN) & Vendor Inward Entry',
      'Suppliers & Distributor Relationship Management',
      'Supplier Returns & Debit Notes',
      'Inter-Store Stock Transfers & Near-Expiry Alerts',
      'System Notifications & Threshold Warnings',
    ],
    note: 'Authorized to record inbound drug shipments, assign rack storage locations, and monitor 90-day expiry thresholds.',
  },
  ACCOUNTANT: {
    title: 'Financial & Tax Audit Privileges',
    modules: [
      'Financial Reports & Daily Revenue Analytics',
      'GSTR-1 Outward Supply GST Breakdown (CGST/SGST/IGST)',
      'View Sales Ledgers & Historical Revenue',
      'View Purchase Invoices & Input Tax Credits (ITC)',
      'Credit Account Aging & Outstanding Balances',
      'System Notifications & Daily Summary Alerts',
    ],
    note: 'Authorized for financial reconciliation, GST outward filing verification, and revenue audit reporting.',
  },
};

export default function ProfilePage() {
  const { user, store, updateProfile } = useAuth();

  // Active Tab state
  const [activeTab, setActiveTab] = useState<'profile' | 'permissions' | 'store' | 'security'>('profile');

  // Profile Form state
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '+91 98450 12345');
  const [profileSaved, setProfileSaved] = useState(false);

  // Security / Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [passLoading, setPassLoading] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);
  const [passSuccess, setPassSuccess] = useState<string | null>(null);

  const rawRole = user?.role;
  const role: UserRole = (typeof rawRole === 'object' && rawRole !== null
    ? (rawRole as any).type || (rawRole as any).name
    : rawRole) || 'PHARMACIST';
  const roleTheme = ROLE_THEMES[role] || ROLE_THEMES.PHARMACIST;
  const rolePerms = ROLE_PERMISSIONS_LIST[role] || ROLE_PERMISSIONS_LIST.PHARMACIST;

  // Password strength calculation
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, text: 'None', color: 'bg-slate-200', pct: 0 };
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    if (score <= 1) return { score: 1, text: 'Weak', color: 'bg-rose-500', pct: 25 };
    if (score === 2) return { score: 2, text: 'Fair', color: 'bg-amber-500', pct: 50 };
    if (score === 3) return { score: 3, text: 'Good', color: 'bg-blue-500', pct: 75 };
    return { score: 4, text: 'Strong', color: 'bg-emerald-500', pct: 100 };
  };

  const strength = getPasswordStrength(newPassword);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    updateProfile({
      name: name.trim(),
      phone: phone.trim(),
    });

    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 3000);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setPassSuccess(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPassError('All password fields are required.');
      return;
    }
    if (newPassword.length < 8) {
      setPassError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassError('New password and confirmation do not match.');
      return;
    }
    if (currentPassword === newPassword) {
      setPassError('New password must be different from current password.');
      return;
    }

    setPassLoading(true);
    try {
      const res = await api.changePassword({ currentPassword, newPassword });
      setPassSuccess(res.message || 'Password updated successfully! Please keep your new credentials safe.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPassError(err.message || 'Failed to update password. Please check your current password.');
    } finally {
      setPassLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Profile Header Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-5">
            {/* Avatar Initials with Role Ring */}
            <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-800 text-white flex items-center justify-center font-extrabold text-2xl sm:text-3xl shadow-md border-2 ${roleTheme.border}`}>
              {user?.name?.charAt(0) || 'U'}
            </div>

            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  {user?.name || 'Operator Profile'}
                </h1>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider border ${roleTheme.badge}`}>
                  {role}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Active Account
                </span>
              </div>

              <p className="text-xs text-slate-500 mt-1 flex items-center gap-3 flex-wrap">
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {user?.email || 'user@medicare.in'}
                </span>
                <span className="text-slate-300">•</span>
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {user?.phone || phone}
                </span>
                <span className="text-slate-300">•</span>
                <span className="flex items-center gap-1 text-slate-600 font-medium">
                  <Store className="w-3.5 h-3.5 text-emerald-600" />
                  {store?.name || 'MediCare Flagship Store'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex sm:flex-col items-end justify-between sm:justify-center border-t sm:border-t-0 pt-4 sm:pt-0 border-slate-100 text-right">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Designation</span>
            <span className="text-xs font-bold text-slate-800 mt-0.5">{roleTheme.label}</span>
            <span className="text-[10px] text-slate-400 font-mono mt-1">ID: {user?.id || 'USR-01'}</span>
          </div>
        </div>

        {/* Decorative Background Accents */}
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* Tabs Navigation */}
      <div className="flex gap-1.5 bg-slate-100/90 p-1.5 rounded-xl w-fit flex-wrap border border-slate-200/60">
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
            activeTab === 'profile'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
          }`}
        >
          <UserCircle className="w-4 h-4 text-emerald-600" /> Personal Info
        </button>

        <button
          onClick={() => setActiveTab('permissions')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
            activeTab === 'permissions'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
          }`}
        >
          <Shield className="w-4 h-4 text-blue-600" /> Role & Permissions
        </button>

        <button
          onClick={() => setActiveTab('store')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
            activeTab === 'store'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
          }`}
        >
          <Store className="w-4 h-4 text-amber-600" /> Assigned Outlet
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
            activeTab === 'security'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
          }`}
        >
          <Lock className="w-4 h-4 text-rose-600" /> Security & Password
        </button>
      </div>

      {/* Success Notification */}
      {profileSaved && (
        <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Profile changes updated successfully and synchronized across your session.</span>
        </div>
      )}

      {/* ── TAB 1: PERSONAL INFORMATION ─────────────────────────── */}
      {activeTab === 'profile' && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserCircle className="w-5 h-5 text-emerald-600" /> Personal Details
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Update your contact information and display name for bill vouchers and audit logs.
            </p>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4 max-w-xl">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Legal Name *</label>
              <div className="relative">
                <UserCircle className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter full name"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="email"
                  disabled
                  value={user?.email || 'admin@medicare.in'}
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-100 border border-slate-200 rounded-lg text-sm text-slate-500 cursor-not-allowed"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Official store email address cannot be changed directly.</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Mobile Number *</label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98450 12345"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition font-mono text-xs"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
              >
                <Save className="w-4 h-4" /> Save Profile Details
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── TAB 2: ROLE & PERMISSIONS ────────────────────────────── */}
      {activeTab === 'permissions' && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-start justify-between flex-wrap gap-4 border-b border-slate-100 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-blue-600" />
                <h2 className="text-base font-bold text-slate-900">Assigned Role & Privileges</h2>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Your account is bound to the <span className="font-semibold text-slate-800">{roleTheme.label}</span> profile according to store compliance policy.
              </p>
            </div>

            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${roleTheme.badge}`}>
              {role}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2">
              <BadgeCheck className="w-4 h-4 text-emerald-600" />
              {rolePerms.title}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {rolePerms.note}
            </p>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Permitted Modules & System Capabilities
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {rolePerms.modules.map((mod, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50/70 border border-slate-200 text-xs text-slate-800 font-medium"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{mod}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 3: ASSIGNED OUTLET ────────────────────────────────── */}
      {activeTab === 'store' && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-amber-600" /> Assigned Store & Pharmacy License
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Store establishment, tax credentials, and Drugs Control Department registration.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Store Name</span>
              <p className="text-sm font-bold text-slate-900">{store?.name || 'MediCare Pharmacy - Indiranagar Flagship'}</p>
              <p className="text-xs text-slate-500 font-mono">Branch Code: {store?.branchCode || 'BLR-IND-01'}</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">GSTIN Number</span>
              <p className="text-sm font-bold text-slate-900 font-mono">{store?.gstin || '29ABCDE1234F1Z5'}</p>
              <p className="text-xs text-emerald-600 font-semibold">Active & Registered GST Regular Outward</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Drug License Form 20B & 21B</span>
              <p className="text-sm font-bold text-emerald-800 font-mono">{store?.dlNumber || 'KA-B1-20B-184920 / 21B-184921'}</p>
              <p className="text-xs text-slate-500">Retail & Wholesale Allopathic Medicines Validated</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Location & Address</span>
              <p className="text-xs font-medium text-slate-800 leading-relaxed">
                {store?.address || '#458, 100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka - 560038'}
              </p>
              <p className="text-xs text-slate-500 font-mono mt-1">Phone: {store?.phone || '+91 80 2525 8899'}</p>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 4: SECURITY & CHANGE PASSWORD ──────────────────────── */}
      {activeTab === 'security' && (
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Lock className="w-5 h-5 text-rose-600" /> Account Security & Password
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Update your login credentials. Changes take effect immediately across all sessions.
            </p>
          </div>

          {passError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{passError}</span>
            </div>
          )}

          {passSuccess && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{passSuccess}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4 max-w-xl">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Current Password *</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type={showCurrentPass ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent transition"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPass(!showCurrentPass)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                  tabIndex={-1}
                >
                  {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Password *</label>
              <div className="relative">
                <Key className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type={showNewPass ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent transition"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass(!showNewPass)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                  tabIndex={-1}
                >
                  {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {newPassword && (
                <div className="mt-2 space-y-1">
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${strength.color} transition-all duration-300`}
                      style={{ width: `${strength.pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Password Strength: <span className="font-semibold">{strength.text}</span>
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm New Password *</label>
              <div className="relative">
                <Key className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent transition"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={passLoading || !currentPassword || !newPassword || !confirmPassword}
                className="flex items-center gap-2 px-5 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-xs transition"
              >
                {passLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Lock className="w-4 h-4" /> Update Password
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
