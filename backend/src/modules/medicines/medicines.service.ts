import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateMedicineDto, UpdateMedicineDto, FilterMedicineDto, CreateCategoryDto } from './dto/medicine.dto';

@Injectable()
export class MedicinesService {
  constructor(private readonly prisma: PrismaService) {}

  // ==========================================
  // Category Management
  // ==========================================
  async createCategory(tenantId: string, dto: CreateCategoryDto) {
    const slug = dto.name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
    const existing = await this.prisma.medicineCategory.findFirst({
      where: { tenantId, name: dto.name },
    });

    if (existing) {
      throw new ConflictException(`Category "${dto.name}" already exists`);
    }

    return this.prisma.medicineCategory.create({
      data: {
        tenantId,
        name: dto.name,
        slug,
        description: dto.description,
      },
    });
  }

  async getCategories(tenantId: string) {
    return this.prisma.medicineCategory.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { medicines: true },
        },
      },
    });
  }

  // ==========================================
  // Medicine Management
  // ==========================================
  async create(tenantId: string, dto: CreateMedicineDto) {
    if (dto.barcode) {
      const existing = await this.prisma.medicine.findFirst({
        where: { tenantId, barcode: dto.barcode },
      });
      if (existing) {
        throw new ConflictException(`Medicine with barcode "${dto.barcode}" already exists`);
      }
    }

    return this.prisma.medicine.create({
      data: {
        tenantId,
        categoryId: dto.categoryId,
        name: dto.name,
        genericName: dto.genericName,
        brandName: dto.brandName || dto.name,
        manufacturer: dto.manufacturer,
        dosageForm: dto.dosageForm,
        strength: dto.strength || 'Standard',
        packSize: dto.packSize || '',
        barcode: dto.barcode || undefined,
        hsnCode: dto.hsnCode || '',
        gstRate: dto.gstRate,
        prescriptionRequired: dto.prescriptionRequired,
        prescriptionType: dto.prescriptionType,
        reorderLevel: dto.reorderLevel || 10,
        rackLocation: dto.rackLocation,
      },
      include: {
        category: true,
      },
    });
  }

  async findAll(tenantId: string, filter: FilterMedicineDto, storeId?: string) {
    const page = Math.max(1, Number(filter.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filter.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = { tenantId, isActive: true };

    if (filter.barcode) {
      where.barcode = filter.barcode;
    }

    if (filter.categoryId) {
      where.categoryId = filter.categoryId;
    }

    if (filter.prescriptionType) {
      where.prescriptionType = filter.prescriptionType;
    }

    if (filter.search) {
      const s = filter.search;
      where.OR = [
        { name: { contains: s } },
        { genericName: { contains: s } },
        { brandName: { contains: s } },
        { manufacturer: { contains: s } },
        { barcode: { contains: s } },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.medicine.count({ where }),
      this.prisma.medicine.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: {
          category: {
            select: { id: true, name: true },
          },
          batches: {
            where: {
              ...(storeId ? { storeId } : {}),
              expiryDate: { gte: new Date() }, // exclude already expired from primary POS quick selection
            },
            orderBy: { expiryDate: 'asc' }, // FEFO sort
            include: {
              inventories: {
                where: storeId ? { storeId } : undefined,
              },
            },
          },
        },
      }),
    ]);

    // Map total available stock per item
    const formattedItems = items.map((med) => {
      let totalStock = 0;
      med.batches.forEach((b) => {
        b.inventories.forEach((inv) => {
          totalStock += inv.quantity;
        });
      });

      return {
        ...med,
        totalStock,
      };
    });

    return {
      items: formattedItems,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(tenantId: string, id: string, storeId?: string) {
    const medicine = await this.prisma.medicine.findFirst({
      where: { id, tenantId },
      include: {
        category: true,
        batches: {
          where: storeId ? { storeId } : undefined,
          orderBy: { expiryDate: 'asc' },
          include: {
            supplier: {
              select: { id: true, name: true, phone: true },
            },
            inventories: {
              where: storeId ? { storeId } : undefined,
            },
          },
        },
      },
    });

    if (!medicine) throw new NotFoundException('Medicine not found in tenant catalog');

    let totalStock = 0;
    medicine.batches.forEach((b) => {
      b.inventories.forEach((inv) => {
        totalStock += inv.quantity;
      });
    });

    return {
      ...medicine,
      totalStock,
    };
  }

  async findByBarcode(tenantId: string, barcode: string, storeId?: string) {
    const medicine = await this.prisma.medicine.findFirst({
      where: { tenantId, barcode, isActive: true },
      include: {
        category: true,
        batches: {
          where: {
            ...(storeId ? { storeId } : {}),
            expiryDate: { gte: new Date() },
          },
          orderBy: { expiryDate: 'asc' }, // FEFO
          include: {
            inventories: {
              where: storeId ? { storeId } : undefined,
            },
          },
        },
      },
    });

    if (!medicine) {
      throw new NotFoundException(`No active medicine found with barcode "${barcode}"`);
    }

    return medicine;
  }

  async update(tenantId: string, id: string, dto: UpdateMedicineDto) {
    await this.findOne(tenantId, id);

    return this.prisma.medicine.update({
      where: { id },
      data: dto,
    });
  }

  async remove(tenantId: string, id: string) {
    await this.findOne(tenantId, id);

    const [batchCount, saleItemCount, purchaseItemCount] = await Promise.all([
      this.prisma.medicineBatch.count({ where: { medicineId: id } }),
      this.prisma.saleItem.count({ where: { medicineId: id } }),
      this.prisma.purchaseItem.count({ where: { medicineId: id } }),
    ]);

    if (batchCount === 0 && saleItemCount === 0 && purchaseItemCount === 0) {
      await this.prisma.medicine.delete({ where: { id } });
    } else {
      await this.prisma.medicine.update({
        where: { id },
        data: { isActive: false },
      });
    }

    return { deleted: true, id };
  }
}
