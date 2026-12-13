'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { RotateCcw, Search, Package, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { SaleInvoice, ReturnInvoice } from '@/types';

const formatCurrency = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(n);

export default function ReturnsPage() {
  const [sales, setSales] = useState<SaleInvoice[]>([]);
  const [returns, setReturns] = useState<ReturnInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'process' | 'history'>('process');
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [selectedSale, setSelectedSale] = useState<SaleInvoice | null>(null);
  const [returnItems, setReturnItems] = useState<{ [itemIdx: number]: { quantity: number; reason: string; restock: boolean } }>({});
  const [refundMethod, setRefundMethod] = useState<'CASH' | 'CREDIT_NOTE' | 'UPI'>('CASH');
  const [notes, setNotes] = useState('');
  const [processing, setProcessing] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [s, r] = await Promise.all([api.getSales(), api.getReturns()]);
      setSales(s);
      setReturns(r);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const matchedSale = sales.find((s) =>
    s.invoiceNumber.toLowerCase() === invoiceSearch.toLowerCase().trim()
  );

  const handleSelectSale = (s: SaleInvoice) => {
    setSelectedSale(s);
    // Initialize all items with 0 quantity
    const init: typeof returnItems = {};
    s.items.forEach((_, i) => { init[i] = { quantity: 0, reason: 'NOT_NEEDED', restock: true }; });
    setReturnItems(init);
  };

  const getUnitPrice = (item: any) => Number(item.sellingPrice ?? item.unitPrice ?? 0);
  const getDiscount = (item: any) => Number(item.discountPercent ?? 0);

  const totalRefund = selectedSale
    ? selectedSale.items.reduce((acc, item, i) => {
        const q = returnItems[i]?.quantity || 0;
        return acc + q * getUnitPrice(item) * (1 - getDiscount(item) / 100);
      }, 0)
    : 0;

  const handleProcess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSale) return;
    setProcessing(true);
    setErrorMsg('');
    try {
      const items = selectedSale.items
        .map((item, i) => {
          const price = getUnitPrice(item);
          const disc = getDiscount(item);
          const qty = returnItems[i]?.quantity || 0;
          return {
            medicineId: item.medicineId,
            batchId: (item as any).batchId,
            saleItemId: (item as any).id,
            medicineName: item.medicineName,
            batchNumber: item.batchNumber,
            quantity: qty,
            unitPrice: price,
            refundAmount: qty * price * (1 - disc / 100),
            reason: (returnItems[i]?.reason || 'NOT_NEEDED') as any,
            restock: returnItems[i]?.restock ?? true,
          };
        })
        .filter((item) => item.quantity > 0);

      await api.createReturn({
        originalInvoiceId: selectedSale.id,
        saleId: selectedSale.id,
        customerId: selectedSale.customerId,
        originalInvoiceNumber: selectedSale.invoiceNumber,
        customerName: selectedSale.customerName,
        customerPhone: selectedSale.customerPhone,
        items,
        totalRefundAmount: totalRefund,
        refundMethod,
        processedBy: 'Admin',
        notes,
      } as any);

      setSuccess(true);
      setSelectedSale(null);
      setInvoiceSearch('');
      setNotes('');
      setTimeout(() => { setSuccess(false); loadData(); }, 2000);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err?.message || 'Failed to process return');
    } finally {
      setProcessing(false);
    }
  };

  const REASONS = ['NOT_NEEDED', 'WRONG_ITEM', 'DAMAGED', 'EXPIRED', 'DOCTOR_STOPPED'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Returns Processing</h1>
          <p className="text-xs text-slate-500 mt-1">Process customer sales returns and restore stock</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setTab('process')} className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${tab === 'process' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            Process Return
          </button>
          <button onClick={() => setTab('history')} className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${tab === 'history' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            History ({returns.length})
          </button>
        </div>
      </div>

      {success && (
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-emerald-800 text-sm font-semibold">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          Return processed successfully! Stock restored.
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-3 bg-rose-50 border border-rose-200 rounded-xl p-4 text-rose-800 text-sm font-semibold">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          {errorMsg}
        </div>
      )}

      {tab === 'process' ? (
        <div className="space-y-5">
          {/* Invoice Lookup */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2"><Search className="w-4 h-4 text-blue-600" />Find Original Invoice</h3>
            <div className="flex gap-3">
              <input
                className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                placeholder="Enter invoice number (e.g. INV-2024-001)"
                value={invoiceSearch}
                onChange={(e) => { setInvoiceSearch(e.target.value); setSelectedSale(null); }}
              />
              {matchedSale && !selectedSale && (
                <button
                  onClick={() => handleSelectSale(matchedSale)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition"
                >
                  Load Invoice
                </button>
              )}
            </div>
            {invoiceSearch && !matchedSale && (
              <div className="flex items-center gap-2 text-amber-700 text-xs">
                <AlertCircle className="w-4 h-4" /> Invoice not found. Check the invoice number.
              </div>
            )}
          </div>

          {/* Return Form */}
          {selectedSale && (
            <form onSubmit={handleProcess} className="space-y-5">
              <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-blue-50/50 flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{selectedSale.invoiceNumber}</h3>
                    <p className="text-[10px] text-slate-500">{selectedSale.customerName} · {new Date(selectedSale.saleDate).toLocaleDateString('en-IN')}</p>
                  </div>
                  <button type="button" onClick={() => setSelectedSale(null)} className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                    <ArrowLeft className="w-3 h-3" /> Change
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-b border-slate-100">
                      <tr>
                        {['Medicine', 'Batch', 'Sold Qty', 'Return Qty', 'Reason', 'Restock', 'Refund'].map(h => (
                          <th key={h} className="py-3 px-4 text-left font-semibold text-slate-600 uppercase tracking-wide text-[10px]">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {selectedSale.items.map((item, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-semibold text-slate-800">{item.medicineName}</td>
                          <td className="py-3 px-4 font-mono text-slate-500">{item.batchNumber}</td>
                          <td className="py-3 px-4 text-slate-600">{item.quantity}</td>
                          <td className="py-3 px-4">
                            <input
                              type="number"
                              min={0}
                              max={item.quantity}
                              value={returnItems[i]?.quantity || 0}
                              onChange={(e) => setReturnItems(p => ({ ...p, [i]: { ...p[i], quantity: Number(e.target.value) } }))}
                              className="w-16 border border-slate-200 rounded px-2 py-1 text-center focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                          </td>
                          <td className="py-3 px-4">
                            <select
                              value={returnItems[i]?.reason || 'NOT_NEEDED'}
                              onChange={(e) => setReturnItems(p => ({ ...p, [i]: { ...p[i], reason: e.target.value } }))}
                              className="border border-slate-200 rounded px-2 py-1 text-[10px] focus:outline-none focus:ring-1 focus:ring-blue-500"
                            >
                              {REASONS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
                            </select>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <input
                              type="checkbox"
                              checked={returnItems[i]?.restock ?? true}
                              onChange={(e) => setReturnItems(p => ({ ...p, [i]: { ...p[i], restock: e.target.checked } }))}
                              className="w-4 h-4 accent-blue-600"
                            />
                          </td>
                          <td className="py-3 px-4 font-semibold text-emerald-700">
                            {formatCurrency((returnItems[i]?.quantity || 0) * getUnitPrice(item) * (1 - getDiscount(item) / 100))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
                  <label className="block text-xs font-bold text-slate-700">Refund Method</label>
                  <div className="space-y-2">
                    {(['CASH', 'CREDIT_NOTE', 'UPI'] as const).map((m) => (
                      <label key={m} className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="refundMethod" value={m} checked={refundMethod === m} onChange={() => setRefundMethod(m)} className="accent-blue-600" />
                        <span className="text-xs font-semibold text-slate-700">{m.replace('_', ' ')}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-2">
                  <label className="block text-xs font-bold text-slate-700">Notes</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={4}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    placeholder="Reason for return…"
                  />
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 shadow-sm flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-emerald-700 font-semibold">Total Refund Amount</p>
                    <p className="text-3xl font-black text-emerald-700 mt-2">{formatCurrency(totalRefund)}</p>
                    <p className="text-[10px] text-emerald-600 mt-1">via {refundMethod.replace('_', ' ')}</p>
                  </div>
                  <button
                    type="submit"
                    disabled={processing || totalRefund <= 0}
                    className="mt-4 w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-sm shadow transition disabled:opacity-50"
                  >
                    <RotateCcw className="w-4 h-4 inline mr-1" />
                    {processing ? 'Processing…' : 'Process Return'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      ) : (
        /* Returns History */
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  {['Return No.', 'Original Invoice', 'Date', 'Customer', 'Items', 'Refund Amount', 'Method', 'Processed By'].map(h => (
                    <th key={h} className="py-3 px-4 text-left font-semibold text-slate-600 uppercase tracking-wide text-[10px]">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {loading ? (
                  <tr><td colSpan={8} className="py-16 text-center text-slate-400 text-sm">Loading returns…</td></tr>
                ) : returns.length === 0 ? (
                  <tr><td colSpan={8} className="py-16 text-center text-slate-400 text-sm">No returns processed yet</td></tr>
                ) : (
                  returns.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-bold text-rose-700">{r.returnNumber}</td>
                      <td className="py-3 px-4 font-mono text-blue-700">{r.originalInvoiceNumber}</td>
                      <td className="py-3 px-4 text-slate-500">{new Date(r.returnDate).toLocaleDateString('en-IN')}</td>
                      <td className="py-3 px-4 font-semibold text-slate-800">{r.customerName}</td>
                      <td className="py-3 px-4 text-slate-600">{Array.isArray(r.items) ? r.items.length : 0} items</td>
                      <td className="py-3 px-4 text-right font-bold text-rose-700">{formatCurrency(Number(r.totalRefundAmount || 0))}</td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">{(r.refundMethod || 'CASH').replace('_', ' ')}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">{r.processedBy}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
