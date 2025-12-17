import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { TestNotificationDto } from './dto/test-notification.dto';
import { ApiResponseDto, ApiErrorDto } from '../../common/dto/api-response.dto';

@ApiTags('Notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('test')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Send test notification (dev/internal)',
    description: 'Stub implementation - logs notification only',
  })
  @ApiResponse({
    status: 200,
    description: 'Test notification logged',
  })
  @ApiResponse({ status: 400, description: 'Bad request', type: ApiErrorDto })
  async sendTestNotification(
    @Body() dto: TestNotificationDto,
  ): Promise<ApiResponseDto<{ message: string }>> {
    await this.notificationsService.sendTestNotification(dto);
    return { data: { message: 'Test notification logged' } };
  }
}

