import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY, Role } from '../decorators/roles.decorator';

// This guard works WITH JwtAuthGuard.
// JwtAuthGuard ensures the user is logged in.
// RolesGuard then checks if the logged-in user has the right role.
//
// How it works:
// 1. It reads the @Roles() metadata from the route
// 2. It gets the logged-in user from request.user (set by JwtStrategy)
// 3. It checks if user.role is in the required roles list
// 4. If not → 403 Forbidden
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Get the roles required for this route from the @Roles() decorator
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // If no @Roles() decorator, the route is accessible to all logged-in users
    if (!requiredRoles) return true;

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const { user } = context.switchToHttp().getRequest();
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access
    return requiredRoles.includes(user?.role);
  }
}
