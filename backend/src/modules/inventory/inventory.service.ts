import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { StockAdjustmentDto, StockTransferDto } from './dto/inventory.dto';
import { StockTransferStatus, BatchStatus } from '@prisma/client';
import Decimal from 'decimal.js';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async getInventory(tenantId: string, storeId?: string, search?: string) {
    const where: any = {
      tenantId,
      ...(storeId ? { storeId } : {}),
    };

    if (search) {
      where.medicine = {
        OR: [
          { name: { contains: search } },
          { genericName: { contains: search } },
          { barcode: { contains: search } },
        ],
      };
    }

    const items = await this.prisma.inventory.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        medicine: {
          select: {
            id: true,
            name: true,
            genericName: true,
            brandName: true,
            dosageForm: true,
            strength: true,
            packSize: true,
            barcode: true,
            hsnCode: true,
            reorderLevel: true,
            rackLocation: true,
          },
        },
        batch: {
          select: {
            id: true,
            batchNumber: true,
            expiryDate: true,
            purchasePrice: true,
            mrp: true,
            sellingPrice: true,
            status: true,
          },
        },
      },
    });

    return items;
  }

  async getInventorySummary(tenantId: string, storeId?: string) {
    const inventories = await this.prisma.inventory.findMany({
      where: {
        tenantId,
        ...(storeId ? { storeId } : {}),
      },
      include: {
        batch: true,
        medicine: true,
      },
    });

    let totalValuationCost = new Decimal(0);
    let totalValuationMrp = new Decimal(0);
    let totalItems = 0;
    let lowStockCount = 0;
    let expiredCount = 0;
    let nearExpiryCount = 0;

    const now = new Date();
    const ninetyDaysAhead = new Date();
    ninetyDaysAhead.setDate(ninetyDaysAhead.getDate() + 90);

    for (const inv of inventories) {
      const qty = new Decimal(inv.quantity);
      totalItems += inv.quantity;

      const pPrice = new Decimal(inv.batch.purchasePrice.toString());
      const mrp = new Decimal(inv.batch.mrp.toString());

      totalValuationCost = totalValuationCost.plus(qty.times(pPrice));
      totalValuationMrp = totalValuationMrp.plus(qty.times(mrp));

      if (inv.quantity <= inv.medicine.reorderLevel) {
        lowStockCount++;
      }

      const expiry = new Date(inv.batch.expiryDate);
      if (expiry <= now) {
        expiredCount++;
      } else if (expiry <= ninetyDaysAhead) {
        nearExpiryCount++;
      }
    }

    return {
      totalBatches: inventories.length,
      totalUnits: totalItems,
      valuationPurchaseCost: totalValuationCost.toFixed(2),
      valuationMrpValue: totalValuationMrp.toFixed(2),
      lowStockCount,
      nearExpiryCount,
      expiredCount,
    };
  }

  async getNearExpiry(tenantId: string, storeId?: string, days: number = 90) {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + days);

    return this.prisma.inventory.findMany({
      where: {
        tenantId,
        ...(storeId ? { storeId } : {}),
        quantity: { gt: 0 },
        batch: {
          expiryDate: {
            gte: new Date(),
            lte: targetDate,
          },
        },
      },
      include: {
        medicine: true,
        batch: true,
      },
      orderBy: {
        batch: {
          expiryDate: 'asc',
        },
      },
    });
  }

  async getExpired(tenantId: string, storeId?: string) {
    return this.prisma.inventory.findMany({
      where: {
        tenantId,
        ...(storeId ? { storeId } : {}),
        quantity: { gt: 0 },
        batch: {
          expiryDate: {
            lte: new Date(),
          },
        },
      },
      include: {
        medicine: true,
        batch: true,
      },
      orderBy: {
        batch: {
          expiryDate: 'asc',
        },
      },
    });
  }

  async adjustStock(tenantId: string, storeId: string, userId: string, dto: StockAdjustmentDto) {
    const inventory = await this.prisma.inventory.findFirst({
      where: {
        storeId,
        medicineId: dto.medicineId,
        batchId: dto.batchId,
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory record for this medicine and batch not found');
    }

    const previousQuantity = inventory.quantity;
    const newQuantity = previousQuantity + dto.quantityAdjusted;

    if (newQuantity < 0) {
      throw new BadRequestException('Stock adjustment cannot result in negative inventory quantity');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      // 1. Update inventory
      const updatedInv = await tx.inventory.update({
        where: { id: inventory.id },
        data: { quantity: newQuantity },
      });

      // 2. Record stock adjustment audit
      const adjustment = await tx.stockAdjustment.create({
        data: {
          tenantId,
          storeId,
          medicineId: dto.medicineId,
          batchId: dto.batchId,
          userId,
          adjustmentType: dto.adjustmentType,
          quantityAdjusted: dto.quantityAdjusted,
          previousQuantity,
          newQuantity,
          reason: dto.reason,
          referenceNote: dto.referenceNote,
        },
      });

      return { inventory: updatedInv, adjustment };
    });

    void this.notificationsService.scanStoreInventoryAlerts(tenantId, storeId).catch((error: any) => {
      this.logger.error('Failed to create inventory alerts after stock adjustment.', error?.stack);
    });
    return result;
  }

  async transferStock(tenantId: string, fromStoreId: string, dto: StockTransferDto) {
    if (fromStoreId === dto.toStoreId) {
      throw new BadRequestException('Source and destination stores cannot be the same');
    }

    const sourceInv = await this.prisma.inventory.findFirst({
      where: {
        storeId: fromStoreId,
        medicineId: dto.medicineId,
        batchId: dto.batchId,
      },
      include: { batch: true },
    });

    if (!sourceInv || sourceInv.quantity < dto.quantity) {
      throw new BadRequestException('Insufficient stock available for transfer');
    }

    const transfer = await this.prisma.$transaction(async (tx) => {
      // Deduct from source
      await tx.inventory.update({
        where: { id: sourceInv.id },
        data: { quantity: { decrement: dto.quantity } },
      });

      // Find or create batch in destination store
      let destBatch = await tx.medicineBatch.findFirst({
        where: {
          storeId: dto.toStoreId,
          medicineId: dto.medicineId,
          batchNumber: sourceInv.batch.batchNumber,
        },
      });

      if (!destBatch) {
        destBatch = await tx.medicineBatch.create({
          data: {
            tenantId,
            storeId: dto.toStoreId,
            medicineId: dto.medicineId,
            supplierId: sourceInv.batch.supplierId,
            batchNumber: sourceInv.batch.batchNumber,
            manufacturingDate: sourceInv.batch.manufacturingDate,
            expiryDate: sourceInv.batch.expiryDate,
            purchasePrice: sourceInv.batch.purchasePrice,
            mrp: sourceInv.batch.mrp,
            sellingPrice: sourceInv.batch.sellingPrice,
            gstRate: sourceInv.batch.gstRate,
            status: BatchStatus.NORMAL,
          },
        });
      }

      // Add to destination inventory
      const destInv = await tx.inventory.findFirst({
        where: {
          storeId: dto.toStoreId,
          medicineId: dto.medicineId,
          batchId: destBatch.id,
        },
      });

      if (destInv) {
        await tx.inventory.update({
          where: { id: destInv.id },
          data: { quantity: { increment: dto.quantity } },
        });
      } else {
        await tx.inventory.create({
          data: {
            tenantId,
            storeId: dto.toStoreId,
            medicineId: dto.medicineId,
            batchId: destBatch.id,
            quantity: dto.quantity,
          },
        });
      }

      // Log transfer record
      const transfer = await tx.stockTransfer.create({
        data: {
          tenantId,
          fromStoreId,
          toStoreId: dto.toStoreId,
          medicineId: dto.medicineId,
          batchId: sourceInv.batchId,
          quantity: dto.quantity,
          status: StockTransferStatus.RECEIVED,
          notes: dto.notes,
        },
      });

      return transfer;
    });

    void this.notificationsService.scanStoreInventoryAlerts(tenantId, fromStoreId).catch((error: any) => {
      this.logger.error('Failed to create inventory alerts for source store after transfer.', error?.stack);
    });
    void this.notificationsService.scanStoreInventoryAlerts(tenantId, dto.toStoreId).catch((error: any) => {
      this.logger.error('Failed to create inventory alerts for destination store after transfer.', error?.stack);
    });
    return transfer;
  }
}
