import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsUUID, IsOptional } from 'class-validator';

export class CreateMerchantOrderDto {
  @ApiProperty({
    description: 'Gift order ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsString()
  giftOrderId: string;

  @ApiProperty({
    description: 'Merchant order ID',
    example: 'MERCHANT-12345',
  })
  @IsString()
  merchantOrderId: string;

  @ApiPropertyOptional({
    description: 'Tracking ID',
    example: 'TRACK123456',
  })
  @IsOptional()
  @IsString()
  trackingId?: string;

  @ApiPropertyOptional({
    description: 'Tracking URL',
    example: 'https://tracking.example.com/TRACK123456',
  })
  @IsOptional()
  @IsString()
  trackingUrl?: string;
}

