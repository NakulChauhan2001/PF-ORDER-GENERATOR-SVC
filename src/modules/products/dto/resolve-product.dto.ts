import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsUrl, IsOptional, IsDateString } from 'class-validator';

export class ResolveProductDto {
  @ApiProperty({
    description: 'Product URL to resolve',
    example: 'https://www.amazon.in/dp/B08XYZ123',
  })
  @IsUrl()
  @IsString()
  url: string;

  @ApiPropertyOptional({
    description: 'Hint for merchant source',
    example: 'amazon',
  })
  @IsOptional()
  @IsString()
  merchantHint?: string;

  @ApiPropertyOptional({
    description: 'Event date',
    example: '2025-12-25',
  })
  @IsOptional()
  @IsDateString()
  eventDate?: string;

  @ApiPropertyOptional({
    description: 'Desired delivery start date',
    example: '2025-12-23',
  })
  @IsOptional()
  @IsDateString()
  desiredDeliveryStart?: string;

  @ApiPropertyOptional({
    description: 'Desired delivery end date',
    example: '2025-12-24',
  })
  @IsOptional()
  @IsDateString()
  desiredDeliveryEnd?: string;
}

