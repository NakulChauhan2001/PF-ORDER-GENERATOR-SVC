import { Injectable, Inject } from '@nestjs/common';
import { SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class DatabaseService {
  constructor(
    @Inject('SUPABASE_CLIENT')
    public readonly client: SupabaseClient,
  ) {}
}

