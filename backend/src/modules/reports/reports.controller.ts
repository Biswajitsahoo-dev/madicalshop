import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { CurrentTenant, CurrentStore } from '../../common/decorators';

@ApiTags('Reports & Analytics')
@ApiBearerAuth('JWT-auth')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Dashboard overview metrics (Revenue, Sales trend, Top medicines, Alerts)' })
  @ApiResponse({ status: 200, description: 'Aggregated analytics returned.' })
  getOverview(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
  ) {
    return this.reportsService.getOverview(tenantId, storeId);
  }

  @Get('gst')
  @ApiOperation({ summary: 'GSTR-1 outward supplies tax report (B2C and B2B summaries)' })
  getGstr1(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
  ) {
    return this.reportsService.getGstr1Report(tenantId, storeId, fromDate, toDate);
  }

  @Get('schedule-h1')
  @ApiOperation({ summary: 'Drugs and Cosmetics Act Schedule H1 statutory dispensing register' })
  getScheduleH1(
    @CurrentTenant() tenantId: string,
    @CurrentStore() storeId: string,
  ) {
    return this.reportsService.getScheduleH1Register(tenantId, storeId);
  }
}
