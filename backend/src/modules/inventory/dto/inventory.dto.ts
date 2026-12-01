import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AdjustmentType } from '@prisma/client';
import { Type } from 'class-transformer';

export class StockAdjustmentDto {
  @ApiProperty({ description: 'Medicine ID' })
  @IsString()
  @IsNotEmpty()
  medicineId: string;

  @ApiProperty({ description: 'Batch ID' })
  @IsString()
  @IsNotEmpty()
  batchId: string;

  @ApiProperty({ enum: AdjustmentType, example: AdjustmentType.DAMAGE })
  @IsEnum(AdjustmentType)
  adjustmentType: AdjustmentType;

  @ApiProperty({ example: -2, description: 'Quantity delta (negative for decrease, positive for increase)' })
  @IsInt()
  @Type(() => Number)
  quantityAdjusted: number;

  @ApiProperty({ example: 'Bottle dropped and broken during handling' })
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  referenceNote?: string;
}

export class StockTransferDto {
  @ApiProperty({ description: 'Destination Store / Branch ID' })
  @IsString()
  @IsNotEmpty()
  toStoreId: string;

  @ApiProperty({ description: 'Medicine ID' })
  @IsString()
  @IsNotEmpty()
  medicineId: string;

  @ApiProperty({ description: 'Batch ID' })
  @IsString()
  @IsNotEmpty()
  batchId: string;

  @ApiProperty({ example: 20, description: 'Quantity to transfer' })
  @IsInt()
  @Type(() => Number)
  quantity: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string;
}
