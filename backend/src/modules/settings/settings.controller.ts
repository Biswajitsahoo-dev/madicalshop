import { Controller, Get, Patch, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { SettingsService } from './settings.service';
import { UpdateSettingsDto } from './dto/settings.dto';
import { CurrentTenant, CurrentStore, Roles } from '../../common/decorators';
import { UserRoleType } from '@prisma/client';

@ApiTags('Store Settings')
@ApiBearerAuth('JWT-auth')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get current pharmacy and store operational settings' })
  @ApiQuery({ name: 'storeId', required: false, type: String })
  getSettings(
    @CurrentTenant() tenantId: string,
    @CurrentStore() currentStoreId?: string,
    @Query('storeId') queryStoreId?: string,
  ) {
    const storeId = queryStoreId || currentStoreId;
    return this.settingsService.getSettings(tenantId, storeId);
  }

  @Patch()
  @Roles(UserRoleType.ADMIN, UserRoleType.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update pharmacy operational thresholds and invoice layout' })
  @ApiQuery({ name: 'storeId', required: false, type: String })
  updateSettings(
    @CurrentTenant() tenantId: string,
    @Body() dto: UpdateSettingsDto,
    @CurrentStore() currentStoreId?: string,
    @Query('storeId') queryStoreId?: string,
  ) {
    const storeId = queryStoreId || currentStoreId;
    return this.settingsService.updateSettings(tenantId, dto, storeId);
  }
}
