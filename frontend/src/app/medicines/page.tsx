'use client';

import React, { useState, useEffect } from 'react';
import { Pill, Search, Plus, Filter, AlertCircle, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Medicine, PrescriptionType } from '@/types';

export default function MedicinesPage() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);

  // New Medicine Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    genericName: '',
    brandName: '',
    manufacturer: '',
    dosageForm: 'Tablet',
    strength: '500mg',
    packSize: '10 Tablets / Strip',
    hsnCode: '30049099',
    gstRate: 12,
    prescriptionRequired: false,
    prescriptionType: 'OTC' as PrescriptionType,
    barcode: '',
    reorderLevel: 10,
    rackLocation: '',
  });

  const loadMedicines = async () => {
    setLoading(true);
    try {
      const allData = await api.getMedicines();
      const list = Array.isArray(allData) ? allData : (allData as any)?.items || [];
      const data = list.filter((m: any) => {
        const matchSearch = !searchTerm || m.name?.toLowerCase().includes(searchTerm.toLowerCase()) || m.genericName?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchType = selectedType === 'ALL' || m.prescriptionType === selectedType;
        return matchSearch && matchType;
      });
      setMedicines(data);
    } catch (err) {
      console.error('Failed to load medicines:', err);
      setMedicines([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMedicines();
  }, [searchTerm, selectedType]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createMedicine(formData as any);
      setModalOpen(false);
      loadMedicines();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Medicine Master Catalog</h1>
          <p className="text-xs text-slate-500 mt-1">
            Indian pharmaceutical database with HSN codes, GST rates, and Drugs Act Schedule tracking
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-md shadow-emerald-600/20 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Medicine</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3 justify-between items-center">
        <div className="relative flex-1 w-full sm:max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by brand, generic, manufacturer, or barcode..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="py-2 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none"
          >
            <option value="ALL">All Schedule Types</option>
            <option value="OTC">OTC (Over the counter)</option>
            <option value="SCHEDULE_H">Schedule H</option>
            <option value="SCHEDULE_H1">Schedule H1 (Controlled)</option>
            <option value="SCHEDULE_X">Schedule X (Psychotropic)</option>
          </select>
        </div>
      </div>

      {/* Medicines Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[11px] text-slate-500 bg-slate-50 uppercase border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Medicine Name & Formulation</th>
                <th className="py-3 px-4">Manufacturer</th>
                <th className="py-3 px-4">HSN & GST</th>
                <th className="py-3 px-4">Schedule Category</th>
                <th className="py-3 px-4">Rack</th>
                <th className="py-3 px-4 text-right">Available Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Loading medicine catalog...
                  </td>
                </tr>
              ) : medicines.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    <p className="font-semibold text-slate-700 text-sm">No medicines found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {searchTerm || selectedType !== 'ALL'
                        ? 'No medicines match your search criteria.'
                        : 'Catalog is empty. Click "+ Add New Medicine" above to add your first pharmaceutical item.'}
                    </p>
                  </td>
                </tr>
              ) : (
                medicines.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{m.name}</p>
                      <p className="text-[10px] text-slate-500">{m.genericName}</p>
                      <span className="text-[10px] text-slate-400">{m.dosageForm} • {m.packSize}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">{m.manufacturer}</td>
                    <td className="py-3 px-4">
                      <p className="font-mono text-slate-700">{m.hsnCode || '30049099'}</p>
                      <span className="text-[10px] font-bold text-slate-500">{m.gstRate}% GST</span>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          m.prescriptionType === 'SCHEDULE_H1'
                            ? 'bg-rose-100 text-rose-800'
                            : m.prescriptionType === 'SCHEDULE_H'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {m.prescriptionType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{m.rackLocation || 'Shelf A1'}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {m.totalStock ?? 0} packs
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Medicine Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-xl p-6 space-y-4 text-slate-900 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Pill className="w-4 h-4 text-emerald-600" /> Add Medicine Master Entry
              </h3>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold">
                ×
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Brand Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Augmentin 625 Duo"
                    className="w-full py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Generic / Composition *</label>
                  <input
                    type="text"
                    required
                    value={formData.genericName}
                    onChange={(e) => setFormData({ ...formData, genericName: e.target.value })}
                    placeholder="e.g. Amoxycillin + Clavulanic Acid"
                    className="w-full py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Manufacturer *</label>
                  <input
                    type="text"
                    required
                    value={formData.manufacturer}
                    onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                    placeholder="e.g. GlaxoSmithKline"
                    className="w-full py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Barcode (EAN/UPC)</label>
                  <input
                    type="text"
                    value={formData.barcode}
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                    placeholder="e.g. 890123456001"
                    className="w-full py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Dosage Form</label>
                  <select
                    value={formData.dosageForm}
                    onChange={(e) => setFormData({ ...formData, dosageForm: e.target.value })}
                    className="w-full py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  >
                    <option value="Tablet">Tablet</option>
                    <option value="Capsule">Capsule</option>
                    <option value="Syrup">Syrup</option>
                    <option value="Injection">Injection</option>
                    <option value="Ointment">Ointment</option>
                    <option value="Drops">Drops</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Pack Size</label>
                  <input
                    type="text"
                    value={formData.packSize}
                    onChange={(e) => setFormData({ ...formData, packSize: e.target.value })}
                    placeholder="10 Tablets / Strip"
                    className="w-full py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">HSN Code</label>
                  <input
                    type="text"
                    value={formData.hsnCode}
                    onChange={(e) => setFormData({ ...formData, hsnCode: e.target.value })}
                    className="w-full py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">GST Rate (%)</label>
                  <select
                    value={formData.gstRate}
                    onChange={(e) => setFormData({ ...formData, gstRate: Number(e.target.value) })}
                    className="w-full py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  >
                    <option value={0}>0% (Exempt)</option>
                    <option value={5}>5%</option>
                    <option value={12}>12% (Standard)</option>
                    <option value={18}>18%</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Drugs Act Schedule</label>
                  <select
                    value={formData.prescriptionType}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        prescriptionType: e.target.value as PrescriptionType,
                        prescriptionRequired: e.target.value !== 'OTC',
                      })
                    }
                    className="w-full py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  >
                    <option value="OTC">OTC (Over the Counter)</option>
                    <option value="SCHEDULE_H">Schedule H (Prescription)</option>
                    <option value="SCHEDULE_H1">Schedule H1 (Controlled Register)</option>
                    <option value="SCHEDULE_X">Schedule X (Psychotropic)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold"
                >
                  Save Medicine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
