import {
    Injectable,
    ExecutionContext,
    UnauthorizedException,
    ForbiddenException,
    CanActivate,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../../common/decorators';
import { AuthenticatedUser } from '../../types';

// ─── What a Guard is ─────────────────────────────────────────────────────────
// A Guard implements CanActivate.
// canActivate() returns true = allow the request through.
// canActivate() returns false (or throws) = block with 403/401.
// Guards run AFTER middleware but BEFORE your controller.

// ─── JwtAuthGuard ─────────────────────────────────────────────────────────────
// Extends Passport's built-in guard which calls JwtStrategy.validate() for you.
// Attach it with @UseGuards(JwtAuthGuard) on a controller or route.
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
    constructor(private reflector: Reflector) {
        super();
    }

    canActivate(context: ExecutionContext) {
        // Check if the route is marked @Public() — skip auth if so
        const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
            context.getHandler(), // check the method first
            context.getClass(),   // then the controller class
        ]);

        if (isPublic) return true;

        // Otherwise delegate to passport — it runs JwtStrategy.validate()
        return super.canActivate(context);
    }

    // Override handleRequest to give a cleaner error message
    handleRequest<TUser = AuthenticatedUser>(
        err: Error | null,
        user: TUser | false,
    ): TUser {
        if (err || !user) {
            throw new UnauthorizedException(
                'You must be logged in to access this resource',
            );
        }
        return user;
    }
}

// ─── IsVerifiedGuard ──────────────────────────────────────────────────────────
// Use AFTER JwtAuthGuard. Ensures the user has verified their email.
// Stack both guards: @UseGuards(JwtAuthGuard, IsVerifiedGuard)
@Injectable()
export class IsVerifiedGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
        const request = context.switchToHttp().getRequest<{
            user: AuthenticatedUser;
        }>();

        // JwtAuthGuard already ran and attached req.user
        if (!request.user?.isVerified) {
            throw new ForbiddenException(
                'Please verify your email address before accessing this resource',
            );
        }

        return true;
    }
}