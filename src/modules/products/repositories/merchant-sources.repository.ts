import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';

export interface MerchantSource {
  id: string;
  name: string;
  display_name: string;
  base_url: string;
  created_at: string;
}

@Injectable()
export class MerchantSourcesRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async findByBaseUrl(baseUrl: string): Promise<MerchantSource | null> {
    const { data, error } = await this.databaseService.client
      .from('merchant_sources')
      .select('*')
      .ilike('base_url', `%${baseUrl}%`)
      .single();

    if (error || !data) {
      return null;
    }

    return data as MerchantSource;
  }

  async findByName(name: string): Promise<MerchantSource | null> {
    const { data, error } = await this.databaseService.client
      .from('merchant_sources')
      .select('*')
      .eq('name', name)
      .single();

    if (error || !data) {
      return null;
    }

    return data as MerchantSource;
  }
}

