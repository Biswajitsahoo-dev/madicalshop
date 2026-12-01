import { Injectable, Logger } from '@nestjs/common';
import { Server } from 'socket.io';

@Injectable()
export class RealtimeService {
  private readonly logger = new Logger(RealtimeService.name);
  public server: Server | null = null;

  setServer(server: Server) {
    this.server = server;
  }

  emitToTenant(tenantId: string, event: string, payload: any) {
    if (!this.server) {
      this.logger.debug(`Socket server not initialized. Skipping event: ${event}`);
      return;
    }
    const room = `tenant_${tenantId}`;
    this.server.to(room).emit(event, {
      ...payload,
      timestamp: new Date().toISOString(),
    });
    this.logger.log(`Emitted [${event}] to ${room}`);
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
