import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PrescriptionType } from '@prisma/client';
import { Type } from 'class-transformer';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Antibiotics' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'Broad and narrow spectrum antibiotics' })
  @IsString()
  @IsOptional()
  description?: string;
}

export class CreateMedicineDto {
  @ApiProperty({ example: 'Augmentin 625 Duo Tablet' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Amoxycillin (500mg) + Clavulanic Acid (125mg)' })
  @IsString()
  @IsNotEmpty()
  genericName: string;

  @ApiPropertyOptional({ example: 'Augmentin' })
  @IsString()
  @IsOptional()
  brandName?: string;

  @ApiProperty({ example: 'GlaxoSmithKline Pharmaceuticals Ltd' })
  @IsString()
  @IsNotEmpty()
  manufacturer: string;

  @ApiPropertyOptional({ example: 'cat-uuid-or-id' })
  @IsString()
  @IsOptional()
  categoryId?: string;

  @ApiProperty({ example: 'Tablet' })
  @IsString()
  @IsNotEmpty()
  dosageForm: string;

  @ApiProperty({ example: '625mg' })
  @IsString()
  @IsNotEmpty()
  strength: string;

  @ApiPropertyOptional({ example: '10 Tablets / Strip' })
  @IsString()
  @IsOptional()
  packSize?: string;

  @ApiPropertyOptional({ example: '8901234567890' })
  @IsString()
  @IsOptional()
  barcode?: string;

  @ApiPropertyOptional({ example: '30049099' })
  @IsString()
  @IsOptional()
  hsnCode?: string;

  @ApiProperty({ example: 12.0 })
  @IsNumber()
  @Type(() => Number)
  gstRate: number;

  @ApiProperty({ example: true })
  @IsBoolean()
  prescriptionRequired: boolean;

  @ApiProperty({ enum: PrescriptionType, example: PrescriptionType.SCHEDULE_H })
  @IsEnum(PrescriptionType)
  prescriptionType: PrescriptionType;

  @ApiPropertyOptional({ example: 10 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  reorderLevel?: number;

  @ApiPropertyOptional({ example: 'Rack A - Shelf 2' })
  @IsString()
  @IsOptional()
  rackLocation?: string;
}

export class UpdateMedicineDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  genericName?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  manufacturer?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  dosageForm?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  strength?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  packSize?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  hsnCode?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  gstRate?: number;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  prescriptionRequired?: boolean;

  @ApiPropertyOptional({ enum: PrescriptionType })
  @IsEnum(PrescriptionType)
  @IsOptional()
  prescriptionType?: PrescriptionType;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  reorderLevel?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  rackLocation?: string;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class FilterMedicineDto {
  @ApiPropertyOptional({ description: 'Search term for name, generic name, brand or manufacturer' })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ description: 'Lookup exact barcode' })
  @IsString()
  @IsOptional()
  barcode?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  categoryId?: string;

  @ApiPropertyOptional({ enum: PrescriptionType })
  @IsEnum(PrescriptionType)
  @IsOptional()
  prescriptionType?: PrescriptionType;

  @ApiPropertyOptional({ example: 1 })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({ example: 20 })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  limit?: number = 20;
}
