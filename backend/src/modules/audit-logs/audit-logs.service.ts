import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { QueryAuditLogsDto } from './dto/audit-log.dto';

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async log(data: {
    tenantId: string;
    storeId?: string | null;
    userId?: string | null;
    action: string;
    entity: string;
    entityId: string;
    previousState?: any;
    newState?: any;
    ipAddress?: string;
    userAgent?: string;
  }) {
    return this.prisma.auditLog.create({
      data: {
        tenantId: data.tenantId,
        storeId: data.storeId || null,
        userId: data.userId || null,
        action: data.action,
        entity: data.entity,
        entityId: data.entityId,
        previousState: data.previousState ?? undefined,
        newState: data.newState ?? undefined,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      },
    });
  }

  async findAll(tenantId: string, query: QueryAuditLogsDto) {
    const limit = query.limit ? Number(query.limit) : 50;
    return this.prisma.auditLog.findMany({
      where: {
        tenantId,
        ...(query.entity ? { entity: query.entity } : {}),
        ...(query.action ? { action: query.action } : {}),
        ...(query.userId ? { userId: query.userId } : {}),
      },
      orderBy: { timestamp: 'desc' },
      take: limit,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        store: {
          select: {
            id: true,
            name: true,
            branchCode: true,
          },
        },
      },
    });
  }
}
