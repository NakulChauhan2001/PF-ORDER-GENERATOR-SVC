import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class OpsKeyGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const opsKey = request.headers['x-ops-key'] as string;
    const expectedKey = this.configService.get<string>('OPS_API_KEY');

    if (!expectedKey) {
      throw new Error('OPS_API_KEY must be set in environment');
    }

    if (!opsKey || opsKey !== expectedKey) {
      throw new UnauthorizedException('Invalid or missing ops API key');
    }

    return true;
  }
}

