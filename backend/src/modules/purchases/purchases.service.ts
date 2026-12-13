import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePurchaseDto } from './dto/purchase.dto';
import { PaymentStatus, BatchStatus } from '@prisma/client';
import Decimal from 'decimal.js';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class PurchasesService {
  private readonly logger = new Logger(PurchasesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(tenantId: string, storeId: string, dto: CreatePurchaseDto) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Purchase invoice must contain at least one item');
    }

    let supplierId = dto.supplierId?.trim() || '';
    if (supplierId) {
      const supplier = await this.prisma.supplier.findFirst({
        where: { id: supplierId, tenantId },
      });
      if (!supplier) throw new NotFoundException('Supplier not found');
    } else {
      const manualName = dto.supplierName?.trim() || 'Direct / Manual Purchase';
      let manualSupplier = await this.prisma.supplier.findFirst({
        where: { tenantId, name: manualName },
      });
      if (!manualSupplier) {
        manualSupplier = await this.prisma.supplier.create({
          data: {
            tenantId,
            name: manualName,
            phone: '0000000000',
          },
        });
      }
      supplierId = manualSupplier.id;
    }

    const invoiceNumber =
      dto.invoiceNumber?.trim() || `MAN-${Date.now().toString().slice(-6)}`;

    const existingInvoice = await this.prisma.purchase.findFirst({
      where: { storeId, supplierId, invoiceNumber },
    });
    if (existingInvoice) {
      throw new ConflictException(
        `Invoice #${invoiceNumber} from this supplier already entered for this branch`,
      );
    }

    // Line items calculation using Decimal precision
    let subtotalDec = new Decimal(0);
    let totalTaxDec = new Decimal(0);

    const calculatedItems = dto.items.map((item) => {
      const qtyDec = new Decimal(item.quantity);
      const rateDec = new Decimal(item.purchasePrice);
      const grossDec = qtyDec.times(rateDec);

      const discPercent = new Decimal(item.discountPercent || 0);
      const discountDec = grossDec.times(discPercent.dividedBy(100));
      const taxableDec = grossDec.minus(discountDec);

      const gstRateDec = new Decimal(item.gstRate);
      const taxDec = taxableDec.times(gstRateDec.dividedBy(100));
      const itemTotalDec = taxableDec.plus(taxDec);

      subtotalDec = subtotalDec.plus(taxableDec);
      totalTaxDec = totalTaxDec.plus(taxDec);

      return {
        ...item,
        taxableAmount: taxableDec.toNumber(),
        taxAmount: taxDec.toNumber(),
        totalAmount: itemTotalDec.toNumber(),
      };
    });

    const billDiscountDec = new Decimal(dto.discountAmount || 0);
    const totalAmountDec = subtotalDec.plus(totalTaxDec).minus(billDiscountDec);
    const paidAmountDec = new Decimal(dto.paidAmount || 0);
    const balanceAmountDec = Decimal.max(0, totalAmountDec.minus(paidAmountDec));

    let paymentStatus: PaymentStatus = PaymentStatus.UNPAID;
    if (balanceAmountDec.isZero()) {
      paymentStatus = PaymentStatus.PAID;
    } else if (paidAmountDec.greaterThan(0)) {
      paymentStatus = PaymentStatus.PARTIAL;
    }

    // Split tax into CGST and SGST (half and half for intra-state)
    const halfTaxDec = totalTaxDec.dividedBy(2);

    // Execute atomic transaction
    const purchase = await this.prisma.$transaction(async (tx) => {
      // 1. Create Purchase Record
      const purchase = await tx.purchase.create({
        data: {
          tenantId,
          storeId,
          supplierId,
          invoiceNumber,
          invoiceDate: new Date(dto.invoiceDate),
          subtotal: subtotalDec.toFixed(2),
          cgst: halfTaxDec.toFixed(2),
          sgst: halfTaxDec.toFixed(2),
          igst: '0.00',
          taxAmount: totalTaxDec.toFixed(2),
          discountAmount: billDiscountDec.toFixed(2),
          totalAmount: totalAmountDec.toFixed(2),
          paidAmount: paidAmountDec.toFixed(2),
          balanceAmount: balanceAmountDec.toFixed(2),
          paymentStatus,
          paymentMethod: dto.paymentMethod,
          notes: dto.notes,
        },
      });

      // 2. Process Line Items & Update Inventory Stock
      for (const item of calculatedItems) {
        // Upsert or create MedicineBatch
        let batch = await tx.medicineBatch.findFirst({
          where: {
            storeId,
            medicineId: item.medicineId,
            batchNumber: item.batchNumber,
          },
        });

        const sellingPrice = item.sellingPrice || item.mrp;

        if (!batch) {
          batch = await tx.medicineBatch.create({
            data: {
              tenantId,
              storeId,
              medicineId: item.medicineId,
              supplierId,
              batchNumber: item.batchNumber,
              manufacturingDate: item.manufacturingDate ? new Date(item.manufacturingDate) : null,
              expiryDate: new Date(item.expiryDate),
              purchasePrice: item.purchasePrice,
              mrp: item.mrp,
              sellingPrice,
              gstRate: item.gstRate,
              status: BatchStatus.NORMAL,
            },
          });
        }

        // Create Purchase Item
        await tx.purchaseItem.create({
          data: {
            purchaseId: purchase.id,
            medicineId: item.medicineId,
            batchId: batch.id,
            batchNumber: item.batchNumber,
            expiryDate: new Date(item.expiryDate),
            manufacturingDate: item.manufacturingDate ? new Date(item.manufacturingDate) : null,
            quantity: item.quantity,
            freeQuantity: item.freeQuantity || 0,
            purchasePrice: item.purchasePrice,
            mrp: item.mrp,
            discountPercent: item.discountPercent || 0,
            gstRate: item.gstRate,
            taxAmount: item.taxAmount,
            totalAmount: item.totalAmount,
          },
        });

        // Total received units = purchased + free
        const totalUnitsReceived = item.quantity + (item.freeQuantity || 0);

        // Update or insert Inventory record
        const existingInventory = await tx.inventory.findFirst({
          where: {
            storeId,
            medicineId: item.medicineId,
            batchId: batch.id,
          },
        });

        if (existingInventory) {
          await tx.inventory.update({
            where: { id: existingInventory.id },
            data: {
              quantity: { increment: totalUnitsReceived },
            },
          });
        } else {
          await tx.inventory.create({
            data: {
              tenantId,
              storeId,
              medicineId: item.medicineId,
              batchId: batch.id,
              quantity: totalUnitsReceived,
            },
          });
        }
      }

      // 3. Update Supplier Outstanding Balance
      if (balanceAmountDec.greaterThan(0)) {
        await tx.supplier.update({
          where: { id: dto.supplierId },
          data: {
            currentBalance: {
              increment: balanceAmountDec.toFixed(2),
            },
          },
        });
      }

      return purchase;
    });

    void this.notificationsService.scanStoreInventoryAlerts(tenantId, storeId).catch((error: any) => {
      this.logger.error('Failed to refresh inventory alerts after purchase.', error?.stack);
    });

    return purchase;
  }

  async findAll(tenantId: string, storeId?: string) {
    return this.prisma.purchase.findMany({
      where: {
        tenantId,
        ...(storeId ? { storeId } : {}),
      },
      orderBy: { invoiceDate: 'desc' },
      include: {
        supplier: {
          select: { id: true, name: true, phone: true, gstin: true },
        },
        items: {
          include: {
            medicine: {
              select: { id: true, name: true, dosageForm: true, packSize: true },
            },
          },
        },
      },
    });
  }

  async findOne(tenantId: string, id: string) {
    const purchase = await this.prisma.purchase.findFirst({
      where: { id, tenantId },
      include: {
        supplier: true,
        items: {
          include: {
            medicine: true,
            batch: true,
          },
        },
      },
    });

    if (!purchase) throw new NotFoundException('Purchase invoice not found');
    return purchase;
  }
}
