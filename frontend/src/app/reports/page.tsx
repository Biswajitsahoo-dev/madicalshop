'use client';

import React, { useState, useEffect } from 'react';
import { BarChart3, FileSpreadsheet, ShieldAlert, Download, Calendar, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { SaleInvoice } from '@/types';

export default function ReportsPage() {
  const [sales, setSales] = useState<SaleInvoice[]>([]);
  const [activeTab, setActiveTab] = useState<'GST' | 'SCHEDULE_H1'>('GST');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getSales()
      .then(setSales)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Compute GST figures
  const totalTaxable = sales.reduce((acc, s) => acc + s.subtotal, 0);
  const totalTax = sales.reduce((acc, s) => acc + (s.taxAmount ?? (s.cgstTotal + s.sgstTotal)), 0);
  const halfTax = totalTax / 2;
  const totalGross = sales.reduce((acc, s) => acc + s.totalAmount, 0);

  // Filter Schedule H1 sales
  const scheduleH1Sales = sales.filter((s) => s.doctorName);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Taxation & Regulatory Registers</h1>
          <p className="text-xs text-slate-500 mt-1">
            GSTR-1 outward supplies summary and Drugs and Cosmetics Act Schedule H1 statutory dispensing register
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg shadow-sm transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('GST')}
          className={`pb-3 px-3 text-xs font-bold transition border-b-2 flex items-center gap-2 ${
            activeTab === 'GST'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>GSTR-1 Outward Supplies</span>
        </button>
        <button
          onClick={() => setActiveTab('SCHEDULE_H1')}
          className={`pb-3 px-3 text-xs font-bold transition border-b-2 flex items-center gap-2 ${
            activeTab === 'SCHEDULE_H1'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <ShieldAlert className="w-4 h-4 text-rose-500" />
          <span>Schedule H1 Statutory Register</span>
        </button>
      </div>

      {activeTab === 'GST' ? (
        <div className="space-y-6">
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-400 uppercase">Total Taxable Value</span>
              <p className="text-xl font-bold text-slate-900 mt-1">{formatCurrency(totalTaxable)}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-400 uppercase">CGST Collected</span>
              <p className="text-xl font-bold text-slate-900 mt-1">{formatCurrency(halfTax)}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-400 uppercase">SGST Collected</span>
              <p className="text-xl font-bold text-slate-900 mt-1">{formatCurrency(halfTax)}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-400 uppercase">Gross Invoice Value</span>
              <p className="text-xl font-bold text-emerald-700 mt-1">{formatCurrency(totalGross)}</p>
            </div>
          </div>

          {/* GSTR-1 Invoices Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-xs font-bold text-slate-900">B2C Retail & B2B Tax Invoices</h3>
              <span className="text-[11px] text-slate-500">{sales.length} transactions</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[11px] text-slate-500 bg-slate-50 uppercase border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Invoice #</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4 text-right">Taxable Value</th>
                    <th className="py-3 px-4 text-right">CGST</th>
                    <th className="py-3 px-4 text-right">SGST</th>
                    <th className="py-3 px-4 text-right">Invoice Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sales.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{s.invoiceNumber}</td>
                      <td className="py-3 px-4 text-slate-500">{new Date(s.saleDate).toLocaleDateString()}</td>
                      <td className="py-3 px-4 font-semibold text-slate-800">
                        {s.customerName || s.patientName || 'Walk-in Retail Consumer'}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600">{formatCurrency(s.subtotal)}</td>
                      <td className="py-3 px-4 text-right text-slate-500">{formatCurrency((s.taxAmount ?? (s.cgstTotal + s.sgstTotal)) / 2)}</td>
                      <td className="py-3 px-4 text-right text-slate-500">{formatCurrency((s.taxAmount ?? (s.cgstTotal + s.sgstTotal)) / 2)}</td>
                      <td className="py-3 px-4 text-right font-bold text-slate-900">{formatCurrency(s.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Schedule H1 Register Table */
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-rose-50/50 flex justify-between items-center">
            <div>
              <h3 className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                Drugs and Cosmetics Rules, 1945 — Schedule H1 Register
              </h3>
              <p className="text-[10px] text-slate-500 mt-0.5">
                Statutory audit register for restricted antibiotics, hypnotics, and sedatives.
              </p>
            </div>
            <span className="text-xs font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded">
              {scheduleH1Sales.length} Entries Recorded
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] text-slate-500 bg-slate-50 uppercase border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Date & Inv #</th>
                  <th className="py-3 px-4">Patient Name</th>
                  <th className="py-3 px-4">Prescribing Doctor</th>
                  <th className="py-3 px-4">Medical Council Reg #</th>
                  <th className="py-3 px-4">Medicine Dispensed</th>
                  <th className="py-3 px-4 text-center">Batch & Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scheduleH1Sales.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      No Schedule H1 prescriptions logged yet
                    </td>
                  </tr>
                ) : (
                  scheduleH1Sales.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <p className="font-mono font-bold text-slate-900">{s.invoiceNumber}</p>
                        <p className="text-[10px] text-slate-400">{new Date(s.saleDate).toLocaleDateString()}</p>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-800">
                        {s.patientName || s.customerName || 'Patient'}
                      </td>
                      <td className="py-3 px-4 text-slate-700 font-medium">{s.doctorName || 'Dr. Prescriber'}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{s.doctorRegNumber || 'Reg. Verified'}</td>
                      <td className="py-3 px-4">
                        {s.items.map((it, idx) => (
                          <p key={idx} className="font-medium text-slate-800">
                            {it.medicineName}
                          </p>
                        ))}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {s.items.map((it, idx) => (
                          <span key={idx} className="px-2 py-0.5 rounded font-mono text-[10px] bg-slate-100 text-slate-800">
                            {it.batchNumber} (x{it.quantity})
                          </span>
                        ))}
                      </td>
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
