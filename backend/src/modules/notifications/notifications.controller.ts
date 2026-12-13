import { Controller, Get, Post, Patch, Delete, Param, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { NotificationType } from '@prisma/client';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto } from './dto/notification.dto';
import { PushSubscriptionDto } from './dto/push-subscription.dto';
import { CurrentStore, CurrentTenant, CurrentUser } from '../../common/decorators';

@ApiTags('Notifications')
@ApiBearerAuth('JWT-auth')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('test')
  @ApiOperation({ summary: 'Send a test notification to the currently signed-in user' })
  sendTestNotification(
    @CurrentTenant() tenantId: string,
    @CurrentUser('sub') userId: string,
    @CurrentStore() storeId: string | undefined,
  ) {
    return this.notificationsService.create(tenantId, {
      type: NotificationType.SYSTEM_ALERT,
      title: 'Test notification',
      message: 'MediCare ERP notifications are connected successfully.',
      link: '/notifications',
      userId,
      storeId,
    });
  }

  @Post()
  @ApiOperation({ summary: 'Create a system or inventory alert notification' })
  create(@CurrentTenant() tenantId: string, @Body() dto: CreateNotificationDto) {
    return this.notificationsService.create(tenantId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get notifications visible to the authenticated user' })
  @ApiQuery({ name: 'unreadOnly', required: false, type: Boolean })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @CurrentTenant() tenantId: string,
    @CurrentUser('sub') userId: string,
    @CurrentStore() storeId: string | undefined,
    @Query('unreadOnly') unreadOnly?: string,
    @Query('limit') limit?: string,
  ) {
    return this.notificationsService.findAll(
      tenantId,
      userId,
      storeId,
      unreadOnly === 'true',
      limit ? Number.parseInt(limit, 10) : 50,
    );
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notification count for the authenticated user' })
  getUnreadCount(
    @CurrentTenant() tenantId: string,
    @CurrentUser('sub') userId: string,
    @CurrentStore() storeId: string | undefined,
  ) {
    return this.notificationsService.getUnreadCount(tenantId, userId, storeId);
  }

  @Get('push/vapid-public-key')
  @ApiOperation({ summary: 'Get the public VAPID key for browser push setup' })
  getVapidPublicKey() {
    return this.notificationsService.getVapidPublicKey();
  }

  @Post('push/subscribe')
  @ApiOperation({ summary: 'Register this browser for push notifications' })
  subscribe(
    @CurrentTenant() tenantId: string,
    @CurrentUser('sub') userId: string,
    @CurrentStore() storeId: string | undefined,
    @Body() dto: PushSubscriptionDto,
  ) {
    return this.notificationsService.savePushSubscription(tenantId, userId, storeId, dto);
  }

  @Delete('push/subscribe')
  @ApiOperation({ summary: 'Remove this browser push subscription' })
  unsubscribe(
    @CurrentTenant() tenantId: string,
    @CurrentUser('sub') userId: string,
    @Body('endpoint') endpoint: string,
  ) {
    return this.notificationsService.removePushSubscription(tenantId, userId, endpoint);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark a notification as read' })
  markAsRead(
    @CurrentTenant() tenantId: string,
    @CurrentUser('sub') userId: string,
    @CurrentStore() storeId: string | undefined,
    @Param('id') id: string,
  ) {
    return this.notificationsService.markAsRead(tenantId, userId, storeId, id);
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all visible unread notifications as read' })
  markAllAsRead(
    @CurrentTenant() tenantId: string,
    @CurrentUser('sub') userId: string,
    @CurrentStore() storeId: string | undefined,
  ) {
    return this.notificationsService.markAllAsRead(tenantId, userId, storeId);
  }
}
