import { SetMetadata } from '@nestjs/common';

// User roles in our app
export enum Role {
  CUSTOMER = 'customer',
  ADMIN = 'admin',
  RESTAURANT_OWNER = 'restaurant_owner',
}

// This is used to mark a route as requiring a specific role.
// Example:
//   @Roles(Role.ADMIN)
//   @UseGuards(JwtAuthGuard, RolesGuard)
//   @Delete('users/:id')
//   deleteUser() { ... }
//
// The RolesGuard (below) reads this metadata and checks the logged-in user's role
export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
