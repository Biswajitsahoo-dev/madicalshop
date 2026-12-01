import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCustomerDto, UpdateCustomerDto, RecordCustomerPaymentDto } from './dto/customer.dto';
import { LedgerEntryType } from '@prisma/client';
import Decimal from 'decimal.js';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(tenantId: string, dto: CreateCustomerDto) {
    const existing = await this.prisma.customer.findFirst({
      where: { tenantId, phone: dto.phone },
    });

    if (existing) {
      throw new ConflictException(`Customer with phone ${dto.phone} already registered`);
    }

    return this.prisma.customer.create({
      data: {
        tenantId,
        name: dto.name,
        phone: dto.phone,
        email: dto.email,
        address: dto.address,
        city: dto.city,
        state: dto.state,
        pincode: dto.pincode,
        gstin: dto.gstin,
        creditLimit: dto.creditLimit || 5000,
        currentCreditBalance: 0,
      },
    });
  }

  async findAll(tenantId: string, search?: string) {
    const where: any = { tenantId, isActive: true };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { phone: { contains: search } },
        { email: { contains: search } },
      ];
    }

    return this.prisma.customer.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { sales: true },
        },
      },
    });
  }

  async findOne(tenantId: string, id: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id, tenantId },
      include: {
        sales: {
          orderBy: { saleDate: 'desc' },
          take: 10,
        },
      },
    });

    if (!customer) throw new NotFoundException('Customer profile not found');
    return customer;
  }

  async getLedger(tenantId: string, customerId: string) {
    await this.findOne(tenantId, customerId);

    return this.prisma.customerLedger.findMany({
      where: { tenantId, customerId },
      orderBy: { createdAt: 'desc' },
      include: {
        sale: {
          select: { id: true, invoiceNumber: true, totalAmount: true },
        },
        return: {
          select: { id: true, returnNumber: true, totalRefundAmount: true },
        },
      },
    });
  }

  async recordPayment(tenantId: string, customerId: string, storeId: string, dto: RecordCustomerPaymentDto) {
    const customer = await this.findOne(tenantId, customerId);

    const currentBalDec = new Decimal(customer.currentCreditBalance.toString());
    const paymentDec = new Decimal(dto.amount);

    if (currentBalDec.isZero()) {
      throw new BadRequestException('Customer has no outstanding credit balance');
    }

    const newBalDec = Decimal.max(0, currentBalDec.minus(paymentDec));

    return this.prisma.$transaction(async (tx) => {
      // 1. Update customer credit balance
      const updatedCust = await tx.customer.update({
        where: { id: customerId },
        data: { currentCreditBalance: newBalDec.toFixed(2) },
      });

      // 2. Add entry to customer ledger
      const ledger = await tx.customerLedger.create({
        data: {
          tenantId,
          customerId,
          storeId,
          entryType: LedgerEntryType.CREDIT,
          amount: paymentDec.toFixed(2),
          balanceAfter: newBalDec.toFixed(2),
          referenceNumber: dto.referenceNumber,
          description: dto.notes || `Credit Repayment via ${dto.paymentMethod || 'CASH'}`,
        },
      });

      return { customer: updatedCust, ledger };
    });
  }

  async update(tenantId: string, id: string, dto: UpdateCustomerDto) {
    await this.findOne(tenantId, id);

    return this.prisma.customer.update({
      where: { id },
      data: dto,
    });
  }
}
