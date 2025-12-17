import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { LoggerService } from '../logger/logger.service';

@Injectable()
export class LoggingMiddleware implements NestMiddleware {
  constructor(private readonly logger: LoggerService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const { method, originalUrl, ip } = req;
    const correlationId = req.headers['x-request-id'] as string;
    const startTime = Date.now();

    this.logger.log(
      `Incoming request: ${method} ${originalUrl}`,
      'HTTP',
      { correlationId, ip },
    );

    res.on('finish', () => {
      const { statusCode } = res;
      const duration = Date.now() - startTime;

      this.logger.log(
        `Request completed: ${method} ${originalUrl} ${statusCode}`,
        'HTTP',
        { correlationId, statusCode, duration },
      );
    });

    next();
  }
}

