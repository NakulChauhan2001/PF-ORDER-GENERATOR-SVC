import { Injectable, ForbiddenException } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';

export interface Address {
  id: string;
  profile_id: string;
  label: string | null;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class AddressesRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async findById(id: string): Promise<Address | null> {
    const { data, error } = await this.databaseService.client
      .from('addresses')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      return null;
    }

    return data as Address;
  }

  async verifyOwnership(addressId: string, profileId: string): Promise<boolean> {
    const address = await this.findById(addressId);
    if (!address) {
      return false;
    }
    if (address.profile_id !== profileId) {
      throw new ForbiddenException('Address does not belong to user');
    }
    return true;
  }
}

