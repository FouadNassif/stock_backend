import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { AuthenticatedUser } from '../../types';

// ─── What Decorators Are ──────────────────────────────────────────────────────
// Decorators are just functions that wrap classes, methods, or parameters.
// NestJS uses them heavily to attach metadata that Modules, Guards, and Pipes
// then read at runtime.

// ─── @CurrentUser() ───────────────────────────────────────────────────────────
// A PARAMETER decorator. Use it in controller methods to extract req.user
// that JwtAuthGuard attached after validating the JWT.
//
// Usage:
//   @Get('me')
//   @UseGuards(JwtAuthGuard)
//   getMe(@CurrentUser() user: AuthenticatedUser) {
//     return user;
//   }
//
// You can also grab a single field:
//   getMe(@CurrentUser('email') email: string) { ... }
export const CurrentUser = createParamDecorator(
  (field: keyof AuthenticatedUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<{ user: AuthenticatedUser }>();
    const user = request.user;

    // If a field is requested (e.g. @CurrentUser('email')), return just that
    return field ? user?.[field] : user;
  },
);

// ─── @Public() ────────────────────────────────────────────────────────────────
// A CLASS or METHOD decorator. Marks a route as public so JwtAuthGuard skips it.
// The guard reads this metadata via Reflector.
//
// Usage:
//   @Public()
//   @Post('signup')
//   signup(@Body() dto: SignupDto) { ... }
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

// ─── @Roles() ─────────────────────────────────────────────────────────────────
// Optional — useful when you add role-based access later.
// Works exactly like @Public() but carries a list of roles.
//
// Usage with a RolesGuard:
//   @Roles('admin')
//   @Get('admin-only')
//   adminRoute() { ... }
export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);