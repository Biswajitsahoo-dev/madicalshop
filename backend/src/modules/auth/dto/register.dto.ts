import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'Apollo Meds Pvt Ltd', description: 'Tenant / Business entity name' })
  @IsString()
  @IsNotEmpty()
  tenantName: string;

  @ApiProperty({ example: 'Indiranagar Branch', description: 'Primary store branch name' })
  @IsString()
  @IsNotEmpty()
  storeName: string;

  @ApiProperty({ example: 'BLR-IND-01', description: 'Branch code identifier' })
  @IsString()
  @IsNotEmpty()
  branchCode: string;

  @ApiProperty({ example: 'Dr. Ramesh Gupta', description: 'Administrator full name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'admin@apollomeds.in', description: 'Administrator email' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'SecurePassword@123', description: 'Password (min 8 characters)' })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiPropertyOptional({ example: '+91 98450 12345' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ example: '29ABCDE1234F1Z5', description: 'GSTIN of the primary store' })
  @IsString()
  @IsOptional()
  gstin?: string;

  @ApiPropertyOptional({ example: 'KA-B1-20B-184920 / 21B-184921', description: 'Drug License Number (20B/21B)' })
  @IsString()
  @IsOptional()
  dlNumber?: string;
}
