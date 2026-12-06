import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { MedicinesService } from './medicines.service';
import {
  CreateMedicineDto,
  UpdateMedicineDto,
  FilterMedicineDto,
  CreateCategoryDto,
} from './dto/medicine.dto';
import { CurrentTenant, CurrentStore, Roles } from '../../common/decorators';
import { UserRoleType } from '@prisma/client';

@ApiTags('Medicines & Batches')
@ApiBearerAuth('JWT-auth')
@Controller('medicines')
export class MedicinesController {
  constructor(private readonly medicinesService: MedicinesService) {}

  @Post('categories')
  @Roles(UserRoleType.ADMIN, UserRoleType.INVENTORY_MANAGER)
  @ApiOperation({ summary: 'Create a new medicine category' })
  createCategory(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateCategoryDto,
  ) {
    return this.medicinesService.createCategory(tenantId, dto);
  }

  @Get('categories')
  @ApiOperation({ summary: 'List all medicine categories for current tenant' })
  getCategories(@CurrentTenant() tenantId: string) {
    return this.medicinesService.getCategories(tenantId);
  }

  @Post()
  @Roles(UserRoleType.ADMIN, UserRoleType.INVENTORY_MANAGER, UserRoleType.PHARMACIST)
  @ApiOperation({ summary: 'Add a new medicine to the pharmacy catalog' })
  @ApiResponse({ status: 201, description: 'Medicine added successfully.' })
  create(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateMedicineDto,
  ) {
    return this.medicinesService.create(tenantId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Search and list medicines with pagination, filters, and batch stock' })
  findAll(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
    @Query() filter: FilterMedicineDto,
  ) {
    return this.medicinesService.findAll(tenantId, filter, storeId);
  }

  @Get('barcode/:barcode')
  @ApiOperation({ summary: 'Instant barcode lookup for POS scanning' })
  findByBarcode(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
    @Param('barcode') barcode: string,
  ) {
    return this.medicinesService.findByBarcode(tenantId, barcode, storeId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get full details of a medicine, including all batch inventories' })
  findOne(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
    @Param('id') id: string,
  ) {
    return this.medicinesService.findOne(tenantId, id, storeId);
  }

  @Patch(':id')
  @Roles(UserRoleType.ADMIN, UserRoleType.INVENTORY_MANAGER)
  @ApiOperation({ summary: 'Update medicine details, tax rates, or reorder levels' })
  update(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateMedicineDto,
  ) {
    return this.medicinesService.update(tenantId, id, dto);
  }

  @Delete(':id')
  @Roles(UserRoleType.ADMIN, UserRoleType.INVENTORY_MANAGER, UserRoleType.PHARMACIST)
  @ApiOperation({ summary: 'Delete or deactivate a medicine from the catalog' })
  remove(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
  ) {
    return this.medicinesService.remove(tenantId, id);
  }
}
