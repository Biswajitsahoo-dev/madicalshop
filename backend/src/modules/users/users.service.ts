import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(tenantId: string, dto: CreateUserDto) {
    const existing = await this.prisma.user.findFirst({
      where: { tenantId, email: dto.email.toLowerCase() },
    });

    if (existing) {
      throw new ConflictException(`User with email ${dto.email} already exists in this pharmacy`);
    }

    // Find role or create if not present
    let role = await this.prisma.role.findFirst({
      where: { tenantId, type: dto.role },
    });

    if (!role) {
      role = await this.prisma.role.create({
        data: {
          tenantId,
          name: dto.role.replace('_', ' '),
          type: dto.role,
        },
      });
    }

    // Verify store belongs to tenant if provided
    let resolvedStoreId: string | null = dto.storeId || null;
    if (resolvedStoreId) {
      let store = await this.prisma.store.findFirst({
        where: { id: resolvedStoreId, tenantId },
      });
      if (!store && resolvedStoreId.startsWith('store-')) {
        store = await this.prisma.store.findFirst({
          where: { tenantId, isActive: true },
        });
      }
      if (!store) {
        throw new BadRequestException('Invalid storeId for this tenant');
      }
      resolvedStoreId = store.id;
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        tenantId,
        storeId: resolvedStoreId,
        roleId: role.id,
        name: dto.name,
        email: dto.email.toLowerCase(),
        passwordHash,
        phone: dto.phone,
        isActive: true,
      },
      include: {
        role: true,
        store: true,
      },
    });

    const { passwordHash: _, refreshTokenHash: __, ...sanitized } = user;
    return sanitized;
  }

  async findAll(tenantId: string) {
    const users = await this.prisma.user.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      include: {
        role: true,
        store: true,
      },
    });

    return users.map(({ passwordHash, refreshTokenHash, ...user }) => user);
  }

  async findOne(tenantId: string, id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, tenantId },
      include: {
        role: true,
        store: true,
      },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    const { passwordHash, refreshTokenHash, ...sanitized } = user;
    return sanitized;
  }

  async update(tenantId: string, id: string, dto: UpdateUserDto) {
    await this.findOne(tenantId, id);

    let roleId: string | undefined;
    if (dto.role) {
      let role = await this.prisma.role.findFirst({
        where: { tenantId, type: dto.role },
      });
      if (!role) {
        role = await this.prisma.role.create({
          data: {
            tenantId,
            name: dto.role.replace('_', ' '),
            type: dto.role,
          },
        });
      }
      roleId = role.id;
    }

    let passwordHash: string | undefined;
    if (dto.password) {
      passwordHash = await bcrypt.hash(dto.password, 10);
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        name: dto.name,
        email: dto.email ? dto.email.toLowerCase() : undefined,
        phone: dto.phone,
        isActive: dto.isActive,
        storeId: dto.storeId,
        roleId,
        passwordHash,
      },
      include: {
        role: true,
        store: true,
      },
    });

    const { passwordHash: _, refreshTokenHash: __, ...sanitized } = updated;
    return sanitized;
  }

  async remove(tenantId: string, id: string) {
    await this.findOne(tenantId, id);
    return this.prisma.user.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
