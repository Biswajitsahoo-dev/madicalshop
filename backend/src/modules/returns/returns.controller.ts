import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ReturnsService } from './returns.service';
import { CreateReturnDto } from './dto/return.dto';
import { CurrentTenant, CurrentStore, Roles } from '../../common/decorators';
import { UserRoleType, ReturnType } from '@prisma/client';

@ApiTags('Returns & Refunds')
@ApiBearerAuth('JWT-auth')
@Controller('returns')
export class ReturnsController {
  constructor(private readonly returnsService: ReturnsService) {}

  @Post()
  @Roles(UserRoleType.ADMIN, UserRoleType.CASHIER, UserRoleType.PHARMACIST, UserRoleType.INVENTORY_MANAGER)
  @ApiOperation({ summary: 'Process a customer sales return or supplier purchase debit note' })
  @ApiResponse({ status: 201, description: 'Return processed, inventory updated, refund logged.' })
  create(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
    @Body() dto: CreateReturnDto,
  ) {
    return this.returnsService.create(tenantId, storeId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List return records with filtering by returnType' })
  findAll(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
    @Query('returnType') returnType?: ReturnType,
  ) {
    return this.returnsService.findAll(tenantId, storeId, returnType);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details of a return credit/debit note' })
  findOne(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.returnsService.findOne(tenantId, id);
  }
}
