import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Profile } from '../auth.service';

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): Profile => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

