import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { SupabaseJwtGuard } from './guards/supabase-jwt.guard';
import { DatabaseModule } from '../database/database.module';

@Module({
  imports: [ConfigModule, DatabaseModule],
  providers: [AuthService, SupabaseJwtGuard],
  controllers: [AuthController],
  exports: [AuthService, SupabaseJwtGuard],
})
export class AuthModule {}

