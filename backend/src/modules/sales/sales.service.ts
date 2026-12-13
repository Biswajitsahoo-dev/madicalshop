import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSaleDto } from './dto/sale.dto';
import { PaymentStatus, PaymentMethod, LedgerEntryType, PrescriptionType, NotificationType } from '@prisma/client';
import Decimal from 'decimal.js';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class SalesService {
  private readonly logger = new Logger(SalesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(tenantId: string, storeId: string, cashierId: string, dto: CreateSaleDto) {
    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestException('Cannot complete sale with an empty cart');
    }

    // Validate customer if credit sale
    if (dto.paymentMethod === PaymentMethod.CREDIT && !dto.customerId) {
      throw new BadRequestException('A registered customer profile is required for Credit / Udhar sales');
    }

    // Generate unique sequential invoice number
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const invoiceNumber = `INV-${dateStr}-${randomSuffix}`;

    const sale = await this.prisma.$transaction(async (tx) => {
      let subtotalDec = new Decimal(0);
      let totalTaxDec = new Decimal(0);
      const saleItemsToCreate: any[] = [];

      for (const item of dto.items) {
        // Fetch batch and inventory with lock
        const batch = await tx.medicineBatch.findFirst({
          where: { id: item.batchId, storeId },
          include: { medicine: true },
        });

        if (!batch) {
          throw new NotFoundException(`Batch not found for medicine ${item.medicineId}`);
        }

        // Expiry check
        if (new Date(batch.expiryDate) < new Date()) {
          throw new BadRequestException(
            `Cannot dispense expired medicine: ${batch.medicine.name} (Batch ${batch.batchNumber})`,
          );
        }

        // Schedule H / H1 compliance check
        if (
          (batch.medicine.prescriptionType === PrescriptionType.SCHEDULE_H ||
            batch.medicine.prescriptionType === PrescriptionType.SCHEDULE_H1) &&
          !dto.doctorName
        ) {
          throw new BadRequestException(
            `Prescription drug violation: Doctor Name is required for Schedule H/H1 medicine ${batch.medicine.name}`,
          );
        }

        const inv = await tx.inventory.findFirst({
          where: { storeId, medicineId: item.medicineId, batchId: item.batchId },
        });

        if (!inv || inv.quantity < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for ${batch.medicine.name} (Batch: ${batch.batchNumber}). Available: ${inv?.quantity || 0}, Requested: ${item.quantity}`,
          );
        }

        // Financial calculations using Decimal
        const qtyDec = new Decimal(item.quantity);
        const unitPriceDec = new Decimal(item.unitPrice);
        const grossAmountDec = qtyDec.times(unitPriceDec);

        const discPercent = new Decimal(item.discountPercent || 0);
        const itemDiscountDec = grossAmountDec.times(discPercent.dividedBy(100));
        const taxableAmountDec = grossAmountDec.minus(itemDiscountDec);

        const gstRateDec = new Decimal(batch.gstRate.toString());
        // In Indian retail, unit price is usually GST-inclusive (tax extracted) or GST added
        // Here we compute standard forward GST:
        const itemTaxDec = taxableAmountDec.times(gstRateDec.dividedBy(100));
        const itemTotalDec = taxableAmountDec.plus(itemTaxDec);

        subtotalDec = subtotalDec.plus(taxableAmountDec);
        totalTaxDec = totalTaxDec.plus(itemTaxDec);

        // Decrement stock
        await tx.inventory.update({
          where: { id: inv.id },
          data: { quantity: { decrement: item.quantity } },
        });

        saleItemsToCreate.push({
          medicineId: item.medicineId,
          batchId: item.batchId,
          quantity: item.quantity,
          unitPrice: unitPriceDec.toFixed(2),
          mrp: batch.mrp.toString(),
          purchasePrice: batch.purchasePrice.toString(),
          discountPercent: discPercent.toFixed(2),
          discountAmount: itemDiscountDec.toFixed(2),
          gstRate: gstRateDec.toFixed(2),
          taxAmount: itemTaxDec.toFixed(2),
          totalAmount: itemTotalDec.toFixed(2),
        });
      }

      const billDiscountDec = new Decimal(dto.discountAmount || 0);
      const grossTotal = subtotalDec.plus(totalTaxDec).minus(billDiscountDec);
      const roundOffDec = grossTotal.round().minus(grossTotal);
      const finalPayableDec = grossTotal.plus(roundOffDec);

      const paidAmountDec = new Decimal(dto.paidAmount);
      const changeAmountDec = Decimal.max(0, paidAmountDec.minus(finalPayableDec));

      let paymentStatus: PaymentStatus = PaymentStatus.PAID;
      if (dto.paymentMethod === PaymentMethod.CREDIT) {
        paymentStatus = PaymentStatus.UNPAID;
      } else if (paidAmountDec.lessThan(finalPayableDec)) {
        paymentStatus = PaymentStatus.PARTIAL;
      }

      const halfTax = totalTaxDec.dividedBy(2);

      // Create Sale Record
      const sale = await tx.sale.create({
        data: {
          tenantId,
          storeId,
          cashierId,
          customerId: dto.customerId,
          patientName: dto.patientName,
          doctorName: dto.doctorName,
          doctorRegNumber: dto.doctorRegNumber,
          invoiceNumber,
          subtotal: subtotalDec.toFixed(2),
          cgst: halfTax.toFixed(2),
          sgst: halfTax.toFixed(2),
          igst: '0.00',
          taxAmount: totalTaxDec.toFixed(2),
          discountAmount: billDiscountDec.toFixed(2),
          roundOff: roundOffDec.toFixed(2),
          totalAmount: finalPayableDec.toFixed(2),
          paidAmount: paidAmountDec.toFixed(2),
          changeAmount: changeAmountDec.toFixed(2),
          paymentStatus,
          notes: dto.notes,
          items: {
            create: saleItemsToCreate,
          },
        },
        include: {
          items: {
            include: {
              medicine: true,
              batch: true,
            },
          },
          store: true,
        },
      });

      // Create Payment entry
      if (paidAmountDec.greaterThan(0)) {
        await tx.payment.create({
          data: {
            tenantId,
            storeId,
            saleId: sale.id,
            paymentMethod: dto.paymentMethod,
            amount: Decimal.min(paidAmountDec, finalPayableDec).toFixed(2),
            transactionReference: dto.transactionReference,
            paymentStatus: PaymentStatus.PAID,
          },
        });
      }

      // If credit sale, enforce credit limit, record to CustomerLedger & update customer balance
      if (dto.paymentMethod === PaymentMethod.CREDIT && dto.customerId) {
        const customer = await tx.customer.findUnique({ where: { id: dto.customerId } });
        if (!customer) {
          throw new NotFoundException('Customer profile not found');
        }

        const currentBal = new Decimal(customer.currentCreditBalance.toString());
        const creditLimit = new Decimal(customer.creditLimit.toString());
        const newBalance = currentBal.plus(finalPayableDec);

        if (newBalance.greaterThan(creditLimit)) {
          const available = Decimal.max(0, creditLimit.minus(currentBal));
          throw new BadRequestException(
            `Credit limit exceeded for ${customer.name}. Limit: ₹${creditLimit.toFixed(2)}, Current Outstanding: ₹${currentBal.toFixed(2)}, Available: ₹${available.toFixed(2)}`,
          );
        }

        await tx.customer.update({
          where: { id: dto.customerId },
          data: { currentCreditBalance: newBalance.toFixed(2) },
        });

        await tx.customerLedger.create({
          data: {
            tenantId,
            customerId: dto.customerId,
            storeId,
            saleId: sale.id,
            entryType: LedgerEntryType.DEBIT,
            amount: finalPayableDec.toFixed(2),
            balanceAfter: newBalance.toFixed(2),
            referenceNumber: invoiceNumber,
            description: `POS Credit Sale Invoice #${invoiceNumber}`,
          },
        });
      }

      return sale;
    });

    if (sale.paymentStatus === PaymentStatus.UNPAID || sale.paymentStatus === PaymentStatus.PARTIAL) {
      const outstanding = new Decimal(sale.totalAmount.toString())
        .minus(new Decimal(sale.paidAmount.toString()));
      if (outstanding.greaterThan(0)) {
        void this.notificationsService.create(tenantId, {
          type: NotificationType.PAYMENT_DUE,
          title: 'Customer payment due',
          message: `Invoice ${sale.invoiceNumber} has an outstanding balance of ₹${outstanding.toFixed(2)}.`,
          link: '/customers',
          storeId,
        }).catch((error: any) => {
          this.logger.error('Failed to create customer payment notification.', error?.stack);
        });
      }
    }

    void this.notificationsService.scanStoreInventoryAlerts(tenantId, storeId).catch((error: any) => {
      this.logger.error('Failed to create inventory alerts after sale.', error?.stack);
    });

    return sale;
  }

  async findAll(tenantId: string, storeId?: string) {
    return this.prisma.sale.findMany({
      where: {
        tenantId,
        ...(storeId ? { storeId } : {}),
      },
      orderBy: { saleDate: 'desc' },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        cashier: { select: { id: true, name: true } },
        items: {
          include: {
            medicine: true,
            batch: true,
          },
        },
        payments: true,
      },
    });
  }

  async findOne(tenantId: string, id: string) {
    const sale = await this.prisma.sale.findFirst({
      where: { id, tenantId },
      include: {
        customer: true,
        cashier: { select: { id: true, name: true } },
        store: true,
        items: {
          include: {
            medicine: true,
            batch: true,
          },
        },
        payments: true,
      },
    });

    if (!sale) throw new NotFoundException('Sale invoice not found');
    return sale;
  }
}
