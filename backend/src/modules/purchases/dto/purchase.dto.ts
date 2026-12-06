import {
  IsArray,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod, PaymentStatus } from '@prisma/client';
import { Type } from 'class-transformer';

export class PurchaseItemDto {
  @ApiProperty({ description: 'Medicine ID' })
  @IsString()
  @IsNotEmpty()
  medicineId: string;

  @ApiProperty({ example: 'AUG-2026-X1', description: 'Batch number' })
  @IsString()
  @IsNotEmpty()
  batchNumber: string;

  @ApiProperty({ example: '2028-06-30', description: 'Expiry date (YYYY-MM-DD)' })
  @IsDateString()
  expiryDate: string;

  @ApiPropertyOptional({ example: '2026-01-15' })
  @IsDateString()
  @IsOptional()
  manufacturingDate?: string;

  @ApiProperty({ example: 100, description: 'Purchased quantity' })
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  quantity: number;

  @ApiPropertyOptional({ example: 5, description: 'Free sample or scheme units' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  freeQuantity?: number = 0;

  @ApiProperty({ example: 145.5, description: 'Purchase price per unit (excluding tax)' })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  purchasePrice: number;

  @ApiProperty({ example: 205.0, description: 'Maximum Retail Price (MRP)' })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  mrp: number;

  @ApiPropertyOptional({ example: 195.0, description: 'Selling price (defaults to MRP)' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  sellingPrice?: number;

  @ApiPropertyOptional({ example: 5.0, description: 'Trade discount percentage' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  discountPercent?: number = 0;

  @ApiProperty({ example: 12.0, description: 'GST rate (0, 5, 12, 18)' })
  @IsNumber()
  @Type(() => Number)
  gstRate: number;
}

export class CreatePurchaseDto {
  @ApiPropertyOptional({ description: 'Supplier ID (optional for direct/manual stock entry)' })
  @IsString()
  @IsOptional()
  supplierId?: string;

  @ApiPropertyOptional({ description: 'Optional manual supplier name if supplierId is not selected' })
  @IsString()
  @IsOptional()
  supplierName?: string;

  @ApiPropertyOptional({ example: 'INV-2026-8891', description: 'Supplier tax invoice number (auto-generated if omitted)' })
  @IsString()
  @IsOptional()
  invoiceNumber?: string;

  @ApiProperty({ example: '2026-11-15', description: 'Supplier invoice date' })
  @IsDateString()
  invoiceDate: string;

  @ApiPropertyOptional({ example: 0.0 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  discountAmount?: number = 0;

  @ApiPropertyOptional({ example: 0.0, description: 'Amount paid immediately' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  paidAmount?: number = 0;

  @ApiPropertyOptional({ enum: PaymentMethod, default: PaymentMethod.BANK_TRANSFER })
  @IsEnum(PaymentMethod)
  @IsOptional()
  paymentMethod?: PaymentMethod = PaymentMethod.BANK_TRANSFER;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiProperty({ type: [PurchaseItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PurchaseItemDto)
  items: PurchaseItemDto[];
}
