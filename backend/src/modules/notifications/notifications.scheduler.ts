import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { NotificationsService } from './notifications.service';

const DAILY_SCAN_INTERVAL_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class NotificationsScheduler implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationsScheduler.name);
  private timer: NodeJS.Timeout | undefined;

  constructor(private readonly notificationsService: NotificationsService) {}

  onModuleInit() {
    // Run once on startup, then repeat every 24 hours while the backend is online.
    void this.runInventoryScan();
    this.timer = setInterval(() => void this.runInventoryScan(), DAILY_SCAN_INTERVAL_MS);
    this.timer.unref?.();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async runInventoryScan() {
    try {
      const result = await this.notificationsService.scanAllStoresForInventoryAlerts();
      this.logger.log(
        `Inventory notification scan completed: ${result.stores} stores, ${result.scanned} batches, ${result.created} new alerts.`,
      );
    } catch (error: any) {
      this.logger.error(
        `Inventory notification scan failed: ${error?.message || 'Unknown error'}`,
        error?.stack,
      );
    }
  }
}
