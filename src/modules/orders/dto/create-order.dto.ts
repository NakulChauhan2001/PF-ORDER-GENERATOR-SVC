import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsUUID,
  IsDateString,
  IsNotEmpty,
} from 'class-validator';

export class CreateOrderDto {
  @ApiProperty({
    description: 'Product snapshot ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  product_snapshot_id: string;

  @ApiProperty({
    description: 'Shipping address ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsNotEmpty()
  shipping_address_id: string;

  @ApiProperty({
    description: 'Event date',
    example: '2025-12-25',
  })
  @IsDateString()
  @IsNotEmpty()
  event_date: string;

  @ApiProperty({
    description: 'Desired delivery start date',
    example: '2025-12-23',
  })
  @IsDateString()
  @IsNotEmpty()
  desired_delivery_start: string;

  @ApiProperty({
    description: 'Desired delivery end date',
    example: '2025-12-24',
  })
  @IsDateString()
  @IsNotEmpty()
  desired_delivery_end: string;
}

