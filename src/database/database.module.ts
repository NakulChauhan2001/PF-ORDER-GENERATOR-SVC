import { Module, Global } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { DatabaseService } from './database.service';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: 'SUPABASE_CLIENT',
      useFactory: (configService: ConfigService): SupabaseClient => {
        const supabaseUrl = configService.get<string>('SUPABASE_URL');
        const supabaseServiceKey = configService.get<string>(
          'SUPABASE_SERVICE_KEY',
        );

        if (!supabaseUrl || !supabaseServiceKey) {
          throw new Error(
            'SUPABASE_URL and SUPABASE_SERVICE_KEY must be set',
          );
        }

        return createClient(supabaseUrl, supabaseServiceKey);
      },
      inject: [ConfigService],
    },
    DatabaseService,
  ],
  exports: ['SUPABASE_CLIENT', DatabaseService],
})
export class DatabaseModule {}

