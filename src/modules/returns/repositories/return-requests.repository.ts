import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';

export type ReturnRequestStatus =
  | 'initiated'
  | 'pickup_scheduled'
  | 'picked_up'
  | 'refunded_to_pg'
  | 'payout_sent'
  | 'replacement_ordered'
  | 'completed'
  | 'rejected';

export interface ReturnRequest {
  id: string;
  gift_order_id: string;
  status: ReturnRequestStatus;
  reason: string | null;
  choice: string;
  metadata: any;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class ReturnRequestsRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async create(data: {
    gift_order_id: string;
    status?: ReturnRequestStatus;
    reason?: string | null;
    choice: string;
    metadata?: any;
  }): Promise<ReturnRequest> {
    const { data: result, error } = await this.databaseService.client
      .from('return_requests')
      .insert({
        ...data,
        status: data.status || 'initiated',
      })
      .select()
      .single();

    if (error || !result) {
      throw new Error(`Failed to create return request: ${error?.message}`);
    }

    return result as ReturnRequest;
  }

  async findById(id: string): Promise<ReturnRequest | null> {
    const { data, error } = await this.databaseService.client
      .from('return_requests')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      return null;
    }

    return data as ReturnRequest;
  }

  async findByGiftOrderId(giftOrderId: string): Promise<ReturnRequest[]> {
    const { data, error } = await this.databaseService.client
      .from('return_requests')
      .select('*')
      .eq('gift_order_id', giftOrderId);

    if (error) {
      throw new Error(`Failed to fetch return requests: ${error.message}`);
    }

    return (data || []) as ReturnRequest[];
  }

  async update(
    id: string,
    updates: Partial<ReturnRequest>,
  ): Promise<ReturnRequest> {
    const { data, error } = await this.databaseService.client
      .from('return_requests')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to update return request: ${error?.message}`);
    }

    return data as ReturnRequest;
  }
}

