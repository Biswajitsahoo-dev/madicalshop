'use client';

import React, { useState, useEffect } from 'react';
import { ShoppingBag, Search, FileText, Eye, X, Calendar, IndianRupee } from 'lucide-react';
import { api } from '@/lib/api';
import { SaleInvoice } from '@/types';

const formatCurrency = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);

export default function SalesPage() {
  const [sales, setSales] = useState<SaleInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedSale, setSelectedSale] = useState<SaleInvoice | null>(null);

  useEffect(() => {
    api.getSales()
      .then(setSales)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filtered = sales.filter((s) =>
    !search ||
    s.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
    s.customerName.toLowerCase().includes(search.toLowerCase()) ||
    (s.customerPhone && s.customerPhone.includes(search))
  );

  const totalRevenue = filtered.reduce((a, s) => a + s.totalAmount, 0);
  const totalGST = filtered.reduce((a, s) => a + s.cgstTotal + s.sgstTotal, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sales History</h1>
          <p className="text-xs text-slate-500 mt-1">All billing transactions and invoices</p>
        </div>
        <div className="relative max-w-sm w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Search invoice, customer, phone…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Bills', value: filtered.length, color: 'blue' },
          { label: 'Total Revenue', value: formatCurrency(totalRevenue), color: 'emerald' },
          { label: 'GST Collected', value: formatCurrency(totalGST), color: 'violet' },
          { label: 'Avg Bill Value', value: formatCurrency(filtered.length ? totalRevenue / filtered.length : 0), color: 'amber' },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <p className="text-xs text-slate-500">{s.label}</p>
            <p className={`text-xl font-bold mt-1 text-${s.color}-700`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                {['Invoice No.', 'Date', 'Customer', 'Items', 'Taxable', 'GST', 'Total', 'Payment', 'Status', ''].map((h) => (
                  <th key={h} className="py-3 px-4 text-left font-semibold text-slate-600 uppercase tracking-wide text-[10px]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={10} className="py-16 text-center text-slate-400 text-sm">Loading sales…</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={10} className="py-16 text-center text-slate-400 text-sm">No sales found</td></tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-blue-700">{s.invoiceNumber}</td>
                    <td className="py-3 px-4 text-slate-500">
                      <div className="flex items-center gap-1"><Calendar className="w-3 h-3" />{new Date(s.saleDate).toLocaleDateString('en-IN')}</div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-800">{s.customerName}</p>
                      {s.customerPhone && <p className="text-[10px] text-slate-500">{s.customerPhone}</p>}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{(s.items || []).length} items</td>
                    <td className="py-3 px-4 text-right text-slate-600">{formatCurrency(s.taxableAmount || 0)}</td>
                    <td className="py-3 px-4 text-right text-slate-500">{formatCurrency((s.cgstTotal || 0) + (s.sgstTotal || 0))}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">{formatCurrency(s.totalAmount || 0)}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">{s.paymentMethod}</span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        s.paymentStatus === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' :
                        s.paymentStatus === 'REFUNDED' ? 'bg-rose-100 text-rose-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>{s.paymentStatus}</span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => setSelectedSale(s)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice Detail Modal */}
      {selectedSale && (
        <div className="fixed inset-0 !mt-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" /> {selectedSale.invoiceNumber}
              </h2>
              <button onClick={() => setSelectedSale(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div><span className="text-slate-500">Date:</span> <span className="font-semibold">{new Date(selectedSale.saleDate).toLocaleDateString('en-IN')}</span></div>
                <div><span className="text-slate-500">Customer:</span> <span className="font-semibold">{selectedSale.customerName}</span></div>
                {selectedSale.doctorName && <div><span className="text-slate-500">Doctor:</span> <span className="font-semibold">{selectedSale.doctorName}</span></div>}
                {selectedSale.doctorRegNo && <div><span className="text-slate-500">Reg No:</span> <span className="font-mono">{selectedSale.doctorRegNo}</span></div>}
                <div><span className="text-slate-500">Payment:</span> <span className="font-semibold">{selectedSale.paymentMethod}</span></div>
                <div><span className="text-slate-500">Billed By:</span> <span className="font-semibold">{selectedSale.billedByName}</span></div>
              </div>

              <div className="border border-slate-100 rounded-lg overflow-hidden">
                <table className="w-full text-[10px]">
                  <thead className="bg-slate-50"><tr>
                    {['Medicine', 'Batch', 'Qty', 'MRP', 'Disc%', 'GST%', 'Total'].map(h => (
                      <th key={h} className="py-2 px-2 text-left font-semibold text-slate-600">{h}</th>
                    ))}
                  </tr></thead>
                  <tbody className="divide-y divide-slate-50">
                    {(selectedSale.items || []).map((item, i) => (
                      <tr key={i}>
                        <td className="py-2 px-2 font-semibold text-slate-800">{item.medicineName}</td>
                        <td className="py-2 px-2 font-mono text-slate-500">{item.batchNumber}</td>
                        <td className="py-2 px-2">{item.quantity}</td>
                        <td className="py-2 px-2">₹{item.mrp}</td>
                        <td className="py-2 px-2">{item.discountPercent}%</td>
                        <td className="py-2 px-2">{item.gstRate}%</td>
                        <td className="py-2 px-2 font-bold">₹{Number(item.totalAmount || 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-1 text-right border-t border-slate-100 pt-3">
                <div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span>{formatCurrency(selectedSale.subtotal)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Discount</span><span>-{formatCurrency(selectedSale.discountAmount)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">CGST</span><span>{formatCurrency(selectedSale.cgstTotal)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">SGST</span><span>{formatCurrency(selectedSale.sgstTotal)}</span></div>
                <div className="flex justify-between font-bold text-sm border-t border-slate-200 pt-2 mt-2">
                  <span>Grand Total</span><span className="text-blue-700">{formatCurrency(selectedSale.totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
