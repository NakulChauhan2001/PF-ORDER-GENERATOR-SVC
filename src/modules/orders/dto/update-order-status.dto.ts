import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsDateString,
  IsOptional,
} from 'class-validator';
import { GiftOrderStatus } from '../repositories/gift-orders.repository';

export class UpdateOrderStatusDto {
  @ApiProperty({
    description: 'New status',
    enum: [
      'draft',
      'quoted',
      'payment_pending',
      'paid',
      'queued_for_ops',
      'placed',
      'shipped_to_a',
      'delivered_to_a',
      'return_portal_ready',
      'closed',
      'canceled',
      'cancel_requested',
    ],
    example: 'delivered_to_a',
  })
  @IsEnum([
    'draft',
    'quoted',
    'payment_pending',
    'paid',
    'queued_for_ops',
    'placed',
    'shipped_to_a',
    'delivered_to_a',
    'return_portal_ready',
    'closed',
    'canceled',
    'cancel_requested',
  ])
  status: GiftOrderStatus;

  @ApiPropertyOptional({
    description: 'Delivery timestamp (required when status is delivered_to_a)',
    example: '2025-12-24T10:00:00Z',
  })
  @IsOptional()
  @IsDateString()
  delivered_to_a_at?: string;
}

