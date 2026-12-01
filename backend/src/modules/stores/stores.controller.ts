import { Controller, Get, Post, Patch, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { StoresService } from './stores.service';
import { CreateStoreDto, UpdateStoreDto } from './dto/store.dto';
import { CurrentTenant, Roles } from '../../common/decorators';
import { UserRoleType } from '@prisma/client';

@ApiTags('Stores & Branches')
@ApiBearerAuth('JWT-auth')
@Controller('stores')
export class StoresController {
  constructor(private readonly storesService: StoresService) {}

  @Post()
  @Roles(UserRoleType.ADMIN, UserRoleType.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a new pharmacy store / branch' })
  @ApiResponse({ status: 201, description: 'Store successfully created.' })
  create(@CurrentTenant() tenantId: string, @Body() dto: CreateStoreDto) {
    return this.storesService.create(tenantId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all branches belonging to the authenticated tenant' })
  findAll(@CurrentTenant() tenantId: string) {
    return this.storesService.findAll(tenantId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details of a specific store branch' })
  findOne(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.storesService.findOne(tenantId, id);
  }

  @Patch(':id')
  @Roles(UserRoleType.ADMIN, UserRoleType.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update store details (address, license, phone)' })
  update(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateStoreDto,
  ) {
    return this.storesService.update(tenantId, id, dto);
  }
}
