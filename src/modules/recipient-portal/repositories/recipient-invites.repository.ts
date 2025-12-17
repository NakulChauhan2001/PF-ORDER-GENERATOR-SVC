import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../../database/database.service';

export interface RecipientInvite {
  id: string;
  gift_order_id: string;
  recipient_email: string;
  recipient_name: string | null;
  magic_token_hash: string;
  expires_at: string;
  used_at: string | null;
  created_at: string;
}

@Injectable()
export class RecipientInvitesRepository {
  constructor(private readonly databaseService: DatabaseService) {}

  async create(data: {
    gift_order_id: string;
    recipient_email: string;
    recipient_name?: string | null;
    magic_token_hash: string;
    expires_at: string;
  }): Promise<RecipientInvite> {
    const { data: result, error } = await this.databaseService.client
      .from('recipient_invites')
      .insert(data)
      .select()
      .single();

    if (error || !result) {
      throw new Error(`Failed to create recipient invite: ${error?.message}`);
    }

    return result as RecipientInvite;
  }

  async findByMagicTokenHash(
    magicTokenHash: string,
  ): Promise<RecipientInvite | null> {
    const { data, error } = await this.databaseService.client
      .from('recipient_invites')
      .select('*')
      .eq('magic_token_hash', magicTokenHash)
      .single();

    if (error || !data) {
      return null;
    }

    return data as RecipientInvite;
  }

  async markAsUsed(id: string): Promise<void> {
    const { error } = await this.databaseService.client
      .from('recipient_invites')
      .update({ used_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      throw new Error(`Failed to mark invite as used: ${error.message}`);
    }
  }
}

