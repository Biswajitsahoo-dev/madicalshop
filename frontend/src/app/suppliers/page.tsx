'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Truck, Plus, Search, Phone, Mail, MapPin, IndianRupee, Edit2, X, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { Supplier } from '@/types';

const formatCurrency = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

const EMPTY_SUPPLIER: Omit<Supplier, 'id' | 'outstandingBalance' | 'totalPurchases' | 'createdAt'> = {
  name: '',
  companyName: '',
  contactPerson: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  gstin: '',
  dlNumber: '',
  creditDays: 30,
  isActive: true,
};

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_SUPPLIER });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getSuppliers();
      setSuppliers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadSuppliers(); }, [loadSuppliers]);

  const filtered = suppliers.filter((s) =>
    !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.phone.includes(search)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      await api.createSupplier(form as any);
      setModalOpen(false);
      setForm({ ...EMPTY_SUPPLIER });
      await loadSuppliers();
    } catch (err: any) {
      console.error(err);
      setFormError(err?.message || 'Failed to save supplier. Please check all fields.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Suppliers</h1>
          <p className="text-xs text-slate-500 mt-1">Manage pharmaceutical distributors and vendors</p>
        </div>
        <button
          onClick={() => {
            setFormError(null);
            setModalOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow transition"
        >
          <Plus className="w-4 h-4" /> Add Supplier
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Search by name or phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Suppliers', value: suppliers.length, color: 'blue' },
          { label: 'Active', value: suppliers.filter((s) => s.isActive).length, color: 'emerald' },
          {
            label: 'Outstanding',
            value: formatCurrency(suppliers.reduce((a, s) => a + Number(s.outstandingBalance || 0), 0)),
            color: 'rose',
          },
          { label: 'Total Purchases', value: formatCurrency(suppliers.reduce((a, s) => a + Number(s.totalPurchases || 0), 0)), color: 'violet' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <p className="text-xs text-slate-500">{stat.label}</p>
            <p className={`text-xl font-bold mt-1 text-${stat.color}-700`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                {['Supplier', 'Contact', 'GSTIN / DL No.', 'Credit Days', 'Outstanding', 'Total Purchases', 'Status'].map((h) => (
                  <th key={h} className="py-3 px-4 text-left font-semibold text-slate-600 uppercase tracking-wide text-[10px]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={7} className="py-16 text-center text-slate-400 text-sm">Loading suppliers…</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="py-16 text-center text-slate-400 text-sm">No suppliers found</td></tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                          <Truck className="w-4 h-4 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{s.name}</p>
                          <p className="text-[10px] text-slate-500">{s.companyName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 text-slate-600"><Phone className="w-3 h-3" /> {s.phone}</div>
                      <div className="flex items-center gap-1 text-slate-500 mt-0.5"><Mail className="w-3 h-3" /> {s.email}</div>
                      <div className="flex items-center gap-1 text-slate-400 mt-0.5"><MapPin className="w-3 h-3" /> {s.city}, {s.state}</div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-mono text-slate-700">{s.gstin || '—'}</p>
                      <p className="text-[10px] text-slate-500">DL: {s.dlNumber || '—'}</p>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-700">{s.creditDays ?? 30} days</td>
                    <td className="py-3 px-4 text-right">
                      <span className={`font-bold ${Number(s.outstandingBalance || 0) > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                        {formatCurrency(Number(s.outstandingBalance || 0))}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-slate-700">{formatCurrency(Number(s.totalPurchases || 0))}</td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${s.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                        {s.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Supplier Modal */}
      {modalOpen && (
        <div className="fixed inset-0 !mt-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Truck className="w-5 h-5 text-blue-600" /> Add New Supplier
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold text-xl">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
              {formError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Supplier Name *', key: 'name', required: true },
                  { label: 'Company Name', key: 'companyName' },
                  { label: 'Contact Person', key: 'contactPerson' },
                  { label: 'Phone *', key: 'phone', required: true },
                  { label: 'Email', key: 'email', type: 'email' },
                  { label: 'GSTIN', key: 'gstin' },
                  { label: 'Drug License No.', key: 'dlNumber' },
                  { label: 'Credit Days', key: 'creditDays', type: 'number' },
                ].map((f) => (
                  <div key={f.key}>
                    <label className="block font-semibold text-slate-700 mb-1">{f.label}</label>
                    <input
                      type={f.type || 'text'}
                      required={f.required}
                      value={(form as any)[f.key]}
                      onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                ))}
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Address</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                {[
                  { label: 'City', key: 'city' },
                  { label: 'State', key: 'state' },
                  { label: 'Pincode', key: 'pincode' },
                ].map((f) => (
                  <div key={f.key}>
                    <label className="block font-semibold text-slate-700 mb-1">{f.label}</label>
                    <input
                      value={(form as any)[f.key]}
                      onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                ))}
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="flex-1 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-semibold transition">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition disabled:opacity-50">
                  {saving ? 'Saving…' : 'Save Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
