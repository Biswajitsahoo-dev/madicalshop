'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Barcode,
  Search,
  Plus,
  Trash2,
  Printer,
  CreditCard,
  Banknote,
  Smartphone,
  BookOpen,
  AlertCircle,
  CheckCircle2,
  UserCheck,
  Calendar,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/lib/utils';
import { Medicine, Batch, Customer, SaleInvoice, PaymentMethod } from '@/types';

interface CartItem {
  medicine: Medicine;
  batch: Batch;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  gstRate: number;
}

export default function POSPage() {
  const { user, store } = useAuth();

  // Search & Inputs
  const [searchTerm, setSearchTerm] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [searchResults, setSearchResults] = useState<Medicine[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Cart & Batch selection
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);
  const [availableBatches, setAvailableBatches] = useState<Batch[]>([]);
  const [batchModalOpen, setBatchModalOpen] = useState(false);

  // Customer & Prescriber Doctor
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [patientName, setPatientName] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [doctorRegNumber, setDoctorRegNumber] = useState('');

  // Payment & Billing
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [tenderedAmount, setTenderedAmount] = useState<number>(0);
  const [overallDiscount, setOverallDiscount] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedSale, setCompletedSale] = useState<SaleInvoice | null>(null);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  // Load initial customers
  useEffect(() => {
    api.getCustomers().then(setCustomers).catch(console.error);
  }, []);

  // Keyboard shortcut listener (F2: Focus Barcode)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        barcodeInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Search medicines
  useEffect(() => {
    if (!searchTerm.trim()) {
      setSearchResults([]);
      return;
    }
    const delayDebounce = setTimeout(async () => {
      setIsSearching(true);
      try {
        const all = await api.getMedicines();
        const results = all.filter((m) => m.name.toLowerCase().includes(searchTerm.toLowerCase()) || m.genericName.toLowerCase().includes(searchTerm.toLowerCase()));
        setSearchResults(results.slice(0, 8));
      } catch (err) {
        console.error(err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(delayDebounce);
  }, [searchTerm]);

  // Barcode scanner auto-enter
  const handleBarcodeLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;

    try {
      const med = await api.getMedicineByBarcode(barcodeInput.trim());
      if (med) {
        promptBatchSelection(med);
        setBarcodeInput('');
      } else {
        setErrorMsg(`No medicine registered with barcode "${barcodeInput}"`);
      }
    } catch {
      setErrorMsg(`Barcode "${barcodeInput}" not found`);
    }
  };

  const promptBatchSelection = async (med: Medicine) => {
    setErrorMsg(null);
    setSelectedMedicine(med);
    try {
      const batches = await api.getBatchesByMedicine(med.id);
      // Filter out batches with 0 quantity
      const validBatches = batches.filter((b) => b.quantity > 0);
      if (validBatches.length === 0) {
        setErrorMsg(`"${med.name}" is completely out of stock`);
        return;
      }
      setAvailableBatches(validBatches);
      setBatchModalOpen(true);
    } catch (err) {
      console.error(err);
    }
  };

  const addBatchToCart = (batch: Batch) => {
    if (!selectedMedicine) return;

    const existingIndex = cart.findIndex((item) => item.batch.id === batch.id);
    if (existingIndex > -1) {
      const updated = [...cart];
      if (updated[existingIndex].quantity < batch.quantity) {
        updated[existingIndex].quantity += 1;
        setCart(updated);
      } else {
        setErrorMsg(`Cannot add more than available stock (${batch.quantity})`);
      }
    } else {
      setCart([
        ...cart,
        {
          medicine: selectedMedicine,
          batch,
          quantity: 1,
          unitPrice: batch.sellingPrice || batch.mrp,
          discountPercent: 0,
          gstRate: selectedMedicine.gstRate || 12,
        },
      ]);
    }

    setBatchModalOpen(false);
    setSelectedMedicine(null);
    setSearchTerm('');
    setSearchResults([]);
  };

  const updateQuantity = (batchId: string, newQty: number, maxQty: number) => {
    if (newQty <= 0) {
      removeItem(batchId);
      return;
    }
    if (newQty > maxQty) {
      setErrorMsg(`Stock limit exceeded. Maximum available: ${maxQty}`);
      return;
    }
    setCart(
      cart.map((item) => (item.batch.id === batchId ? { ...item, quantity: newQty } : item)),
    );
  };

  const removeItem = (batchId: string) => {
    setCart(cart.filter((item) => item.batch.id !== batchId));
  };

  // Bill calculations
  const subtotal = cart.reduce((acc, item) => {
    const gross = item.quantity * item.unitPrice;
    const disc = gross * (item.discountPercent / 100);
    return acc + (gross - disc);
  }, 0);

  const totalTax = cart.reduce((acc, item) => {
    const gross = item.quantity * item.unitPrice;
    const disc = gross * (item.discountPercent / 100);
    const taxable = gross - disc;
    return acc + taxable * (item.gstRate / 100);
  }, 0);

  const grossTotal = subtotal + totalTax - overallDiscount;
  const grandTotal = Math.max(0, Math.round(grossTotal));

  // Sync tendered amount default
  useEffect(() => {
    if (paymentMethod !== 'CREDIT') {
      setTenderedAmount(grandTotal);
    } else {
      setTenderedAmount(0);
    }
  }, [grandTotal, paymentMethod]);

  // Complete Sale
  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setErrorMsg(null);

    // Schedule H/H1 validation
    const hasScheduleDrug = cart.some(
      (i) => i.medicine.prescriptionType === 'SCHEDULE_H' || i.medicine.prescriptionType === 'SCHEDULE_H1',
    );
    if (hasScheduleDrug && !doctorName.trim()) {
      setErrorMsg('Doctor Name is legally required for dispensing Schedule H/H1 medicines.');
      return;
    }

    if (paymentMethod === 'CREDIT' && !selectedCustomerId) {
      setErrorMsg('Please select a registered customer profile for credit billing.');
      return;
    }

    if (paymentMethod === 'CREDIT' && selectedCustomerId) {
      const cust = customers.find((c) => c.id === selectedCustomerId);
      if (cust) {
        const currentOutstanding = Number(cust.outstandingBalance ?? cust.currentCreditBalance ?? 0);
        const creditLimit = Number(cust.creditLimit ?? 0);
        if (currentOutstanding + grandTotal > creditLimit) {
          const available = Math.max(0, creditLimit - currentOutstanding);
          setErrorMsg(
            `Credit limit exceeded for ${cust.name}. Limit: ${formatCurrency(creditLimit)}, Outstanding: ${formatCurrency(currentOutstanding)}, Available: ${formatCurrency(available)}.`
          );
          return;
        }
      }
    }

    setIsSubmitting(true);
    try {
      const sale = await api.createSale({
        customerId: selectedCustomerId || undefined,
        customerName: selectedCustomerId
          ? customers.find((c) => c.id === selectedCustomerId)?.name
          : patientName || 'Walk-in Customer',
        customerPhone: selectedCustomerId
          ? customers.find((c) => c.id === selectedCustomerId)?.phone
          : '',
        patientName: patientName || undefined,
        doctorName: doctorName || undefined,
        doctorRegNumber: doctorRegNumber || undefined,
        paymentMethod,
        discountAmount: overallDiscount,
        paidAmount: tenderedAmount,
        items: cart.map((item) => ({
          medicineId: item.medicine.id,
          batchId: item.batch.id,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discountPercent: item.discountPercent,
        })) as any[],
      });

      setCompletedSale(sale);
      setInvoiceModalOpen(true);
      setCart([]);
      setDoctorName('');
      setDoctorRegNumber('');
      setPatientName('');
      setSelectedCustomerId('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Sale checkout failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-6.5rem)]">
      {/* Left Column: Barcode, Search & Active Cart */}
      <div className="flex-1 flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Search & Barcode Bar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row gap-3">
          <form onSubmit={handleBarcodeLookup} className="relative flex-1">
            <Barcode className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              ref={barcodeInputRef}
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="Scan Barcode (F2)..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
            />
          </form>

          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Brand or Generic name..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />

            {/* Dropdown search results */}
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-11 bg-white border border-slate-200 rounded-lg shadow-xl z-20 max-h-60 overflow-y-auto divide-y divide-slate-100">
                {searchResults.map((med) => (
                  <button
                    key={med.id}
                    onClick={() => promptBatchSelection(med)}
                    className="w-full p-2.5 text-left hover:bg-emerald-50 flex items-center justify-between transition"
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{med.name}</p>
                      <p className="text-[10px] text-slate-500">{med.genericName}</p>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-slate-100 text-slate-700">
                      {med.dosageForm}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="mx-4 mt-3 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button onClick={() => setErrorMsg(null)} className="text-slate-400 hover:text-slate-600">
              ×
            </button>
          </div>
        )}

        {/* Cart Line Items Table */}
        <div className="flex-1 overflow-y-auto p-4">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 text-xs">
              <Barcode className="w-12 h-12 stroke-[1.25] text-slate-300 mb-2" />
              <p className="font-semibold text-slate-500">Cart is Empty</p>
              <p>Scan a medicine barcode or use search bar above</p>
            </div>
          ) : (
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] text-slate-500 bg-slate-50 uppercase border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Item Description</th>
                  <th className="py-2.5 px-3">Batch & Exp</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3 text-right">Price</th>
                  <th className="py-2.5 px-3 text-right">GST</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 px-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cart.map((item) => (
                  <tr key={item.batch.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3">
                      <p className="font-bold text-slate-900">{item.medicine.name}</p>
                      <p className="text-[10px] text-slate-500">{item.medicine.packSize}</p>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="font-mono text-slate-700">{item.batch.batchNumber}</span>
                      <p className="text-[10px] text-slate-400 font-medium">Exp: {item.batch.expiryDate}</p>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden">
                        <button
                          onClick={() => updateQuantity(item.batch.id, item.quantity - 1, item.batch.quantity)}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                        >
                          -
                        </button>
                        <span className="px-3 py-1 font-bold text-slate-900">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.batch.id, item.quantity + 1, item.batch.quantity)}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-medium text-slate-800">
                      {formatCurrency(item.unitPrice)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-500">{item.gstRate}%</td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                      {formatCurrency(item.quantity * item.unitPrice * (1 + item.gstRate / 100))}
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <button
                        onClick={() => removeItem(item.batch.id)}
                        className="p-1 text-slate-300 hover:text-rose-600 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Right Column: Customer Details, Indian Compliance & Checkout */}
      <div className="w-full lg:w-96 flex flex-col gap-4">
        {/* Customer & Prescribing Doctor Box */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-emerald-600" /> Customer & Doctor
            </span>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Customer / Patient</label>
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className="w-full py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="">Walk-in Consumer (Retail Cash)</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone}) — Due: ₹{c.currentCreditBalance}
                </option>
              ))}
            </select>
          </div>

          {!selectedCustomerId && (
            <input
              type="text"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              placeholder="Patient Name (Optional)"
              className="w-full py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none"
            />
          )}

          {/* Schedule H/H1 Doctor Info */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Prescriber (Required for Schedule H/H1)
            </span>
            <input
              type="text"
              value={doctorName}
              onChange={(e) => setDoctorName(e.target.value)}
              placeholder="Dr. Prescribing Physician"
              className="w-full py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none"
            />
            <input
              type="text"
              value={doctorRegNumber}
              onChange={(e) => setDoctorRegNumber(e.target.value)}
              placeholder="Medical Council Reg No (e.g. KMC-12345)"
              className="w-full py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none"
            />
          </div>
        </div>

        {/* Bill Summary & Tender Box */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3 flex-1 flex flex-col justify-between">
          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-slate-500">
              <span>Items Subtotal</span>
              <span className="font-semibold text-slate-800">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Total Tax (CGST + SGST)</span>
              <span className="font-semibold text-slate-800">{formatCurrency(totalTax)}</span>
            </div>
            <div className="flex justify-between text-slate-500 items-center">
              <span>Discount (₹)</span>
              <input
                type="number"
                min="0"
                value={overallDiscount}
                onChange={(e) => setOverallDiscount(Number(e.target.value))}
                className="w-20 py-1 px-2 text-right bg-slate-50 border border-slate-200 rounded text-xs font-semibold"
              />
            </div>
            <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-extrabold text-slate-900">
              <span>Grand Total</span>
              <span className="text-emerald-700">{formatCurrency(grandTotal)}</span>
            </div>
          </div>

          {/* Payment Method Selector */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div className="grid grid-cols-4 gap-1 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setPaymentMethod('CASH')}
                className={`p-2 rounded-lg border text-center transition ${
                  paymentMethod === 'CASH'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Cash
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('UPI')}
                className={`p-2 rounded-lg border text-center transition ${
                  paymentMethod === 'UPI'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                UPI
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('CARD')}
                className={`p-2 rounded-lg border text-center transition ${
                  paymentMethod === 'CARD'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Card
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('CREDIT')}
                className={`p-2 rounded-lg border text-center transition ${
                  paymentMethod === 'CREDIT'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Credit
              </button>
            </div>

            {paymentMethod !== 'CREDIT' && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Tendered Cash (₹)</span>
                <input
                  type="number"
                  value={tenderedAmount}
                  onChange={(e) => setTenderedAmount(Number(e.target.value))}
                  className="w-28 py-1.5 px-2 text-right bg-slate-50 border border-slate-200 rounded-lg font-bold text-sm text-slate-900"
                />
              </div>
            )}

            <button
              onClick={handleCheckout}
              disabled={isSubmitting || cart.length === 0}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-sm shadow-lg shadow-emerald-600/20 transition disabled:opacity-50"
            >
              {isSubmitting ? 'Processing Bill...' : `Complete Sale (${formatCurrency(grandTotal)})`}
            </button>
          </div>
        </div>
      </div>

      {/* FEFO Batch Selection Modal */}
      {batchModalOpen && selectedMedicine && (
        <div className="fixed inset-0 !mt-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Select Batch (FEFO Sorted)</h3>
                <p className="text-xs text-slate-500">{selectedMedicine.name}</p>
              </div>
              <button
                onClick={() => setBatchModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ×
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {availableBatches.map((b) => (
                <div
                  key={b.id}
                  onClick={() => addBatchToCart(b)}
                  className="p-3 rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50 cursor-pointer flex items-center justify-between transition"
                >
                  <div>
                    <span className="font-mono font-bold text-xs text-slate-900">{b.batchNumber}</span>
                    <p className="text-[10px] text-slate-500">Exp: {b.expiryDate}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-xs text-slate-900">{formatCurrency(b.sellingPrice || b.mrp)}</span>
                    <p className="text-[10px] font-semibold text-emerald-600">{b.quantity} packs available</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Thermal Invoice Printable Preview Modal */}
      {invoiceModalOpen && completedSale && (
        <div className="fixed inset-0 !mt-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-sm font-bold flex items-center gap-1.5 text-emerald-700">
                <CheckCircle2 className="w-5 h-5" /> Sale Completed
              </span>
              <button
                onClick={() => setInvoiceModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            {/* Thermal Print Receipt Template */}
            <div id="thermal-receipt" className="p-4 bg-slate-50 border border-dashed border-slate-300 rounded font-mono text-xs space-y-3">
              <div className="text-center">
                <h4 className="font-bold text-sm uppercase">{store?.name || 'MediCare Pharmacy'}</h4>
                <p className="text-[10px] text-slate-500">{store?.address}</p>
                <p className="text-[10px]">GSTIN: {store?.gstin} | DL: {store?.dlNumber}</p>
                <p className="text-[10px] text-slate-500">Invoice: {completedSale.invoiceNumber}</p>
                <p className="text-[10px] text-slate-500">Date: {new Date(completedSale.saleDate).toLocaleString()}</p>
              </div>

              <div className="border-t border-b border-slate-200 py-2 space-y-1">
                {completedSale.items.map((item, i) => (
                  <div key={i} className="flex justify-between text-[11px]">
                    <span>
                      {item.medicineName} x {item.quantity}
                    </span>
                    <span>{formatCurrency(item.totalAmount)}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-right text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>{formatCurrency(completedSale.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST:</span>
                  <span>{formatCurrency(completedSale.taxAmount ?? (completedSale.cgstTotal + completedSale.sgstTotal))}</span>
                </div>
                <div className="flex justify-between font-bold text-xs pt-1 border-t border-slate-200">
                  <span>Grand Total:</span>
                  <span>{formatCurrency(completedSale.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>Paid ({completedSale.paymentMethod}):</span>
                  <span>{formatCurrency(completedSale.paidAmount ?? completedSale.amountPaid)}</span>
                </div>
              </div>

              {completedSale.doctorName && (
                <div className="text-[10px] pt-2 border-t border-slate-200 text-slate-600">
                  <p>Prescribed by: {completedSale.doctorName}</p>
                  <p>Reg No: {completedSale.doctorRegNumber}</p>
                </div>
              )}

              <p className="text-center text-[10px] text-slate-400 pt-2 border-t border-slate-200">
                Get Well Soon! Thank you for your visit.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <Printer className="w-4 h-4" /> Print Thermal Receipt
              </button>
              <button
                onClick={() => setInvoiceModalOpen(false)}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs transition"
              >
                New Transaction
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
