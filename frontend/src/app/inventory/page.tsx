'use client';

import React, { useState, useEffect } from 'react';
import { Boxes, AlertTriangle, Clock, RefreshCw, Plus, ArrowRightLeft } from 'lucide-react';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { Batch, StockAdjustment } from '@/types';

export default function InventoryPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [filterType, setFilterType] = useState<'ALL' | 'LOW' | 'NEAR_EXPIRY' | 'EXPIRED'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  // Adjustment Modal
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [adjustQty, setAdjustQty] = useState(-1);
  const [adjustReason, setAdjustReason] = useState('Damaged packaging / broken during handling');
  const [adjusting, setAdjusting] = useState(false);
  const [adjustError, setAdjustError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      let data: Batch[] = [];
      if (filterType === 'LOW') {
        data = await api.getLowStockBatches();
      } else if (filterType === 'NEAR_EXPIRY') {
        data = await api.getNearExpiryBatches(90);
      } else {
        data = await api.getBatches();
      }
      setBatches(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterType]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatch) return;
    if (adjustQty === 0) {
      setAdjustError('Adjustment quantity cannot be 0.');
      return;
    }

    setAdjustError(null);
    setAdjusting(true);
    try {
      await api.createAdjustment({
        medicineId: selectedBatch.medicineId,
        batchId: selectedBatch.id,
        adjustmentType: adjustQty < 0 ? 'DAMAGE' : 'INVENTORY_COUNT',
        quantityAdjusted: adjustQty,
        reason: adjustReason,
      });

      setAdjustModalOpen(false);
      setSelectedBatch(null);
      await loadData();
    } catch (err: any) {
      console.error(err);
      setAdjustError(err?.message || 'Failed to apply stock adjustment.');
    } finally {
      setAdjusting(false);
    }
  };

  const filteredBatches = batches.filter((b) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      b.medicineName?.toLowerCase().includes(term) ||
      b.batchNumber.toLowerCase().includes(term) ||
      b.supplierName?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Batch-Wise Inventory Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time stock balances, FEFO expiry tracking, and physical stock adjustments
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg shadow-sm transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reload</span>
          </button>
        </div>
      </div>

      {/* Tabs Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-center bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex gap-1 overflow-x-auto w-full sm:w-auto">
          <button
            onClick={() => setFilterType('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              filterType === 'ALL' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            All Stock
          </button>
          <button
            onClick={() => setFilterType('LOW')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              filterType === 'LOW' ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Low Stock Alerts
          </button>
          <button
            onClick={() => setFilterType('NEAR_EXPIRY')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              filterType === 'NEAR_EXPIRY' ? 'bg-rose-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Near Expiry (&lt;90 Days)
          </button>
        </div>

        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Filter by drug name or batch..."
          className="w-full sm:w-64 py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none"
        />
      </div>

      {/* Batches Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[11px] text-slate-500 bg-slate-50 uppercase border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Medicine Name</th>
                <th className="py-3 px-4">Batch Number</th>
                <th className="py-3 px-4">Expiry Date</th>
                <th className="py-3 px-4 text-right">Purchase Rate</th>
                <th className="py-3 px-4 text-right">Selling MRP</th>
                <th className="py-3 px-4 text-right">In Stock</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Loading inventory records...
                  </td>
                </tr>
              ) : filteredBatches.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No batches found matching filter criteria
                  </td>
                </tr>
              ) : (
                filteredBatches.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900">{b.medicineName}</p>
                      <p className="text-[10px] text-slate-500">{b.supplierName || 'Distributor'}</p>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-700">{b.batchNumber}</td>
                    <td className="py-3 px-4">
                      <span className="font-medium text-slate-700">{b.expiryDate}</span>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-600">{formatCurrency(b.purchasePrice)}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">{formatCurrency(b.mrp)}</td>
                    <td className="py-3 px-4 text-right font-extrabold text-slate-900">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] ${
                          b.quantity <= 10
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-50 text-emerald-800'
                        }`}
                      >
                        {b.quantity} packs
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => {
                          setAdjustError(null);
                          setSelectedBatch(b);
                          setAdjustModalOpen(true);
                        }}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-semibold transition"
                      >
                        Adjust Stock
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Stock Modal */}
      {adjustModalOpen && selectedBatch && (
        <div className="fixed inset-0 !mt-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Stock Adjustment</h3>
                <p className="text-xs text-slate-500">{selectedBatch.medicineName} ({selectedBatch.batchNumber})</p>
              </div>
              <button onClick={() => setAdjustModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold">
                ×
              </button>
            </div>

            <form onSubmit={handleAdjust} className="space-y-3 text-xs">
              {adjustError && (
                <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{adjustError}</span>
                </div>
              )}
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Current Stock: {selectedBatch.quantity} units
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    required
                    value={adjustQty}
                    onChange={(e) => setAdjustQty(Number(e.target.value))}
                    className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold"
                  />
                  <span className="text-slate-500 font-medium">units</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  Use negative numbers for damaged/expired write-offs, positive for found stock.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Reason for Adjustment</label>
                <textarea
                  rows={2}
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAdjustModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjusting}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold disabled:opacity-60"
                >
                  {adjusting ? 'Applying...' : 'Apply Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
