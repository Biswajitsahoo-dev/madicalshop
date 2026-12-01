import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/sale.dto';
import { CurrentTenant, CurrentStore, CurrentUser, Roles } from '../../common/decorators';
import { UserRoleType } from '@prisma/client';

@ApiTags('Sales & POS')
@ApiBearerAuth('JWT-auth')
@Controller('sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post()
  @Roles(UserRoleType.ADMIN, UserRoleType.CASHIER, UserRoleType.PHARMACIST)
  @ApiOperation({ summary: 'Process POS billing sale transaction with instant inventory deduction' })
  @ApiResponse({ status: 201, description: 'Invoice generated, tax calculated, and stock decremented.' })
  create(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
    @CurrentUser('sub') cashierId: string,
    @Body() dto: CreateSaleDto,
  ) {
    return this.salesService.create(tenantId, storeId, cashierId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List sales invoices with customer, cashier, and payment status' })
  findAll(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
  ) {
    return this.salesService.findAll(tenantId, storeId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get full sale invoice details, batch breakdown, and thermal print receipt data' })
  findOne(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.salesService.findOne(tenantId, id);
  }
}
