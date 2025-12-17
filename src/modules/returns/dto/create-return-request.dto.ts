import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsEnum,
  IsOptional,
} from 'class-validator';

export class CreateReturnRequestDto {
  @ApiProperty({
    description: 'Return choice',
    enum: ['return', 'replace', 'keep'],
    example: 'return',
  })
  @IsEnum(['return', 'replace', 'keep'])
  @IsString()
  choice: 'return' | 'replace' | 'keep';

  @ApiPropertyOptional({
    description: 'Return reason',
    example: 'Product damaged',
  })
  @IsOptional()
  @IsString()
  reason?: string;
}

