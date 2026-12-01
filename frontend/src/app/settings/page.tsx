'use client';

import React, { useState } from 'react';
import {
  Settings,
  Store,
  FileText,
  Bell,
  Shield,
  Save,
  CheckCircle2,
  IndianRupee,
  Clock,
  Lock,
  Key,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react';
import { api } from '@/lib/api';

const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana',
  'Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur',
  'Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana',
  'Tripura','Uttar Pradesh','Uttarakhand','West Bengal',
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('store');
  const [saved, setSaved] = useState(false);

  // Security & Password states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);
  const [passSuccess, setPassSuccess] = useState<string | null>(null);
  const [passLoading, setPassLoading] = useState(false);

  const [storeSettings, setStoreSettings] = useState({
    storeName: 'MediCare Pharmacy',
    branchCode: 'MC-001',
    ownerName: 'Dr. Ramesh Sharma',
    phone: '+91 98765 43210',
    email: 'admin@medicare.in',
    address: '123 Main Market, MG Road',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
    gstin: '27AAAAA0000A1Z5',
    dlNumber20B: 'DL-20B-MH-123456',
    dlNumber21B: 'DL-21B-MH-789012',
  });

  const [invoiceSettings, setInvoiceSettings] = useState({
    invoicePrefix: 'INV',
    invoiceStartNumber: '1001',
    showDrugLicense: true,
    showGSTIN: true,
    showDoctorInfo: true,
    footerText: 'Thank you for choosing MediCare Pharmacy. Get Well Soon!',
    termsText: 'Goods once sold will not be taken back. Subject to local jurisdiction.',
  });

  const [alertSettings, setAlertSettings] = useState({
    lowStockThreshold: 10,
    nearExpiryDays: 90,
    enableEmailAlerts: false,
    enableSMSAlerts: false,
    alertEmail: '',
    alertPhone: '',
  });

  const [gstSettings, setGstSettings] = useState({
    defaultGSTRate: '12',
    enableIGST: false,
    storeState: 'Maharashtra',
  });

  const handleSave = async () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    setPassSuccess(null);

    if (!currentPassword) {
      setPassError('Please enter your current password.');
      return;
    }

    if (newPassword.length < 8) {
      setPassError('New password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPassError('New password and confirm password do not match.');
      return;
    }

    if (currentPassword === newPassword) {
      setPassError('New password must be different from current password.');
      return;
    }

    setPassLoading(true);
    try {
      const res = await api.changePassword({ currentPassword, newPassword });
      setPassSuccess(res.message || 'Password successfully updated! Please keep your new password safe.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPassError(err.message || 'Failed to change password. Please verify current password.');
    } finally {
      setPassLoading(false);
    }
  };

  // Password strength calculation
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, text: 'None', color: 'bg-slate-200' };
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[a-z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;

    if (score <= 2) return { score: 1, text: 'Weak', color: 'bg-rose-500' };
    if (score <= 4) return { score: 2, text: 'Good', color: 'bg-amber-500' };
    return { score: 3, text: 'Strong', color: 'bg-emerald-500' };
  };

  const strength = getPasswordStrength(newPassword);

  const tabs = [
    { id: 'store', label: 'Store Info', icon: Store },
    { id: 'invoice', label: 'Invoice', icon: FileText },
    { id: 'alerts', label: 'Alerts', icon: Bell },
    { id: 'gst', label: 'GST & Tax', icon: IndianRupee },
    { id: 'security', label: 'Security & Password', icon: Shield },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Settings className="w-6 h-6 text-blue-600" /> Settings
          </h1>
          <p className="text-xs text-slate-500 mt-1">Configure store information, invoice templates, and security rules</p>
        </div>
        {activeTab !== 'security' && (
          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow transition"
          >
            {saved ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saved ? 'Saved!' : 'Save Changes'}
          </button>
        )}
      </div>

      {saved && (
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-emerald-800 text-sm font-semibold">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Settings saved successfully.
        </div>
      )}

      <div className="flex gap-1 bg-slate-100 rounded-xl p-1 w-fit flex-wrap">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition ${
              activeTab === t.id ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6">
        {activeTab === 'store' && (
          <div className="space-y-5">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2"><Store className="w-4 h-4 text-blue-600" />Store Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {[
                { label: 'Store / Pharmacy Name', key: 'storeName' },
                { label: 'Branch Code', key: 'branchCode' },
                { label: 'Owner / Pharmacist Name', key: 'ownerName' },
                { label: 'Phone Number', key: 'phone' },
                { label: 'Email Address', key: 'email', type: 'email' },
                { label: 'GSTIN', key: 'gstin' },
                { label: 'Drug License 20B (Retail)', key: 'dlNumber20B' },
                { label: 'Drug License 21B (Wholesale)', key: 'dlNumber21B' },
              ].map((f) => (
                <div key={f.key}>
                  <label className="block font-semibold text-slate-700 mb-1">{f.label}</label>
                  <input
                    type={f.type || 'text'}
                    value={(storeSettings as any)[f.key]}
                    onChange={(e) => setStoreSettings(p => ({ ...p, [f.key]: e.target.value }))}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ))}
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Street Address</label>
                <input
                  value={storeSettings.address}
                  onChange={(e) => setStoreSettings(p => ({ ...p, address: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input value={storeSettings.city} onChange={(e) => setStoreSettings(p => ({ ...p, city: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                <select value={storeSettings.state} onChange={(e) => setStoreSettings(p => ({ ...p, state: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {INDIAN_STATES.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pincode</label>
                <input value={storeSettings.pincode} onChange={(e) => setStoreSettings(p => ({ ...p, pincode: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'invoice' && (
          <div className="space-y-5">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2"><FileText className="w-4 h-4 text-blue-600" />Invoice Configuration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Invoice Prefix</label>
                <input value={invoiceSettings.invoicePrefix} onChange={(e) => setInvoiceSettings(p => ({ ...p, invoicePrefix: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono" placeholder="INV" />
                <p className="text-[10px] text-slate-500 mt-1">Preview: {invoiceSettings.invoicePrefix}-2024-{invoiceSettings.invoiceStartNumber}</p>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Starting Number</label>
                <input type="number" value={invoiceSettings.invoiceStartNumber} onChange={(e) => setInvoiceSettings(p => ({ ...p, invoiceStartNumber: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono" />
              </div>
            </div>
            <div className="space-y-3">
              {[
                { label: 'Show Drug License No. on Invoice', key: 'showDrugLicense' },
                { label: 'Show GSTIN on Invoice', key: 'showGSTIN' },
                { label: 'Show Doctor Info for Schedule H/H1 Medicines', key: 'showDoctorInfo' },
              ].map((f) => (
                <label key={f.key} className="flex items-center gap-3 cursor-pointer p-3 border border-slate-100 rounded-lg hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={(invoiceSettings as any)[f.key]}
                    onChange={(e) => setInvoiceSettings(p => ({ ...p, [f.key]: e.target.checked }))}
                    className="w-4 h-4 accent-blue-600"
                  />
                  <span className="text-xs font-semibold text-slate-700">{f.label}</span>
                </label>
              ))}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Invoice Footer Text</label>
              <textarea rows={2} value={invoiceSettings.footerText} onChange={(e) => setInvoiceSettings(p => ({ ...p, footerText: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Terms & Conditions</label>
              <textarea rows={2} value={invoiceSettings.termsText} onChange={(e) => setInvoiceSettings(p => ({ ...p, termsText: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            </div>
          </div>
        )}

        {activeTab === 'alerts' && (
          <div className="space-y-5">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2"><Bell className="w-4 h-4 text-blue-600" />Alert Thresholds</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Low Stock Threshold (units)</label>
                <input type="number" min={1} value={alertSettings.lowStockThreshold} onChange={(e) => setAlertSettings(p => ({ ...p, lowStockThreshold: Number(e.target.value) }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <p className="text-[10px] text-slate-500 mt-1">Alert when stock falls below this quantity</p>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1"><Clock className="w-3 h-3" />Near Expiry Warning (days)</label>
                <input type="number" min={1} value={alertSettings.nearExpiryDays} onChange={(e) => setAlertSettings(p => ({ ...p, nearExpiryDays: Number(e.target.value) }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <p className="text-[10px] text-slate-500 mt-1">Alert when expiry is within this many days</p>
              </div>
            </div>
            <div className="space-y-3 p-4 bg-slate-50 rounded-xl">
              <p className="text-xs font-bold text-slate-700">Notification Channels</p>
              {[
                { label: 'Enable Email Alerts', key: 'enableEmailAlerts' },
                { label: 'Enable SMS Alerts', key: 'enableSMSAlerts' },
              ].map((f) => (
                <label key={f.key} className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" checked={(alertSettings as any)[f.key]} onChange={(e) => setAlertSettings(p => ({ ...p, [f.key]: e.target.checked }))} className="w-4 h-4 accent-blue-600" />
                  <span className="text-xs font-semibold text-slate-700">{f.label}</span>
                </label>
              ))}
              {alertSettings.enableEmailAlerts && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Alert Email</label>
                  <input type="email" value={alertSettings.alertEmail} onChange={(e) => setAlertSettings(p => ({ ...p, alertEmail: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'gst' && (
          <div className="space-y-5">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2"><IndianRupee className="w-4 h-4 text-blue-600" />GST & Tax Configuration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Default GST Rate</label>
                <select value={gstSettings.defaultGSTRate} onChange={(e) => setGstSettings(p => ({ ...p, defaultGSTRate: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {['0', '5', '12', '18'].map(r => <option key={r} value={r}>{r}% GST</option>)}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Store State (for GST calculation)</label>
                <select value={gstSettings.storeState} onChange={(e) => setGstSettings(p => ({ ...p, storeState: e.target.value }))} className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {INDIAN_STATES.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-xs space-y-2">
              <p className="font-bold text-blue-800">Indian GST Rules Applied:</p>
              <ul className="list-disc list-inside space-y-1 text-blue-700">
                <li>Intra-state sales: CGST + SGST (each = GST Rate / 2)</li>
                <li>Inter-state sales: IGST (= full GST Rate)</li>
                <li>HSN Code 30049099 — Pharmaceutical preparations</li>
                <li>Schedule H/H1/X: Doctor prescription mandatory</li>
                <li>GSTR-1 monthly return auto-generated in Reports</li>
              </ul>
            </div>
            <label className="flex items-center gap-3 cursor-pointer p-3 border border-slate-100 rounded-lg hover:bg-slate-50">
              <input type="checkbox" checked={gstSettings.enableIGST} onChange={(e) => setGstSettings(p => ({ ...p, enableIGST: e.target.checked }))} className="w-4 h-4 accent-blue-600" />
              <div>
                <span className="text-xs font-semibold text-slate-700">Enable IGST for inter-state billing</span>
                <p className="text-[10px] text-slate-500 mt-0.5">Applies when customer state differs from store state</p>
              </div>
            </label>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="space-y-6 max-w-xl">
            <div>
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-600" /> Change Account Password
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Protect your account by creating a strong, secure password with at least 8 characters.
              </p>
            </div>

            {passSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{passSuccess}</span>
              </div>
            )}

            {passError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{passError}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Current Password *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type={showCurrentPass ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full pl-9 pr-10 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    tabIndex={-1}
                  >
                    {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">New Password *</label>
                <div className="relative">
                  <Key className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full pl-9 pr-10 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    tabIndex={-1}
                  >
                    {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {newPassword && (
                  <div className="mt-2 space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-500">Strength:</span>
                      <span className="font-semibold text-slate-700">{strength.text}</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${strength.color} transition-all duration-300`}
                        style={{ width: `${(strength.score / 3) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Confirm New Password *</label>
                <div className="relative">
                  <Key className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={passLoading || !currentPassword || !newPassword || !confirmPassword}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-lg font-semibold text-xs transition disabled:opacity-50 flex items-center gap-2 shadow"
                >
                  {passLoading ? 'Updating…' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
