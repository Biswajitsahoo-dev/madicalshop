import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { InventoryService } from './inventory.service';
import { StockAdjustmentDto, StockTransferDto } from './dto/inventory.dto';
import { CurrentTenant, CurrentStore, CurrentUser, Roles } from '../../common/decorators';
import { UserRoleType } from '@prisma/client';

@ApiTags('Inventory & Warehousing')
@ApiBearerAuth('JWT-auth')
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  @ApiOperation({ summary: 'Get current batch inventory for the store branch' })
  getInventory(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
    @Query('search') search?: string,
  ) {
    return this.inventoryService.getInventory(tenantId, storeId, search);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get total valuation (Cost vs MRP), low stock, and expiry metrics' })
  getSummary(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
  ) {
    return this.inventoryService.getInventorySummary(tenantId, storeId);
  }

  @Get('near-expiry')
  @ApiOperation({ summary: 'List batches nearing expiration (within 90 days default)' })
  getNearExpiry(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
    @Query('days') days?: number,
  ) {
    return this.inventoryService.getNearExpiry(tenantId, storeId, days ? Number(days) : 90);
  }

  @Get('expired')
  @ApiOperation({ summary: 'List expired batches quarantined for debit-note return' })
  getExpired(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
  ) {
    return this.inventoryService.getExpired(tenantId, storeId);
  }

  @Post('adjustments')
  @Roles(UserRoleType.ADMIN, UserRoleType.INVENTORY_MANAGER, UserRoleType.PHARMACIST)
  @ApiOperation({ summary: 'Record stock adjustment (breakage, damage, expiry write-off)' })
  @ApiResponse({ status: 201, description: 'Inventory updated and adjustment journal recorded.' })
  adjustStock(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
    @CurrentUser('sub') userId: string,
    @Body() dto: StockAdjustmentDto,
  ) {
    return this.inventoryService.adjustStock(tenantId, storeId, userId, dto);
  }

  @Post('transfers')
  @Roles(UserRoleType.ADMIN, UserRoleType.INVENTORY_MANAGER)
  @ApiOperation({ summary: 'Transfer stock batch from one store branch to another' })
  @ApiResponse({ status: 201, description: 'Stock transferred between branches.' })
  transferStock(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
    @Body() dto: StockTransferDto,
  ) {
    return this.inventoryService.transferStock(tenantId, storeId, dto);
  }
}
