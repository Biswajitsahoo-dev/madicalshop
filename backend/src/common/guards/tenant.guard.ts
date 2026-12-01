import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtPayload, IS_PUBLIC_KEY } from '../decorators';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: JwtPayload; headers: Record<string, string>; query: Record<string, string>; params: Record<string, string> }>();
    const user = request.user;

    if (!user || !user.tenantId) {
      throw new ForbiddenException('Tenant context missing from authentication session');
    }

    // Check if client is trying to access another tenant explicitly in query or params
    const requestedTenantId = request.params?.tenantId || request.query?.tenantId || request.headers?.['x-tenant-id'];
    if (requestedTenantId && requestedTenantId !== user.tenantId) {
      throw new ForbiddenException('Cross-tenant data access strictly prohibited');
    }

    return true;
  }
}

