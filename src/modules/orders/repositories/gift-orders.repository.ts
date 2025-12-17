import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';

export type GiftOrderStatus =
  | 'draft'
  | 'quoted'
  | 'payment_pending'
  | 'paid'
  | 'queued_for_ops'
  | 'placed'
  | 'shipped_to_a'
  | 'delivered_to_a'
  | 'return_portal_ready'
  | 'closed'
  | 'canceled'
  | 'cancel_requested';

export interface GiftOrder {
  id: string;
  order_code: string;
  profile_id: string;
  product_snapshot_id: string;
  shipping_address_id: string;
  event_date: string;
  desired_delivery_start: string;
  desired_delivery_end: string;
  status: GiftOrderStatus;
  quote_amount_cents: number | null;
  quote_currency: string;
  delivered_to_a_at: string | null;
  return_eligible_until: string | null;
  metadata: any;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class GiftOrdersRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async create(data: {
    order_code: string;
    profile_id: string;
    product_snapshot_id: string;
    shipping_address_id: string;
    event_date: string;
    desired_delivery_start: string;
    desired_delivery_end: string;
    status?: GiftOrderStatus;
    quote_amount_cents?: number | null;
    quote_currency?: string;
    metadata?: any;
  }): Promise<GiftOrder> {
    const { data: result, error } = await this.databaseService.client
      .from('gift_orders')
      .insert({
        ...data,
        status: data.status || 'draft',
        quote_currency: data.quote_currency || 'INR',
      })
      .select()
      .single();

    if (error || !result) {
      throw new Error(`Failed to create gift order: ${error?.message}`);
    }

    return result as GiftOrder;
  }

  async findById(id: string): Promise<GiftOrder | null> {
    const { data, error } = await this.databaseService.client
      .from('gift_orders')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      return null;
    }

    return data as GiftOrder;
  }

  async findByOrderCode(orderCode: string): Promise<GiftOrder | null> {
    const { data, error } = await this.databaseService.client
      .from('gift_orders')
      .select('*')
      .eq('order_code', orderCode)
      .single();

    if (error || !data) {
      return null;
    }

    return data as GiftOrder;
  }

  async findByProfileId(profileId: string): Promise<GiftOrder[]> {
    const { data, error } = await this.databaseService.client
      .from('gift_orders')
      .select('*')
      .eq('profile_id', profileId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch gift orders: ${error.message}`);
    }

    return (data || []) as GiftOrder[];
  }

  async update(
    id: string,
    updates: Partial<GiftOrder>,
  ): Promise<GiftOrder> {
    const { data, error } = await this.databaseService.client
      .from('gift_orders')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error || !data) {
      throw new Error(`Failed to update gift order: ${error?.message}`);
    }

    return data as GiftOrder;
  }

  async checkOrderCodeExists(orderCode: string): Promise<boolean> {
    const { data, error } = await this.databaseService.client
      .from('gift_orders')
      .select('id')
      .eq('order_code', orderCode)
      .limit(1)
      .single();

    return !error && !!data;
  }
}

