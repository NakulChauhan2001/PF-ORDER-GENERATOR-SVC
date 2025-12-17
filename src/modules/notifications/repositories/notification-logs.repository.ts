import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';

export interface NotificationLog {
  id: string;
  recipient_email: string;
  recipient_phone: string | null;
  notification_type: string;
  channel: string;
  status: string;
  external_id: string | null;
  metadata: any;
  sent_at: string | null;
  created_at: string;
}

@Injectable()
export class NotificationLogsRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async create(data: {
    recipient_email: string;
    recipient_phone?: string | null;
    notification_type: string;
    channel: string;
    status?: string;
    external_id?: string | null;
    metadata?: any;
  }): Promise<NotificationLog> {
    const { data: result, error } = await this.databaseService.client
      .from('notification_logs')
      .insert({
        ...data,
        status: data.status || 'pending',
      })
      .select()
      .single();

    if (error || !result) {
      throw new Error(`Failed to create notification log: ${error?.message}`);
    }

    return result as NotificationLog;
  }
}

