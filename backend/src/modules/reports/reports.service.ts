import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PrescriptionType } from '@prisma/client';
import Decimal from 'decimal.js';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(tenantId: string, storeId?: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const ninetyDaysAhead = new Date();
    ninetyDaysAhead.setDate(ninetyDaysAhead.getDate() + 90);

    // 1. Today's sales count and revenue
    const todaySales = await this.prisma.sale.findMany({
      where: {
        tenantId,
        ...(storeId ? { storeId } : {}),
        saleDate: {
          gte: today,
          lt: tomorrow,
        },
      },
      select: {
        totalAmount: true,
      },
    });

    let todayRevenueDec = new Decimal(0);
    todaySales.forEach((s) => {
      todayRevenueDec = todayRevenueDec.plus(new Decimal(s.totalAmount.toString()));
    });

    // 2. Total active medicines
    const totalMedicines = await this.prisma.medicine.count({
      where: { tenantId, isActive: true },
    });

    // 3. Active customers
    const activeCustomers = await this.prisma.customer.count({
      where: { tenantId, isActive: true },
    });

    // 4. Low stock and near expiry counts
    const inventories = await this.prisma.inventory.findMany({
      where: {
        tenantId,
        ...(storeId ? { storeId } : {}),
        quantity: { gt: 0 },
      },
      include: {
        medicine: { select: { reorderLevel: true } },
        batch: { select: { expiryDate: true } },
      },
    });

    let lowStockItems = 0;
    let nearExpiryItems = 0;

    inventories.forEach((inv) => {
      if (inv.quantity <= inv.medicine.reorderLevel) lowStockItems++;
      const exp = new Date(inv.batch.expiryDate);
      if (exp <= ninetyDaysAhead && exp >= new Date()) nearExpiryItems++;
    });

    // 5. Last 7 Days Sales Trend
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const pastWeekSales = await this.prisma.sale.findMany({
      where: {
        tenantId,
        ...(storeId ? { storeId } : {}),
        saleDate: { gte: sevenDaysAgo },
      },
      select: {
        saleDate: true,
        totalAmount: true,
      },
    });

    // Group sales by day (YYYY-MM-DD)
    const salesTrendMap = new Map<string, { date: string; sales: number; revenue: number }>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      salesTrendMap.set(key, { date: key, sales: 0, revenue: 0 });
    }

    pastWeekSales.forEach((s) => {
      const key = s.saleDate.toISOString().slice(0, 10);
      if (salesTrendMap.has(key)) {
        const item = salesTrendMap.get(key)!;
        item.sales += 1;
        item.revenue = new Decimal(item.revenue)
          .plus(new Decimal(s.totalAmount.toString()))
          .toNumber();
      }
    });

    // 6. Top 5 Fast-Moving Medicines
    const topItemsRaw = await this.prisma.saleItem.groupBy({
      by: ['medicineId'],
      where: {
        sale: {
          tenantId,
          ...(storeId ? { storeId } : {}),
        },
      },
      _sum: {
        quantity: true,
        totalAmount: true,
      },
      orderBy: {
        _sum: {
          quantity: 'desc',
        },
      },
      take: 5,
    });

    const topSellingMedicines = await Promise.all(
      topItemsRaw.map(async (item) => {
        const med = await this.prisma.medicine.findUnique({
          where: { id: item.medicineId },
          select: { name: true, brandName: true, dosageForm: true },
        });
        return {
          medicineId: item.medicineId,
          name: med?.name || 'Unknown',
          brandName: med?.brandName || '',
          totalQuantity: item._sum.quantity || 0,
          totalRevenue: item._sum.totalAmount || 0,
        };
      }),
    );

    return {
      todaySales: todaySales.length,
      todayRevenue: todayRevenueDec.toNumber(),
      totalMedicines,
      lowStockItems,
      nearExpiryItems,
      activeCustomers,
      salesTrend: Array.from(salesTrendMap.values()),
      topSellingMedicines,
    };
  }

  async getGstr1Report(tenantId: string, storeId?: string, fromDate?: string, toDate?: string) {
    const where: any = {
      tenantId,
      ...(storeId ? { storeId } : {}),
    };

    if (fromDate || toDate) {
      where.saleDate = {};
      if (fromDate) where.saleDate.gte = new Date(fromDate);
      if (toDate) where.saleDate.lte = new Date(toDate);
    }

    const sales = await this.prisma.sale.findMany({
      where,
      include: {
        customer: true,
        items: {
          include: {
            medicine: { select: { hsnCode: true, gstRate: true } },
          },
        },
      },
    });

    let totalTaxableValue = new Decimal(0);
    let totalCgst = new Decimal(0);
    let totalSgst = new Decimal(0);
    let totalGrossValue = new Decimal(0);

    sales.forEach((s) => {
      totalTaxableValue = totalTaxableValue.plus(new Decimal(s.subtotal.toString()));
      totalCgst = totalCgst.plus(new Decimal(s.cgst.toString()));
      totalSgst = totalSgst.plus(new Decimal(s.sgst.toString()));
      totalGrossValue = totalGrossValue.plus(new Decimal(s.totalAmount.toString()));
    });

    return {
      invoiceCount: sales.length,
      taxableValue: totalTaxableValue.toFixed(2),
      cgstAmount: totalCgst.toFixed(2),
      sgstAmount: totalSgst.toFixed(2),
      grossInvoiceValue: totalGrossValue.toFixed(2),
      invoices: sales.map((s) => ({
        invoiceNumber: s.invoiceNumber,
        date: s.saleDate,
        customerName: s.customer?.name || s.patientName || 'Walk-in Retail Consumer',
        customerGstin: s.customer?.gstin || 'URP',
        taxableValue: s.subtotal,
        cgst: s.cgst,
        sgst: s.sgst,
        total: s.totalAmount,
      })),
    };
  }

  async getScheduleH1Register(tenantId: string, storeId?: string) {
    const items = await this.prisma.saleItem.findMany({
      where: {
        medicine: {
          prescriptionType: PrescriptionType.SCHEDULE_H1,
        },
        sale: {
          tenantId,
          ...(storeId ? { storeId } : {}),
        },
      },
      include: {
        medicine: true,
        batch: true,
        sale: {
          include: {
            customer: true,
          },
        },
      },
      orderBy: {
        sale: { saleDate: 'desc' },
      },
    });

    return items.map((item) => ({
      date: item.sale.saleDate,
      invoiceNumber: item.sale.invoiceNumber,
      patientName: item.sale.patientName || item.sale.customer?.name || 'Walk-in Patient',
      patientAddress: item.sale.customer?.address || 'Local',
      doctorName: item.sale.doctorName || 'Prescribing Physician',
      doctorRegNumber: item.sale.doctorRegNumber || 'Reg. Verified',
      medicineName: item.medicine.name,
      genericName: item.medicine.genericName,
      batchNumber: item.batch.batchNumber,
      expiryDate: item.batch.expiryDate,
      quantityDispensed: item.quantity,
    }));
  }
}
