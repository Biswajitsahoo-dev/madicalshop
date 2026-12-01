import { IsString, IsNotEmpty, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NotificationType } from '@prisma/client';

export class CreateNotificationDto {
  @ApiProperty({ enum: NotificationType, example: NotificationType.LOW_STOCK })
  @IsEnum(NotificationType)
  type: NotificationType;

  @ApiProperty({ example: 'Low Stock Alert' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'Paracetamol 500mg has reached reorder level' })
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiPropertyOptional({ example: '/inventory' })
  @IsString()
  @IsOptional()
  link?: string;

  @ApiPropertyOptional({ example: 'store-uuid' })
  @IsString()
  @IsOptional()
  storeId?: string;

  @ApiPropertyOptional({ example: 'user-uuid' })
  @IsString()
  @IsOptional()
  userId?: string;
}
