import { IsString, IsEmail, IsNotEmpty, IsOptional, MinLength, IsEnum, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { UserRoleType } from '@prisma/client';

export class CreateUserDto {
  @ApiProperty({ example: 'Priya Sharma' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'priya@pharmacy.in' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'SecureP@ss123' })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiPropertyOptional({ example: '+91 9876543210' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiProperty({ enum: UserRoleType, example: UserRoleType.PHARMACIST })
  @IsEnum(UserRoleType)
  role: UserRoleType;

  @ApiPropertyOptional({ example: 'store-uuid-here' })
  @IsString()
  @IsOptional()
  storeId?: string;
}

export class UpdateUserDto extends PartialType(CreateUserDto) {
  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
