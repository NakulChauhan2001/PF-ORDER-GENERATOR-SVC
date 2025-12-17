import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../database/database.service';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export interface Profile {
  id: string;
  supabase_user_id: string;
  email: string;
  full_name?: string;
  phone?: string;
  created_at: string;
  updated_at: string;
}

@Injectable()
export class AuthService {
  private supabaseAdmin: SupabaseClient;

  constructor(
    private readonly configService: ConfigService,
    private readonly databaseService: DatabaseService,
  ) {
    const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
    const supabaseServiceKey = this.configService.get<string>(
      'SUPABASE_SERVICE_KEY',
    );

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('SUPABASE_URL and SUPABASE_SERVICE_KEY must be set');
    }

    this.supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
  }

  async verifyJwt(token: string): Promise<{ userId: string; email: string }> {
    const jwtSecret = this.configService.get<string>('SUPABASE_JWT_SECRET');

    if (!jwtSecret) {
      throw new Error('SUPABASE_JWT_SECRET must be set');
    }

    // Verify JWT using Supabase admin client
    const {
      data: { user },
      error,
    } = await this.supabaseAdmin.auth.getUser(token);

    if (error || !user) {
      throw new UnauthorizedException('Invalid or expired token');
    }

    return {
      userId: user.id,
      email: user.email || '',
    };
  }

  async getProfileBySupabaseUserId(
    supabaseUserId: string,
  ): Promise<Profile | null> {
    const { data, error } = await this.databaseService.client
      .from('profiles')
      .select('*')
      .eq('supabase_user_id', supabaseUserId)
      .single();

    if (error || !data) {
      return null;
    }

    return data as Profile;
  }

  async getOrCreateProfile(
    supabaseUserId: string,
    email: string,
  ): Promise<Profile> {
    let profile = await this.getProfileBySupabaseUserId(supabaseUserId);

    if (!profile) {
      const { data, error } = await this.databaseService.client
        .from('profiles')
        .insert({
          supabase_user_id: supabaseUserId,
          email,
        })
        .select()
        .single();

      if (error || !data) {
        throw new Error(`Failed to create profile: ${error?.message}`);
      }

      profile = data as Profile;
    }

    return profile;
  }

  async signUp(email: string, password: string, fullName?: string) {
    const { data, error } = await this.supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm email for testing
      user_metadata: {
        full_name: fullName,
      },
    });

    if (error) {
      throw new BadRequestException(`Sign up failed: ${error.message}`);
    }

    if (!data.user) {
      throw new BadRequestException('Failed to create user');
    }

    // Create profile
    const profile = await this.getOrCreateProfile(data.user.id, email);

    // Get session token
    const { data: sessionData, error: sessionError } =
      await this.supabaseAdmin.auth.signInWithPassword({
        email,
        password,
      });

    if (sessionError || !sessionData.session) {
      throw new BadRequestException('Failed to create session');
    }

    return {
      access_token: sessionData.session.access_token,
      user: {
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
      },
    };
  }

  async signIn(email: string, password: string) {
    const { data, error } = await this.supabaseAdmin.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.session || !data.user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Get or create profile
    const profile = await this.getOrCreateProfile(
      data.user.id,
      data.user.email || email,
    );

    return {
      access_token: data.session.access_token,
      user: {
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
      },
    };
  }
}
