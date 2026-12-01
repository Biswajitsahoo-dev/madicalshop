import { Controller, Get, Patch, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { TenantsService } from './tenants.service';
import { UpdateTenantDto } from './dto/tenant.dto';
import { CurrentTenant, Roles } from '../../common/decorators';
import { UserRoleType } from '@prisma/client';

@ApiTags('Tenants')
@ApiBearerAuth('JWT-auth')
@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Get('current')
  @ApiOperation({ summary: 'Get current tenant organization profile and branch count' })
  getCurrent(@CurrentTenant() tenantId: string) {
    return this.tenantsService.getCurrentTenant(tenantId);
  }

  @Patch('current')
  @Roles(UserRoleType.ADMIN, UserRoleType.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update organization legal details, GSTIN, and contacts' })
  updateCurrent(
    @CurrentTenant() tenantId: string,
    @Body() dto: UpdateTenantDto,
  ) {
    return this.tenantsService.updateCurrentTenant(tenantId, dto);
  }

  @Get()
  @Roles(UserRoleType.SUPER_ADMIN)
  @ApiOperation({ summary: 'Platform Super Admin list all tenants' })
  findAll() {
    return this.tenantsService.findAll();
  }
}
