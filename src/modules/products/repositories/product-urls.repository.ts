import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';

export interface ProductUrl {
  id: string;
  url: string;
  normalized_url: string;
  merchant_source_id: string | null;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class ProductUrlsRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async findByNormalizedUrl(
    normalizedUrl: string,
  ): Promise<ProductUrl | null> {
    const { data, error } = await this.databaseService.client
      .from('product_urls')
      .select('*')
      .eq('normalized_url', normalizedUrl)
      .single();

    if (error || !data) {
      return null;
    }

    return data as ProductUrl;
  }

  async create(data: {
    url: string;
    normalized_url: string;
    merchant_source_id?: string | null;
  }): Promise<ProductUrl> {
    const { data: result, error } = await this.databaseService.client
      .from('product_urls')
      .insert(data)
      .select()
      .single();

    if (error || !result) {
      throw new Error(`Failed to create product URL: ${error?.message}`);
    }

    return result as ProductUrl;
  }

  async findById(id: string): Promise<ProductUrl | null> {
    const { data, error } = await this.databaseService.client
      .from('product_urls')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      return null;
    }

    return data as ProductUrl;
  }
}

