import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateStoreDto {
  @ApiProperty({ example: 'MediCare Pharmacy - Indiranagar', description: 'Store name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'BLR-IND-01', description: 'Unique branch code' })
  @IsString()
  @IsNotEmpty()
  branchCode: string;

  @ApiProperty({ example: '#458, 100 Feet Road, HAL 2nd Stage' })
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiProperty({ example: 'Bengaluru' })
  @IsString()
  @IsNotEmpty()
  city: string;

  @ApiProperty({ example: 'Karnataka' })
  @IsString()
  @IsNotEmpty()
  state: string;

  @ApiProperty({ example: '560038' })
  @IsString()
  @IsNotEmpty()
  pincode: string;

  @ApiProperty({ example: '+91 80 2525 8899' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiPropertyOptional({ example: 'store.indiranagar@medicare.in' })
  @IsString()
  @IsOptional()
  email?: string;

  @ApiProperty({ example: '29ABCDE1234F1Z5', description: 'Store GSTIN' })
  @IsString()
  @IsNotEmpty()
  gstin: string;

  @ApiProperty({ example: 'KA-B1-20B-184920 / 21B-184921', description: 'Drug License Number (20B/21B)' })
  @IsString()
  @IsNotEmpty()
  dlNumber: string;
}

export class UpdateStoreDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  gstin?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  dlNumber?: string;
}
