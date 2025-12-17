import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class MeResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  email: string;

  @ApiPropertyOptional()
  full_name?: string;

  @ApiPropertyOptional()
  phone?: string;

  @ApiProperty()
  created_at: string;

  @ApiProperty()
  updated_at: string;
}

