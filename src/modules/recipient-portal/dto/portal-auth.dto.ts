import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class PortalAuthDto {
  @ApiProperty({
    description: 'Magic token from invite',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  magic_token: string;
}

