import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReturnType, ReturnItemCondition, PaymentMethod } from '@prisma/client';
import { Type } from 'class-transformer';

export class ReturnItemDto {
  @ApiProperty({ description: 'Medicine ID' })
  @IsString()
  @IsNotEmpty()
  medicineId: string;

  @ApiProperty({ description: 'Batch ID' })
  @IsString()
  @IsNotEmpty()
  batchId: string;

  @ApiPropertyOptional({ description: 'Original Sale Item ID if sales return' })
  @IsString()
  @IsOptional()
  saleItemId?: string;

  @ApiProperty({ example: 1, description: 'Quantity returned' })
  @IsInt()
  @Min(1)
  @Type(() => Number)
  quantity: number;

  @ApiProperty({ example: 195.0, description: 'Unit refund rate' })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  unitPrice: number;

  @ApiProperty({ example: 'Customer purchased wrong dosage', description: 'Reason for returning item' })
  @IsString()
  @IsNotEmpty()
  returnReason: string;

  @ApiProperty({ enum: ReturnItemCondition, default: ReturnItemCondition.RESTOCKABLE })
  @IsEnum(ReturnItemCondition)
  @IsOptional()
  condition?: ReturnItemCondition = ReturnItemCondition.RESTOCKABLE;
}

export class CreateReturnDto {
  @ApiProperty({ enum: ReturnType, example: ReturnType.CUSTOMER_SALE_RETURN })
  @IsEnum(ReturnType)
  returnType: ReturnType;

  @ApiPropertyOptional({ description: 'Original Sale ID (for customer sale returns)' })
  @IsString()
  @IsOptional()
  saleId?: string;

  @ApiPropertyOptional({ description: 'Original Purchase ID (for supplier purchase returns)' })
  @IsString()
  @IsOptional()
  purchaseId?: string;

  @ApiPropertyOptional({ description: 'Customer ID' })
  @IsString()
  @IsOptional()
  customerId?: string;

  @ApiPropertyOptional({ description: 'Supplier ID' })
  @IsString()
  @IsOptional()
  supplierId?: string;

  @ApiProperty({ example: 'Customer change of mind or prescription change' })
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiPropertyOptional({ enum: PaymentMethod, default: PaymentMethod.CASH })
  @IsEnum(PaymentMethod)
  @IsOptional()
  refundMethod?: PaymentMethod = PaymentMethod.CASH;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiProperty({ type: [ReturnItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReturnItemDto)
  items: ReturnItemDto[];
}
