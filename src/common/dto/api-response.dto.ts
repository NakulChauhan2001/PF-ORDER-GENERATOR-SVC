import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApiResponseDto<T> {
  @ApiProperty()
  data: T;

  @ApiPropertyOptional()
  meta?: Record<string, any>;
}

export class ApiErrorDto {
  @ApiProperty()
  error: {
    code: string;
    message: string;
    details?: any;
  };
}

