import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateStoreDto, UpdateStoreDto } from './dto/store.dto';

@Injectable()
export class StoresService {
  constructor(private readonly prisma: PrismaService) {}

  async create(tenantId: string, dto: CreateStoreDto) {
    const existing = await this.prisma.store.findFirst({
      where: { tenantId, branchCode: dto.branchCode.toUpperCase() },
    });

    if (existing) {
      throw new ConflictException(`Store with branch code ${dto.branchCode} already exists`);
    }

    return this.prisma.store.create({
      data: {
        tenantId,
        name: dto.name,
        branchCode: dto.branchCode.toUpperCase(),
        address: dto.address,
        city: dto.city,
        state: dto.state,
        pincode: dto.pincode,
        phone: dto.phone,
        email: dto.email,
        gstin: dto.gstin,
        dlNumber: dto.dlNumber,
      },
    });
  }

  async findAll(tenantId: string) {
    return this.prisma.store.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            users: true,
            inventories: true,
            sales: true,
          },
        },
      },
    });
  }

  async findOne(tenantId: string, id: string) {
    const store = await this.prisma.store.findFirst({
      where: { id, tenantId },
      include: {
        users: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    });

    if (!store) throw new NotFoundException('Store not found');
    return store;
  }

  async update(tenantId: string, id: string, dto: UpdateStoreDto) {
    await this.findOne(tenantId, id);

    return this.prisma.store.update({
      where: { id },
      data: dto,
    });
  }
}
