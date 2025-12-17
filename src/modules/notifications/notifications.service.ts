import { Injectable } from '@nestjs/common';
import { NotificationLogsRepository } from './repositories/notification-logs.repository';

export interface LogNotificationDto {
  recipient_email: string;
  recipient_phone?: string | null;
  notification_type: string;
  channel: string;
  metadata?: any;
}

@Injectable()
export class NotificationsService {
  constructor(
    private readonly notificationLogsRepository: NotificationLogsRepository,
  ) {}

  async logNotification(dto: LogNotificationDto): Promise<void> {
    // Stub implementation - just log to database
    // In production, this would integrate with email/SMS providers
    await this.notificationLogsRepository.create({
      recipient_email: dto.recipient_email,
      recipient_phone: dto.recipient_phone || null,
      notification_type: dto.notification_type,
      channel: dto.channel,
      status: 'logged', // Stub - not actually sent
      metadata: dto.metadata || {},
    });
  }

  async sendTestNotification(dto: {
    recipient_email: string;
    message: string;
  }): Promise<void> {
    // Stub implementation
    await this.logNotification({
      recipient_email: dto.recipient_email,
      notification_type: 'test',
      channel: 'email',
      metadata: { message: dto.message },
    });
  }
}

