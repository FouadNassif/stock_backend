import {
    Controller,
    Post,
    Get,
    Body,
    HttpCode,
    HttpStatus,
    UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import {
    SignupDto,
    LoginDto,
    VerifyEmailDto,
    ResendVerificationDto,
    RefreshTokenDto,
} from './dto/auth.dto';
import { Public, CurrentUser } from '../common/decorators';
import { JwtAuthGuard, IsVerifiedGuard } from '../common/guards/jwt-auth.guard';
import type { AuthenticatedUser } from '../types';

// ─── What a Controller Is ─────────────────────────────────────────────────────
// The controller is the "front door" — it defines URL routes and HTTP methods.
// It should be THIN. Parse the request, call the service, return the result.
// NO business logic here. All logic lives in AuthService.

@Controller('auth') // all routes in this controller are prefixed with /auth
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    // POST /auth/signup
    // @Public() means JwtAuthGuard skips this route (no token needed to sign up)
    @Public()
    @Post('signup')
    @HttpCode(HttpStatus.CREATED) // 201 instead of the default 200
    signup(@Body() dto: SignupDto) {
        // @Body() runs the ValidationPipe — it validates dto against SignupDto's decorators
        return this.authService.signup(dto);
    }

    // POST /auth/verify-email
    @Public()
    @Post('verify-email')
    @HttpCode(HttpStatus.OK)
    verifyEmail(@Body() dto: VerifyEmailDto) {
        return this.authService.verifyEmail(dto);
    }

    // POST /auth/login
    @Public()
    @Post('login')
    @HttpCode(HttpStatus.OK)
    login(@Body() dto: LoginDto) {
        return this.authService.login(dto);
    }

    // POST /auth/resend-verification
    @Public()
    @Post('resend-verification')
    @HttpCode(HttpStatus.OK)
    resendVerification(@Body() dto: ResendVerificationDto) {
        return this.authService.resendVerification(dto);
    }

    // GET /auth/me  — requires a valid JWT + verified email
    // @UseGuards stacks guards — they run LEFT to RIGHT
    @UseGuards(JwtAuthGuard, IsVerifiedGuard)
    @Get('user-data')
    getMe(@CurrentUser() user: AuthenticatedUser) {
        // @CurrentUser() extracts req.user that JwtAuthGuard attached
        return user;
    }

    // GET /auth/me/email  — extract just one field from the user
    @UseGuards(JwtAuthGuard)
    @Get('me/email')
    getMyEmail(@CurrentUser('email') email: string) {
        return { email };
    }
}