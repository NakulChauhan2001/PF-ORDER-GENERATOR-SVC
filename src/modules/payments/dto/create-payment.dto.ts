import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsUUID,
  IsInt,
  Min,
  IsOptional,
  IsBoolean,
  IsObject,
} from 'class-validator';

export class CreatePaymentDto {
  @ApiProperty({
    description: 'Gift order ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsString()
  gift_order_id: string;

  @ApiProperty({
    description: 'Amount in cents',
    example: 50000,
  })
  @IsInt()
  @Min(1)
  amount_cents: number;

  @ApiPropertyOptional({
    description: 'Currency',
    example: 'INR',
    default: 'INR',
  })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty({
    description: 'Payment method',
    example: 'card',
  })
  @IsString()
  payment_method: string;

  @ApiPropertyOptional({
    description: 'External payment ID',
    example: 'pay_123456',
  })
  @IsOptional()
  @IsString()
  external_payment_id?: string;

  @ApiPropertyOptional({
    description: 'Mark payment as captured (MVP stub)',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  markAsCaptured?: boolean;

  @ApiPropertyOptional({
    description: 'Additional metadata',
  })
  @IsOptional()
  @IsObject()
  metadata?: any;
}

