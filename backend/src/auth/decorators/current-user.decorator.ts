import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { SanitizedUser } from '../../users/index.js';

export const CurrentUser = createParamDecorator(
  (data: keyof SanitizedUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user: SanitizedUser = request.user;
    return data ? user?.[data] : user;
  },
);
