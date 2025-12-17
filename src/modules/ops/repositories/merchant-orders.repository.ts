import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';

export interface MerchantOrder {
  id: string;
  gift_order_id: string;
  merchant_order_id: string;
  tracking_id: string | null;
  tracking_url: string | null;
  status: string | null;
  metadata: any;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class MerchantOrdersRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async create(data: {
    gift_order_id: string;
    merchant_order_id: string;
    tracking_id?: string | null;
    tracking_url?: string | null;
    status?: string | null;
    metadata?: any;
  }): Promise<MerchantOrder> {
    const { data: result, error } = await this.databaseService.client
      .from('merchant_orders')
      .insert(data)
      .select()
      .single();

    if (error || !result) {
      throw new Error(`Failed to create merchant order: ${error?.message}`);
    }

    return result as MerchantOrder;
  }

  async findByGiftOrderId(giftOrderId: string): Promise<MerchantOrder[]> {
    const { data, error } = await this.databaseService.client
      .from('merchant_orders')
      .select('*')
      .eq('gift_order_id', giftOrderId);

    if (error) {
      throw new Error(`Failed to fetch merchant orders: ${error.message}`);
    }

    return (data || []) as MerchantOrder[];
  }
}

