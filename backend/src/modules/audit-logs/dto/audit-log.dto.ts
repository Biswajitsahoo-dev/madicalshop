import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class QueryAuditLogsDto {
  @ApiPropertyOptional({ example: 'Sale' })
  @IsString()
  @IsOptional()
  entity?: string;

  @ApiPropertyOptional({ example: 'SALE_CREATED' })
  @IsString()
  @IsOptional()
  action?: string;

  @ApiPropertyOptional({ example: 'user-uuid' })
  @IsString()
  @IsOptional()
  userId?: string;

  @ApiPropertyOptional({ example: 50 })
  @IsOptional()
  limit?: number;
}
