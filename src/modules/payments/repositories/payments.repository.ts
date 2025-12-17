import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';

export interface Payment {
  id: string;
  gift_order_id: string;
  amount_cents: number;
  currency: string;
  payment_method: string;
  status: string;
  external_payment_id: string | null;
  captured_at: string | null;
  refunded_at: string | null;
  metadata: any;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class PaymentsRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async create(data: {
    gift_order_id: string;
    amount_cents: number;
    currency?: string;
    payment_method: string;
    status?: string;
    external_payment_id?: string | null;
    metadata?: any;
  }): Promise<Payment> {
    const { data: result, error } = await this.databaseService.client
      .from('payments')
      .insert({
        ...data,
        currency: data.currency || 'INR',
        status: data.status || 'pending',
      })
      .select()
      .single();

    if (error || !result) {
      throw new Error(`Failed to create payment: ${error?.message}`);
    }

    return result as Payment;
  }

  async update(id: string, updates: Partial<Payment>): Promise<Payment> {
    const { data, error } = await this.databaseService.client
      .from('payments')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to update payment: ${error?.message}`);
    }

    return data as Payment;
  }

  async findByGiftOrderId(giftOrderId: string): Promise<Payment[]> {
    const { data, error } = await this.databaseService.client
      .from('payments')
      .select('*')
      .eq('gift_order_id', giftOrderId);

    if (error) {
      throw new Error(`Failed to fetch payments: ${error.message}`);
    }

    return (data || []) as Payment[];
  }
}

