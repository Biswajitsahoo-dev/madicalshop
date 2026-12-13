import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationType, PaymentStatus } from '@prisma/client';
import { createHash } from 'crypto';
import Decimal from 'decimal.js';
import * as webpush from 'web-push';
import { PrismaService } from '../../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import { CreateNotificationDto } from './dto/notification.dto';
import { PushSubscriptionDto } from './dto/push-subscription.dto';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly vapidPublicKey: string;
  private vapidConfigured: boolean;

  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
    private readonly config: ConfigService,
  ) {
    this.vapidPublicKey = this.config.get<string>('VAPID_PUBLIC_KEY') || '';
    const privateKey = this.config.get<string>('VAPID_PRIVATE_KEY') || '';
    const subject = this.config.get<string>('VAPID_SUBJECT') || 'mailto:admin@medicare-erp.local';
    this.vapidConfigured = Boolean(this.vapidPublicKey && privateKey);
    if (this.vapidConfigured) {
      try {
        webpush.setVapidDetails(subject, this.vapidPublicKey, privateKey);
      } catch (error: any) {
        this.vapidConfigured = false;
        this.logger.error(
          `Web Push disabled because the VAPID configuration is invalid: ${error?.message || 'Unknown error'}`,
        );
      }
    } else {
      this.logger.warn('Web Push is disabled: VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are not configured.');
    }
  }

  private visibilityWhere(tenantId: string, userId: string, storeId?: string) {
    return {
      tenantId,
      AND: [
        { OR: [{ userId: null }, { userId }] },
        {
          OR: storeId
            ? [{ storeId: null }, { storeId }]
            : [{ storeId: null }],
        },
      ],
    };
  }

  async create(tenantId: string, dto: CreateNotificationDto) {
    if (dto.storeId) {
      const store = await this.prisma.store.findFirst({
        where: { id: dto.storeId, tenantId },
        select: { id: true },
      });
      if (!store) throw new NotFoundException('Store not found in this tenant');
    }

    if (dto.userId) {
      const user = await this.prisma.user.findFirst({
        where: { id: dto.userId, tenantId },
        select: { id: true },
      });
      if (!user) throw new NotFoundException('User not found in this tenant');
    }

    const notification = await this.prisma.notification.create({
      data: {
        tenantId,
        storeId: dto.storeId || null,
        userId: dto.userId || null,
        type: dto.type,
        title: dto.title,
        message: dto.message,
        link: dto.link,
      },
    });

    const payload = {
      id: notification.id,
      title: notification.title,
      message: notification.message,
      type: notification.type,
      timestamp: notification.createdAt.toISOString(),
      read: notification.isRead,
      link: notification.link,
    };

    if (notification.userId) {
      this.realtime.emitToUser(notification.userId, 'notifications:created', payload);
    } else if (notification.storeId) {
      this.realtime.emitToStore(tenantId, notification.storeId, 'notifications:created', payload);
    } else {
      this.realtime.emitToTenant(tenantId, 'notifications:created', payload);
    }

    void this.sendWebPush(notification).catch((error) => {
      this.logger.error('Web Push delivery failed; the in-app notification was saved.', error?.stack);
    });
    return notification;
  }

  async findAll(tenantId: string, userId: string, storeId?: string, unreadOnly = false, limit = 50) {
    return this.prisma.notification.findMany({
      where: {
        ...this.visibilityWhere(tenantId, userId, storeId),
        ...(unreadOnly ? { isRead: false } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(Math.max(limit || 50, 1), 100),
    });
  }

  async getUnreadCount(tenantId: string, userId: string, storeId?: string) {
    const count = await this.prisma.notification.count({
      where: { ...this.visibilityWhere(tenantId, userId, storeId), isRead: false },
    });
    return { unreadCount: count };
  }

  async markAsRead(tenantId: string, userId: string, storeId: string | undefined, id: string) {
    const notification = await this.prisma.notification.findFirst({
      where: { id, ...this.visibilityWhere(tenantId, userId, storeId) },
      select: { id: true },
    });
    if (!notification) throw new NotFoundException(`Notification with ID ${id} not found`);

    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }

  async markAllAsRead(tenantId: string, userId: string, storeId?: string) {
    return this.prisma.notification.updateMany({
      where: {
        ...this.visibilityWhere(tenantId, userId, storeId),
        isRead: false,
      },
      data: { isRead: true },
    });
  }

  /**
   * Creates stock/expiry alerts after inventory changes. Repeated unresolved alerts
   * are throttled per batch for 24 hours to avoid flooding users.
   */
  async scanStoreInventoryAlerts(tenantId: string, storeId: string) {
    const inventories = await this.prisma.inventory.findMany({
      where: { tenantId, storeId },
      include: {
        medicine: { select: { id: true, name: true, reorderLevel: true } },
        batch: { select: { id: true, batchNumber: true, expiryDate: true } },
      },
    });

    // Reorder levels apply to the medicine's total available stock across all batches.
    const stockByMedicine = new Map<string, {
      name: string;
      reorderLevel: number;
      totalAvailable: number;
    }>();
    for (const inventory of inventories) {
      const current = stockByMedicine.get(inventory.medicine.id) || {
        name: inventory.medicine.name,
        reorderLevel: inventory.medicine.reorderLevel,
        totalAvailable: 0,
      };
      current.totalAvailable += Math.max(0, inventory.quantity);
      stockByMedicine.set(inventory.medicine.id, current);
    }

    let created = 0;
    for (const [medicineId, stock] of stockByMedicine) {
      if (stock.totalAvailable <= stock.reorderLevel) {
        const didCreate = await this.createIfNotRecent(tenantId, {
          type: NotificationType.LOW_STOCK,
          title: 'Low stock alert',
          message: `${stock.name} has ${stock.totalAvailable} units across all batches; reorder level is ${stock.reorderLevel}.`,
          link: '/inventory',
          storeId,
        });
        if (didCreate) created++;
      }
    }

    const now = new Date();
    const nearExpiryLimit = new Date(now);
    nearExpiryLimit.setDate(nearExpiryLimit.getDate() + 30);

    for (const inventory of inventories) {
      if (inventory.quantity <= 0) continue;
      const medicineName = inventory.medicine.name;
      const batchNumber = inventory.batch.batchNumber;
      const expiryDate = new Date(inventory.batch.expiryDate);

      if (expiryDate < now) {
        const didCreate = await this.createIfNotRecent(tenantId, {
          type: NotificationType.EXPIRED,
          title: 'Expired medicine alert',
          message: `${medicineName} (Batch ${batchNumber}) is expired and has ${inventory.quantity} units remaining.`,
          link: '/inventory',
          storeId,
        });
        if (didCreate) created++;
      } else if (expiryDate <= nearExpiryLimit) {
        const didCreate = await this.createIfNotRecent(tenantId, {
          type: NotificationType.NEAR_EXPIRY,
          title: 'Medicine nearing expiry',
          message: `${medicineName} (Batch ${batchNumber}) is nearing expiry on ${expiryDate.toISOString().slice(0, 10)}.`,
          link: '/inventory',
          storeId,
        });
        if (didCreate) created++;
      }
    }

    return { scanned: inventories.length, medicines: stockByMedicine.size, created };
  }

  async scanAllStoresForInventoryAlerts() {
    const stores = await this.prisma.store.findMany({
      where: { isActive: true, tenant: { isActive: true } },
      select: { id: true, tenantId: true },
    });

    let scanned = 0;
    let created = 0;
    for (const store of stores) {
      const result = await this.scanStoreInventoryAlerts(store.tenantId, store.id);
      scanned += result.scanned;
      created += result.created;
    }

    const paymentAlerts = await this.scanPaymentDueAlerts();
    created += paymentAlerts.created;

    return {
      stores: stores.length,
      scanned,
      paymentRecords: paymentAlerts.scanned,
      created,
    };
  }

  private async scanPaymentDueAlerts() {
    const now = new Date();
    let created = 0;
    let scanned = 0;

    const overduePurchases = await this.prisma.purchase.findMany({
      where: {
        paymentStatus: { in: [PaymentStatus.UNPAID, PaymentStatus.PARTIAL] },
        balanceAmount: { gt: 0 },
        tenant: { isActive: true },
      },
      include: {
        supplier: { select: { name: true, creditPeriodDays: true } },
      },
    });

    for (const purchase of overduePurchases) {
      scanned++;
      const dueDate = new Date(purchase.invoiceDate);
      dueDate.setDate(dueDate.getDate() + purchase.supplier.creditPeriodDays);
      if (dueDate > now) continue;

      const balance = new Decimal(purchase.balanceAmount.toString()).toFixed(2);
      const didCreate = await this.createIfNotRecent(purchase.tenantId, {
        type: NotificationType.PAYMENT_DUE,
        title: 'Supplier payment overdue',
        message: `Supplier invoice ${purchase.invoiceNumber} for ${purchase.supplier.name} is overdue; outstanding amount ₹${balance}.`,
        link: '/suppliers',
        storeId: purchase.storeId,
      });
      if (didCreate) created++;
    }

    const unpaidSales = await this.prisma.sale.findMany({
      where: {
        paymentStatus: { in: [PaymentStatus.UNPAID, PaymentStatus.PARTIAL] },
        tenant: { isActive: true },
        saleDate: { lte: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
      },
      select: {
        id: true,
        tenantId: true,
        storeId: true,
        invoiceNumber: true,
        totalAmount: true,
        paidAmount: true,
      },
    });

    for (const sale of unpaidSales) {
      scanned++;
      const outstanding = new Decimal(sale.totalAmount.toString())
        .minus(new Decimal(sale.paidAmount.toString()));
      if (!outstanding.greaterThan(0)) continue;
      const didCreate = await this.createIfNotRecent(sale.tenantId, {
        type: NotificationType.PAYMENT_DUE,
        title: 'Customer payment overdue',
        message: `Invoice ${sale.invoiceNumber} has an outstanding balance of ₹${outstanding.toFixed(2)}.`,
        link: '/customers',
        storeId: sale.storeId,
      });
      if (didCreate) created++;
    }

    return { scanned, created };
  }

  private async createIfNotRecent(
    tenantId: string,
    dto: CreateNotificationDto,
  ): Promise<boolean> {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const existing = await this.prisma.notification.findFirst({
      where: {
        tenantId,
        storeId: dto.storeId || null,
        userId: dto.userId || null,
        type: dto.type,
        message: dto.message,
        createdAt: { gte: since },
      },
      select: { id: true },
    });
    if (existing) return false;
    await this.create(tenantId, dto);
    return true;
  }

  getVapidPublicKey() {
    if (!this.vapidConfigured) {
      throw new ServiceUnavailableException('Web Push is not configured on this server');
    }
    return { publicKey: this.vapidPublicKey };
  }

  async savePushSubscription(
    tenantId: string,
    userId: string,
    storeId: string | undefined,
    dto: PushSubscriptionDto,
  ) {
    const endpointUrl = new URL(dto.endpoint);
    const allowedPushHosts = [
      'fcm.googleapis.com',
      'push.services.mozilla.com',
      'updates.push.services.mozilla.com',
      'push.apple.com',
      'notify.windows.com',
    ];
    const isTrustedPushHost = allowedPushHosts.some(
      (host) => endpointUrl.hostname === host || endpointUrl.hostname.endsWith(`.${host}`),
    );
    if (endpointUrl.protocol !== 'https:' || endpointUrl.port && endpointUrl.port !== '443'
      || endpointUrl.username || endpointUrl.password || !isTrustedPushHost) {
      throw new BadRequestException('Unsupported browser push endpoint');
    }

    const endpointHash = createHash('sha256').update(dto.endpoint).digest('hex');
    return this.prisma.pushSubscription.upsert({
      where: { endpointHash },
      create: {
        tenantId,
        userId,
        storeId: storeId || null,
        endpoint: dto.endpoint,
        endpointHash,
        p256dh: dto.keys.p256dh,
        auth: dto.keys.auth,
      },
      update: {
        tenantId,
        userId,
        storeId: storeId || null,
        endpoint: dto.endpoint,
        p256dh: dto.keys.p256dh,
        auth: dto.keys.auth,
      },
      select: { id: true },
    });
  }

  async removePushSubscription(tenantId: string, userId: string, endpoint: string) {
    const endpointHash = createHash('sha256').update(endpoint).digest('hex');
    return this.prisma.pushSubscription.deleteMany({
      where: { tenantId, userId, endpointHash },
    });
  }

  private async sendWebPush(notification: {
    id: string;
    tenantId: string;
    storeId: string | null;
    userId: string | null;
    title: string;
    link: string | null;
  }) {
    if (!this.vapidConfigured) return;

    const where = notification.userId
      ? { tenantId: notification.tenantId, userId: notification.userId }
      : notification.storeId
        ? { tenantId: notification.tenantId, storeId: notification.storeId }
        : { tenantId: notification.tenantId };

    const subscriptions = await this.prisma.pushSubscription.findMany({ where });
    const payload = JSON.stringify({
      title: 'MediCare ERP',
      body: 'You have a new pharmacy management alert.',
      url: notification.link || '/notifications',
      tag: notification.id,
    });

    await Promise.allSettled(
      subscriptions.map(async (subscription) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: subscription.endpoint,
              keys: { p256dh: subscription.p256dh, auth: subscription.auth },
            },
            payload,
          );
        } catch (error: any) {
          if (error?.statusCode === 404 || error?.statusCode === 410) {
            await this.prisma.pushSubscription.delete({ where: { id: subscription.id } });
          } else {
            this.logger.warn(
              `Web Push provider rejected a notification (status ${error?.statusCode || 'unknown'}): ${error?.message || 'unknown error'}`,
            );
          }
        }
      }),
    );
  }
}
