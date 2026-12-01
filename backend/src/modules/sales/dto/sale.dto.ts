import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod } from '@prisma/client';
import { Type } from 'class-transformer';

export class SaleItemDto {
  @ApiProperty({ description: 'Medicine ID' })
  @IsString()
  @IsNotEmpty()
  medicineId: string;

  @ApiProperty({ description: 'Batch ID selected for dispensing (FEFO)' })
  @IsString()
  @IsNotEmpty()
  batchId: string;

  @ApiProperty({ example: 2, description: 'Quantity sold' })
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  quantity: number;

  @ApiProperty({ example: 195.0, description: 'Agreed unit selling price' })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  unitPrice: number;

  @ApiPropertyOptional({ example: 0.0, description: 'Item level discount percentage' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  discountPercent?: number = 0;
}

export class CreateSaleDto {
  @ApiPropertyOptional({ description: 'Customer ID (optional for walk-in retail cash sales)' })
  @IsString()
  @IsOptional()
  customerId?: string;

  @ApiPropertyOptional({ example: 'Suresh Raina', description: 'Patient / Customer name if walk-in' })
  @IsString()
  @IsOptional()
  patientName?: string;

  @ApiPropertyOptional({ example: 'Dr. V. K. Murthy', description: 'Doctor Name (mandatory for Schedule H/H1)' })
  @IsString()
  @IsOptional()
  doctorName?: string;

  @ApiPropertyOptional({ example: 'KMC-48291', description: 'Medical Council Reg No of prescribing doctor' })
  @IsString()
  @IsOptional()
  doctorRegNumber?: string;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.UPI })
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @ApiPropertyOptional({ example: 0.0, description: 'Overall bill flat discount' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  discountAmount?: number = 0;

  @ApiProperty({ example: 390.0, description: 'Tendered amount received from customer' })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  paidAmount: number;

  @ApiPropertyOptional({ example: 'UPI-REF-998822' })
  @IsString()
  @IsOptional()
  transactionReference?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiProperty({ type: [SaleItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaleItemDto)
  items: SaleItemDto[];
}
