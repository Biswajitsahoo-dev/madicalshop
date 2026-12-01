import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { HealthService } from './health.service';

@ApiTags('Health & Telemetry')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'System health probe and database status' })
  @ApiResponse({ status: 200, description: 'Application is running normally.' })
  check() {
    return this.healthService.checkHealth();
  }
}
