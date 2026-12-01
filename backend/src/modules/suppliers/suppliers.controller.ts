import { Controller, Get, Post, Patch, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { SuppliersService } from './suppliers.service';
import { CreateSupplierDto, UpdateSupplierDto } from './dto/supplier.dto';
import { CurrentTenant, Roles } from '../../common/decorators';
import { UserRoleType } from '@prisma/client';

@ApiTags('Suppliers & Procurement')
@ApiBearerAuth('JWT-auth')
@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Post()
  @Roles(UserRoleType.ADMIN, UserRoleType.INVENTORY_MANAGER)
  @ApiOperation({ summary: 'Register a new pharmaceutical distributor / supplier' })
  @ApiResponse({ status: 201, description: 'Supplier registered successfully.' })
  create(@CurrentTenant() tenantId: string, @Body() dto: CreateSupplierDto) {
    return this.suppliersService.create(tenantId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all suppliers with balances and search filter' })
  findAll(@CurrentTenant() tenantId: string, @Query('search') search?: string) {
    return this.suppliersService.findAll(tenantId, search);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get supplier profile with recent purchase history' })
  findOne(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.suppliersService.findOne(tenantId, id);
  }

  @Patch(':id')
  @Roles(UserRoleType.ADMIN, UserRoleType.INVENTORY_MANAGER)
  @ApiOperation({ summary: 'Update supplier details or credit terms' })
  update(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateSupplierDto,
  ) {
    return this.suppliersService.update(tenantId, id, dto);
  }
}
