import { Injectable, Logger } from '@nestjs/common';
import { Server } from 'socket.io';

@Injectable()
export class RealtimeService {
  private readonly logger = new Logger(RealtimeService.name);
  public server: Server | null = null;

  setServer(server: Server) {
    this.server = server;
  }

  private emitToRoom(room: string, event: string, payload: any) {
    if (!this.server) {
      this.logger.debug(`Socket server not initialized. Skipping event: ${event}`);
      return;
    }
    this.server.to(room).emit(event, {
      ...payload,
      timestamp: payload?.timestamp || new Date().toISOString(),
    });
    this.logger.log(`Emitted [${event}] to ${room}`);
  }

  emitToTenant(tenantId: string, event: string, payload: any) {
    this.emitToRoom(`tenant_${tenantId}`, event, payload);
  }

  emitToUser(userId: string, event: string, payload: any) {
    this.emitToRoom(`user_${userId}`, event, payload);
  }

  emitToStore(tenantId: string, storeId: string, event: string, payload: any) {
    this.emitToRoom(`tenant_${tenantId}_store_${storeId}`, event, payload);
  }

  notifySaleCreated(tenantId: string, storeId: string, saleData: any) {
    this.emitToTenant(tenantId, 'sales:created', { storeId, sale: saleData });
    this.emitToTenant(tenantId, 'dashboard:refresh', { storeId, reason: 'SALE_CREATED' });
  }

  notifyPurchaseCreated(tenantId: string, storeId: string, purchaseData: any) {
    this.emitToTenant(tenantId, 'purchases:created', { storeId, purchase: purchaseData });
    this.emitToTenant(tenantId, 'dashboard:refresh', { storeId, reason: 'PURCHASE_CREATED' });
  }

  notifyInventoryUpdated(tenantId: string, storeId: string, reason: string) {
    this.emitToTenant(tenantId, 'inventory:updated', { storeId, reason });
    this.emitToTenant(tenantId, 'dashboard:refresh', { storeId, reason: 'INVENTORY_UPDATED' });
  }
}
