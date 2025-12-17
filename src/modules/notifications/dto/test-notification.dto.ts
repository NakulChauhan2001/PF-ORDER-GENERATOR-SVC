import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEmail } from 'class-validator';

export class TestNotificationDto {
  @ApiProperty({
    description: 'Recipient email',
    example: 'test@example.com',
  })
  @IsEmail()
  @IsString()
  recipient_email: string;

  @ApiProperty({
    description: 'Test message',
    example: 'This is a test notification',
  })
  @IsString()
  message: string;
}

