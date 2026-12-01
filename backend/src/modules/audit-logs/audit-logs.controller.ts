import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuditLogsService } from './audit-logs.service';
import { QueryAuditLogsDto } from './dto/audit-log.dto';
import { CurrentTenant, Roles } from '../../common/decorators';
import { UserRoleType } from '@prisma/client';

@ApiTags('Audit Logs')
@ApiBearerAuth('JWT-auth')
@Controller('audit-logs')
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @Get()
  @Roles(UserRoleType.ADMIN, UserRoleType.SUPER_ADMIN)
  @ApiOperation({ summary: 'Query regulatory compliance and operational audit trails' })
  findAll(
    @CurrentTenant() tenantId: string,
    @Query() query: QueryAuditLogsDto,
  ) {
    return this.auditLogsService.findAll(tenantId, query);
  }
}
