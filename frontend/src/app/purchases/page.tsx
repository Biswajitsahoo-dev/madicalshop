'use client';

import React, { useState, useEffect } from 'react';
import { Truck, Plus, Search, Calendar, FileText, CheckCircle2, ChevronDown, X, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { PurchaseInvoice, Supplier, Medicine } from '@/types';

export default function PurchasesPage() {
  const [purchases, setPurchases] = useState<PurchaseInvoice[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [manualSupplierName, setManualSupplierName] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().slice(0, 10));

  // Line Items in GRN
  const [items, setItems] = useState<
    {
      medicineId: string;
      batchNumber: string;
      expiryDate: string;
      quantity: number;
      freeQuantity: number;
      purchasePrice: number;
      mrp: number;
      gstRate: number;
    }[]
  >([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pData, sData, mData] = await Promise.all([
        api.getPurchases(),
        api.getSuppliers(),
        api.getMedicines(),
      ]);
      setPurchases(pData);
      setSuppliers(sData);
      setMedicines(mData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addItemRow = () => {
    if (medicines.length === 0) return;
    setItems([
      ...items,
      {
        medicineId: medicines[0].id,
        batchNumber: `BATCH-${Date.now().toString().slice(-4)}`,
        expiryDate: '2028-12-31',
        quantity: 50,
        freeQuantity: 0,
        purchasePrice: 100,
        mrp: 150,
        gstRate: medicines[0].gstRate || 12,
      },
    ]);
  };

  const removeItemRow = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const handleCreatePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      setFormError('Please add at least one medicine batch row.');
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      const supplier = suppliers.find((s) => s.id === selectedSupplierId);
      const resolvedSupplierName = selectedSupplierId
        ? supplier?.name || 'Distributor'
        : manualSupplierName.trim() || 'Direct / Manual Purchase';
      const resolvedInvoice = invoiceNumber.trim() || undefined;

      const totalWithTax = items.reduce((sum, i) => {
        const taxable = Number(i.quantity) * Number(i.purchasePrice);
        const tax = taxable * (Number(i.gstRate || 0) / 100);
        return sum + taxable + tax;
      }, 0);

      await api.createPurchase({
        ...(selectedSupplierId ? { supplierId: selectedSupplierId } : {}),
        supplierName: resolvedSupplierName,
        ...(resolvedInvoice ? { invoiceNumber: resolvedInvoice } : {}),
        invoiceDate,
        paidAmount: Number(totalWithTax.toFixed(2)),
        paymentMethod: 'BANK_TRANSFER',
        items: items.map((i) => ({
          medicineId: i.medicineId,
          batchNumber: i.batchNumber,
          expiryDate: i.expiryDate,
          quantity: i.quantity,
          freeQuantity: i.freeQuantity,
          purchasePrice: i.purchasePrice,
          mrp: i.mrp,
          gstRate: i.gstRate,
        })) as any[],
      });

      setModalOpen(false);
      setItems([]);
      setInvoiceNumber('');
      setManualSupplierName('');
      loadData();
    } catch (err: any) {
      console.error(err);
      setFormError(err?.message || 'Failed to record GRN. Please check all fields.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Procurement & Purchase Invoices</h1>
          <p className="text-xs text-slate-500 mt-1">
            Goods Received Notes (GRN), batch generation, input GST tracking, and supplier balances
          </p>
        </div>

        <button
          onClick={() => {
            setFormError(null);
            setSelectedSupplierId(suppliers[0]?.id || '');
            setManualSupplierName('');
            if (items.length === 0) {
              addItemRow();
            }
            setModalOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-md shadow-emerald-600/20 transition"
        >
          <Plus className="w-4 h-4" />
          <span>New Purchase Entry (GRN)</span>
        </button>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[11px] text-slate-500 bg-slate-50 uppercase border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Invoice # & Date</th>
                <th className="py-3 px-4">Supplier Distributor</th>
                <th className="py-3 px-4">Items Count</th>
                <th className="py-3 px-4 text-right">Taxable Amount</th>
                <th className="py-3 px-4 text-right">GST Amount</th>
                <th className="py-3 px-4 text-right">Total Invoice</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Loading purchase history...
                  </td>
                </tr>
              ) : purchases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No purchase invoices entered yet
                  </td>
                </tr>
              ) : (
                purchases.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <p className="font-mono font-bold text-slate-900">{p.invoiceNumber}</p>
                      <p className="text-[10px] text-slate-400">{p.invoiceDate}</p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-800">{p.supplierName}</p>
                      <p className="text-[10px] text-slate-500">{p.items.length} batches received</p>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-700">{p.items.length} items</td>
                    <td className="py-3 px-4 text-right text-slate-600">{formatCurrency(p.subtotal)}</td>
                    <td className="py-3 px-4 text-right text-slate-500">{formatCurrency(p.taxAmount ?? (p.cgstTotal + p.sgstTotal))}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">{formatCurrency(p.totalAmount)}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {p.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Purchase GRN Modal */}
      {modalOpen && (
        <div className="fixed inset-0 !mt-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-4xl p-6 space-y-4 text-slate-900 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Truck className="w-4 h-4" />
                </div>
                <span>Enter Goods Received Note (GRN)</span>
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePurchase} className="space-y-4 text-xs">
              {formError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                    Supplier Distributor (Optional)
                  </label>
                  <div className="relative">
                    <select
                      value={selectedSupplierId}
                      onChange={(e) => setSelectedSupplierId(e.target.value)}
                      className="w-full h-9 pl-3 pr-8 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 appearance-none focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                    >
                      <option value="">-- Direct / Manual Entry --</option>
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.phone})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                    Supplier Invoice # (Optional)
                  </label>
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    placeholder="Auto-generated if blank"
                    className="w-full h-9 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 font-mono placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">Invoice Date *</label>
                  <input
                    type="date"
                    required
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="w-full h-9 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                  />
                </div>
              </div>

              {!selectedSupplierId && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                    Manual Supplier / Source Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={manualSupplierName}
                    onChange={(e) => setManualSupplierName(e.target.value)}
                    placeholder="e.g. Local Wholesaler / Direct Purchase (leave blank for Direct / Manual Purchase)"
                    className="w-full h-9 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition"
                  />
                </div>
              )}

              {/* Items List */}
              <div className="border border-slate-200 rounded-lg p-3 space-y-3 bg-slate-50">
                <div className="flex justify-between items-center">
                  <h4 className="font-bold text-slate-800 text-xs">Received Medicine Batches</h4>
                  <button
                    type="button"
                    onClick={addItemRow}
                    className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-100 rounded text-[11px] font-bold text-emerald-700 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Row
                  </button>
                </div>

                <div className="space-y-2">
                  {items.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-7 gap-2 bg-white p-2.5 rounded border border-slate-200 items-center">
                      <div className="col-span-2">
                        <label className="text-[10px] text-slate-400 font-semibold">Medicine</label>
                        <select
                          value={row.medicineId}
                          onChange={(e) => {
                            const updated = [...items];
                            updated[idx].medicineId = e.target.value;
                            setItems(updated);
                          }}
                          className="w-full py-1 px-1.5 border border-slate-200 rounded text-xs"
                        >
                          {medicines.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] text-slate-400 font-semibold">Batch No</label>
                        <input
                          type="text"
                          required
                          value={row.batchNumber}
                          onChange={(e) => {
                            const updated = [...items];
                            updated[idx].batchNumber = e.target.value;
                            setItems(updated);
                          }}
                          className="w-full py-1 px-1.5 border border-slate-200 rounded text-xs font-mono"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] text-slate-400 font-semibold">Expiry Date</label>
                        <input
                          type="date"
                          required
                          value={row.expiryDate}
                          onChange={(e) => {
                            const updated = [...items];
                            updated[idx].expiryDate = e.target.value;
                            setItems(updated);
                          }}
                          className="w-full py-1 px-1.5 border border-slate-200 rounded text-xs"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] text-slate-400 font-semibold">Qty (Units)</label>
                        <input
                          type="number"
                          min="1"
                          required
                          value={row.quantity}
                          onChange={(e) => {
                            const updated = [...items];
                            updated[idx].quantity = Number(e.target.value);
                            setItems(updated);
                          }}
                          className="w-full py-1 px-1.5 border border-slate-200 rounded text-xs font-bold"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] text-slate-400 font-semibold">Cost / MRP</label>
                        <div className="flex gap-1">
                          <input
                            type="number"
                            min="0"
                            placeholder="Cost"
                            value={row.purchasePrice}
                            onChange={(e) => {
                              const updated = [...items];
                              updated[idx].purchasePrice = Number(e.target.value);
                              setItems(updated);
                            }}
                            className="w-1/2 py-1 px-1 border border-slate-200 rounded text-xs"
                          />
                          <input
                            type="number"
                            min="0"
                            placeholder="MRP"
                            value={row.mrp}
                            onChange={(e) => {
                              const updated = [...items];
                              updated[idx].mrp = Number(e.target.value);
                              setItems(updated);
                            }}
                            className="w-1/2 py-1 px-1 border border-slate-200 rounded text-xs font-bold"
                          />
                        </div>
                      </div>

                      <div className="text-right flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => removeItemRow(idx)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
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
                  disabled={saving}
                  className="h-9 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold shadow-sm transition disabled:opacity-60"
                >
                  {saving ? 'Recording...' : 'Record GRN & Inward Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
