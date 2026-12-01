import { IsString, IsOptional, IsNumber, IsBoolean } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateSettingsDto {
  @ApiPropertyOptional({ example: 'INV' })
  @IsString()
  @IsOptional()
  invoicePrefix?: string;

  @ApiPropertyOptional({ example: 1001 })
  @IsNumber()
  @IsOptional()
  invoiceStartNumber?: number;

  @ApiPropertyOptional({ example: 15 })
  @IsNumber()
  @IsOptional()
  lowStockThreshold?: number;

  @ApiPropertyOptional({ example: 90 })
  @IsNumber()
  @IsOptional()
  nearExpiryDays?: number;

  @ApiPropertyOptional({ example: '12' })
  @IsString()
  @IsOptional()
  defaultGSTRate?: string;

  @ApiPropertyOptional({ example: 'Maharashtra' })
  @IsString()
  @IsOptional()
  storeState?: string;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  enableIGST?: boolean;

  @ApiPropertyOptional({ example: 'Thank you for choosing MediCare Pharmacy. Get Well Soon!' })
  @IsString()
  @IsOptional()
  footerText?: string;

  @ApiPropertyOptional({ example: 'Goods once sold will not be taken back.' })
  @IsString()
  @IsOptional()
  termsText?: string;
}
