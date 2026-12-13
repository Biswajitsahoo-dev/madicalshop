import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import * as webpush from 'web-push';
import { PrismaService } from '../../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import { CreateNotificationDto } from './dto/notification.dto';
import { PushSubscriptionDto } from './dto/push-subscription.dto';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly vapidPublicKey: string;
  private readonly vapidConfigured: boolean;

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
      webpush.setVapidDetails(subject, this.vapidPublicKey, privateKey);
    } else {
      // Push delivery stays disabled until deployment-specific VAPID keys are configured.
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
          }
        }
      }),
    );
  }
}
