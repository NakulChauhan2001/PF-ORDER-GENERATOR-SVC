import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString } from 'class-validator';
import { ReturnRequestStatus } from '../repositories/return-requests.repository';

export class UpdateReturnStatusDto {
  @ApiProperty({
    description: 'New status',
    enum: [
      'initiated',
      'pickup_scheduled',
      'picked_up',
      'refunded_to_pg',
      'payout_sent',
      'replacement_ordered',
      'completed',
      'rejected',
    ],
    example: 'pickup_scheduled',
  })
  @IsEnum([
    'initiated',
    'pickup_scheduled',
    'picked_up',
    'refunded_to_pg',
    'payout_sent',
    'replacement_ordered',
    'completed',
    'rejected',
  ])
  @IsString()
  status: ReturnRequestStatus;
}

