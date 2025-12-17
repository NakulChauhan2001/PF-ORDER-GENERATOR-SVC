import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';

export interface ProductSnapshot {
  id: string;
  product_url_id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  price_cents: number;
  currency: string;
  return_window_days: number;
  availability_status: string;
  snapshot_data: any;
  created_at: string;
}

@Injectable()
export class ProductSnapshotsRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async create(data: {
    product_url_id: string;
    title: string;
    description?: string | null;
    image_url?: string | null;
    price_cents: number;
    currency?: string;
    return_window_days?: number;
    availability_status?: string;
    snapshot_data?: any;
  }): Promise<ProductSnapshot> {
    const { data: result, error } = await this.databaseService.client
      .from('product_snapshots')
      .insert({
        ...data,
        currency: data.currency || 'INR',
        return_window_days: data.return_window_days || 7,
        availability_status: data.availability_status || 'unknown',
      })
      .select()
      .single();

    if (error || !result) {
      throw new Error(`Failed to create product snapshot: ${error?.message}`);
    }

    return result as ProductSnapshot;
  }

  async findById(id: string): Promise<ProductSnapshot | null> {
    const { data, error } = await this.databaseService.client
      .from('product_snapshots')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      return null;
    }

    return data as ProductSnapshot;
  }

  async findByProductUrlId(
    productUrlId: string,
  ): Promise<ProductSnapshot | null> {
    const { data, error } = await this.databaseService.client
      .from('product_snapshots')
      .select('*')
      .eq('product_url_id', productUrlId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error || !data) {
      return null;
    }

    return data as ProductSnapshot;
  }
}

