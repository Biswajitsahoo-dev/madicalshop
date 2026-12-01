import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { PurchasesService } from './purchases.service';
import { CreatePurchaseDto } from './dto/purchase.dto';
import { CurrentTenant, CurrentStore, Roles } from '../../common/decorators';
import { UserRoleType } from '@prisma/client';

@ApiTags('Purchases & GRN')
@ApiBearerAuth('JWT-auth')
@Controller('purchases')
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  @Post()
  @Roles(UserRoleType.ADMIN, UserRoleType.INVENTORY_MANAGER)
  @ApiOperation({ summary: 'Enter a Goods Received Note (GRN) / Purchase Invoice' })
  @ApiResponse({ status: 201, description: 'Purchase entered, batches created, inventory incremented.' })
  create(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
    @Body() dto: CreatePurchaseDto,
  ) {
    return this.purchasesService.create(tenantId, storeId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List purchase invoices with supplier and tax details' })
  findAll(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
  ) {
    return this.purchasesService.findAll(tenantId, storeId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get purchase invoice details with batch breakdown' })
  findOne(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.purchasesService.findOne(tenantId, id);
  }
}
