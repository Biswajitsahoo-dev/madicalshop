// src/lib/utils.ts

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Indian Rupee currency formatter
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(amount);
}

// Format number in Indian numbering system (e.g., 1,25,000)
export function formatIndianNumber(num: number): string {
  return new Intl.NumberFormat('en-IN').format(num);
}

// Format date to DD/MM/YYYY (Indian standard)
export function formatDate(dateString?: string | Date): string {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '-';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

// Format date with time
export function formatDateTime(dateString?: string | Date): string {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

// Calculate days remaining until expiry
export function getDaysToExpiry(expiryDate: string): number {
  const expiry = new Date(expiryDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  expiry.setHours(0, 0, 0, 0);
  const diffTime = expiry.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// Expiry status helper
export function getExpiryStatus(expiryDate: string): {
  status: 'EXPIRED' | 'NEAR_EXPIRY' | 'GOOD';
  label: string;
  badgeClass: string;
} {
  const days = getDaysToExpiry(expiryDate);
  if (days < 0) {
    return {
      status: 'EXPIRED',
      label: `Expired (${Math.abs(days)}d ago)`,
      badgeClass: 'bg-red-100 text-red-700 border-red-200',
    };
  }
  if (days <= 90) {
    return {
      status: 'NEAR_EXPIRY',
      label: `Expires in ${days}d`,
      badgeClass: 'bg-amber-100 text-amber-700 border-amber-200',
    };
  }
  return {
    status: 'GOOD',
    label: `${days}d left`,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
}

// Calculate GST breakdown (Price Inclusive of GST)
export function calculateGstInclusive(totalPrice: number, gstRate: number) {
  const taxable = totalPrice / (1 + gstRate / 100);
  const gstAmount = totalPrice - taxable;
  const cgst = gstAmount / 2;
  const sgst = gstAmount / 2;
  return {
    taxable: Number(taxable.toFixed(2)),
    gstAmount: Number(gstAmount.toFixed(2)),
    cgst: Number(cgst.toFixed(2)),
    sgst: Number(sgst.toFixed(2)),
  };
}

// Calculate GST breakdown (Price Exclusive of GST)
export function calculateGstExclusive(taxableAmount: number, gstRate: number) {
  const gstAmount = (taxableAmount * gstRate) / 100;
  const cgst = gstAmount / 2;
  const sgst = gstAmount / 2;
  const total = taxableAmount + gstAmount;
  return {
    taxable: Number(taxableAmount.toFixed(2)),
    gstAmount: Number(gstAmount.toFixed(2)),
    cgst: Number(cgst.toFixed(2)),
    sgst: Number(sgst.toFixed(2)),
    total: Number(total.toFixed(2)),
  };
}

// Simple deterministic Code 128 barcode pattern generator (produces SVG paths)
export function generateBarcodeSvg(code: string, height = 50, barWidth = 2): string {
  // Simple interleaved/code 128 pseudo-pattern for realistic visual rendering
  let hash = 0;
  for (let i = 0; i < code.length; i++) {
    hash = (hash << 5) - hash + code.charCodeAt(i);
    hash |= 0;
  }
  
  const pattern: number[] = [1, 0, 1, 1, 0]; // Start quiet guard
  for (let i = 0; i < code.length; i++) {
    const charCode = code.charCodeAt(i);
    const bits = (charCode * 7 + (i % 3) * 11) % 64;
    for (let b = 5; b >= 0; b--) {
      pattern.push((bits >> b) & 1);
    }
    pattern.push(0); // separator
  }
  pattern.push(1, 1, 0, 1, 0, 1); // Stop guard

  let x = 10;
  const rects: string[] = [];
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] === 1) {
      rects.push(`<rect x="${x}" y="0" width="${barWidth}" height="${height}" fill="#111827" />`);
    }
    x += barWidth;
  }
  const totalWidth = x + 10;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${height + 20}" width="100%" height="100%">
    ${rects.join('')}
    <text x="${totalWidth / 2}" y="${height + 15}" font-family="monospace" font-size="12" text-anchor="middle" fill="#374151">${code}</text>
  </svg>`;
}
