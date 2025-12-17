import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsUUID, IsEmail, IsOptional } from 'class-validator';

export class CreateRecipientInviteDto {
  @ApiProperty({
    description: 'Gift order ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  @IsString()
  gift_order_id: string;

  @ApiProperty({
    description: 'Recipient email',
    example: 'recipient@example.com',
  })
  @IsEmail()
  @IsString()
  recipient_email: string;

  @ApiPropertyOptional({
    description: 'Recipient name',
    example: 'John Doe',
  })
  @IsOptional()
  @IsString()
  recipient_name?: string;
}

