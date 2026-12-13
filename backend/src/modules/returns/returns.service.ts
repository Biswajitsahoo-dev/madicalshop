import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateReturnDto } from './dto/return.dto';
import { ReturnType, ReturnItemCondition, LedgerEntryType } from '@prisma/client';
import Decimal from 'decimal.js';

@Injectable()
export class ReturnsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(tenantId: string, storeId: string, dto: CreateReturnDto) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Return invoice must contain at least one item');
    }

    const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    const prefix = dto.returnType === ReturnType.CUSTOMER_SALE_RETURN ? 'RET-SL' : 'RET-PR';
    const returnNumber = `${prefix}-${todayStr}-${rand}`;

    return this.prisma.$transaction(async (tx) => {
      let subtotalDec = new Decimal(0);
      let totalTaxDec = new Decimal(0);
      const returnItemsData: any[] = [];

      for (const item of dto.items) {
        const qtyDec = new Decimal(item.quantity);
        const rateDec = new Decimal(item.unitPrice);
        const lineTotalDec = qtyDec.times(rateDec);

        // Fetch medicine for tax rate
        const med = await tx.medicine.findFirst({
          where: { id: item.medicineId },
        });
        const gstRateDec = new Decimal(med?.gstRate ? med.gstRate.toString() : 12.0);
        const taxDec = lineTotalDec.times(gstRateDec.dividedBy(100));
        const itemTotalDec = lineTotalDec.plus(taxDec);

        subtotalDec = subtotalDec.plus(lineTotalDec);
        totalTaxDec = totalTaxDec.plus(taxDec);

        returnItemsData.push({
          medicineId: item.medicineId,
          batchId: item.batchId,
          saleItemId: item.saleItemId,
          quantity: item.quantity,
          unitPrice: rateDec.toFixed(2),
          taxAmount: taxDec.toFixed(2),
          totalAmount: itemTotalDec.toFixed(2),
          returnReason: item.returnReason,
          condition: item.condition || ReturnItemCondition.RESTOCKABLE,
        });

        // If Customer Sales Return and RESTOCKABLE: Increment stock back to inventory
        if (
          dto.returnType === ReturnType.CUSTOMER_SALE_RETURN &&
          item.condition === ReturnItemCondition.RESTOCKABLE
        ) {
          const inv = await tx.inventory.findFirst({
            where: { storeId, medicineId: item.medicineId, batchId: item.batchId },
          });

          if (inv) {
            await tx.inventory.update({
              where: { id: inv.id },
              data: { quantity: { increment: item.quantity } },
            });
          } else {
            await tx.inventory.create({
              data: {
                tenantId,
                storeId,
                medicineId: item.medicineId,
                batchId: item.batchId,
                quantity: item.quantity,
              },
            });
          }
        }

        // If Supplier Purchase Return: Decrement stock from inventory
        if (dto.returnType === ReturnType.SUPPLIER_PURCHASE_RETURN) {
          const inv = await tx.inventory.findFirst({
            where: { storeId, medicineId: item.medicineId, batchId: item.batchId },
          });

          if (inv && inv.quantity >= item.quantity) {
            await tx.inventory.update({
              where: { id: inv.id },
              data: { quantity: { decrement: item.quantity } },
            });
          }
        }
      }

      const totalRefundDec = subtotalDec.plus(totalTaxDec);

      // Create Return Record
      const returnRecord = await tx.return.create({
        data: {
          tenantId,
          storeId,
          returnType: dto.returnType,
          saleId: dto.saleId,
          purchaseId: dto.purchaseId,
          customerId: dto.customerId,
          supplierId: dto.supplierId,
          returnNumber,
          subtotal: subtotalDec.toFixed(2),
          taxAmount: totalTaxDec.toFixed(2),
          totalRefundAmount: totalRefundDec.toFixed(2),
          refundMethod: dto.refundMethod,
          reason: dto.reason,
          notes: dto.notes,
          items: {
            create: returnItemsData,
          },
        },
        include: {
          items: {
            include: {
              medicine: true,
              batch: true,
            },
          },
        },
      });

      // Update customer ledger if customer sale return with customerId
      if (dto.returnType === ReturnType.CUSTOMER_SALE_RETURN && dto.customerId) {
        const customer = await tx.customer.findUnique({ where: { id: dto.customerId } });
        if (customer) {
          const newBal = Decimal.max(0, new Decimal(customer.currentCreditBalance.toString()).minus(totalRefundDec));
          await tx.customer.update({
            where: { id: dto.customerId },
            data: { currentCreditBalance: newBal.toFixed(2) },
          });

          await tx.customerLedger.create({
            data: {
              tenantId,
              customerId: dto.customerId,
              storeId,
              returnId: returnRecord.id,
              entryType: LedgerEntryType.CREDIT,
              amount: totalRefundDec.toFixed(2),
              balanceAfter: newBal.toFixed(2),
              referenceNumber: returnNumber,
              description: `Sales Return Credit #${returnNumber}`,
            },
          });
        }
      }

      // Update supplier balance if supplier purchase return
      if (dto.returnType === ReturnType.SUPPLIER_PURCHASE_RETURN && dto.supplierId) {
        const supplier = await tx.supplier.findUnique({ where: { id: dto.supplierId } });
        if (supplier) {
          const newBal = Decimal.max(0, new Decimal(supplier.currentBalance.toString()).minus(totalRefundDec));
          await tx.supplier.update({
            where: { id: dto.supplierId },
            data: { currentBalance: newBal.toFixed(2) },
          });
        }
      }

      return returnRecord;
    });
  }

  async findAll(tenantId: string, storeId?: string, returnType?: ReturnType) {
    return this.prisma.return.findMany({
      where: {
        tenantId,
        ...(storeId ? { storeId } : {}),
        ...(returnType ? { returnType } : {}),
      },
      orderBy: { returnDate: 'desc' },
      include: {
        sale: { select: { id: true, invoiceNumber: true } },
        customer: { select: { id: true, name: true, phone: true } },
        supplier: { select: { id: true, name: true, phone: true } },
        items: {
          include: {
            medicine: { select: { id: true, name: true, dosageForm: true } },
            batch: { select: { id: true, batchNumber: true, expiryDate: true } },
          },
        },
      },
    });
  }

  async findOne(tenantId: string, id: string) {
    const ret = await this.prisma.return.findFirst({
      where: { id, tenantId },
      include: {
        customer: true,
        supplier: true,
        items: {
          include: {
            medicine: true,
            batch: true,
          },
        },
      },
    });

    if (!ret) throw new NotFoundException('Return record not found');
    return ret;
  }
}
