import {
    Injectable,
    ConflictException,
    UnauthorizedException,
    BadRequestException,
    NotFoundException,
    InternalServerErrorException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { randomInt } from 'crypto'; // Node built-in — cryptographically safe

import { User, UserDocument } from '../users/schemas/user.schema';
import {
    SignupDto,
    LoginDto,
    VerifyEmailDto,
    ResendVerificationDto,
} from './dto/auth.dto';
import { JwtPayload } from '../types';
import { MailService } from '../mail/mail.service';

// ─── Response Types ───────────────────────────────────────────────────────────
// Always type what your service returns so controllers stay clean.
export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
}

export interface SignupResponse {
    message: string;
    email: string;
}

// ─── Auth Service ─────────────────────────────────────────────────────────────
@Injectable()
export class AuthService {
    private readonly SALT_ROUNDS = 12;
    private readonly CODE_EXPIRY_MINUTES = 15;

    constructor(
        @InjectModel(User.name) private userModel: Model<UserDocument>,
        private jwtService: JwtService,
        private configService: ConfigService,
        private mailService: MailService,
    ) { }

    // ── SIGNUP ──────────────────────────────────────────────────────────────────
    async signup(dto: SignupDto): Promise<SignupResponse> {
        // 1. Check if email is taken
        const existing = await this.userModel.findOne({ email: dto.email }).lean();
        if (existing) {
            throw new ConflictException('An account with this email already exists');
        }

        // 2. Hash the password — NEVER store plaintext
        const hashedPassword = await bcrypt.hash(dto.password, this.SALT_ROUNDS);

        // 3. Generate a 6-digit verification code (000000–999999)
        const code = randomInt(0, 1_000_000).toString().padStart(6, '0');

        // 4. Generate a short-lived JWT that "carries" the code
        //    This token goes in the email link. We verify both the token AND the code.
        const verificationToken = this.jwtService.sign(
            { email: dto.email, purpose: 'email-verification' },
            {
                secret: this.configService.getOrThrow('JWT_VERIFICATION_SECRET'),
                expiresIn: `${this.CODE_EXPIRY_MINUTES}m`,
            },
        );

        const expires = new Date();
        expires.setMinutes(expires.getMinutes() + this.CODE_EXPIRY_MINUTES);

        // 5. Save user — not verified yet
        await this.userModel.create({
            email: dto.email,
            password: hashedPassword,
            isVerified: false,
            verificationCode: await bcrypt.hash(code, 10), // hash the code too
            verificationToken,
            verificationExpires: expires,
        });

        // 6. Send the email (fire-and-forget pattern — don't block the response)
        this.mailService
            .sendVerificationEmail(dto.email, code, verificationToken)
            .catch((err) =>
                console.error('[AuthService] Failed to send verification email:', err),
            );

        return {
            message: 'Account created. Please check your email to verify your account.',
            email: dto.email,
        };
    }

    // ── VERIFY EMAIL ────────────────────────────────────────────────────────────
    async verifyEmail(dto: VerifyEmailDto): Promise<{ message: string }> {
        // 1. Verify the JWT token is valid and not expired
        let payload: { email: string; purpose: string };
        try {
            payload = this.jwtService.verify(dto.token, {
                secret: this.configService.getOrThrow('JWT_VERIFICATION_SECRET'),
            });
        } catch {
            throw new BadRequestException('Verification link is invalid or has expired');
        }

        if (payload.purpose !== 'email-verification') {
            throw new BadRequestException('Invalid token purpose');
        }

        // 2. Find the user
        const user = await this.userModel.findOne({ email: payload.email });
        if (!user) throw new NotFoundException('User not found');
        if (user.isVerified) {
            return { message: 'Email is already verified' };
        }

        // 3. Check the stored token matches (prevents old tokens being reused)
        if (user.verificationToken !== dto.token) {
            throw new BadRequestException('Verification token does not match');
        }

        // 4. Check the 6-digit code (we stored a hash of it)
        const codeMatches = await bcrypt.compare(dto.code, user.verificationCode!);
        if (!codeMatches) {
            throw new BadRequestException('Verification code is incorrect');
        }

        // 5. Check it hasn't expired
        if (user.verificationExpires && user.verificationExpires < new Date()) {
            throw new BadRequestException('Verification code has expired. Please request a new one.');
        }

        // 6. Mark as verified and clear verification fields
        await this.userModel.updateOne(
            { _id: user._id },
            {
                $set: { isVerified: true },
                $unset: {
                    verificationCode: '',
                    verificationToken: '',
                    verificationExpires: '',
                },
            },
        );

        return { message: 'Email verified successfully. You can now log in.' };
    }

    // ── LOGIN ───────────────────────────────────────────────────────────────────
    async login(dto: LoginDto): Promise<AuthTokens> {
        // 1. Find user
        const user = await this.userModel.findOne({ email: dto.email }).select('+password');
        // Use a generic message — don't reveal if email exists or not
        const invalidCredentials = new UnauthorizedException('Invalid email or password');

        if (!user) throw invalidCredentials;

        // 2. Check password
        const passwordValid = await bcrypt.compare(dto.password, user.password);
        if (!passwordValid) throw invalidCredentials;

        // 3. Block unverified users from logging in
        if (!user.isVerified) {
            throw new UnauthorizedException(
                'Please verify your email address before logging in',
            );
        }

        // 4. Issue tokens
        return this.issueTokens(user);
    }

    // ── RESEND VERIFICATION ─────────────────────────────────────────────────────
    async resendVerification(dto: ResendVerificationDto): Promise<{ message: string }> {
        const user = await this.userModel.findOne({ email: dto.email });

        // Don't reveal whether the email exists — just return success either way
        const successMsg = {
            message: 'If an unverified account exists for this email, a new code has been sent.',
        };

        if (!user || user.isVerified) return successMsg;

        const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
        const verificationToken = this.jwtService.sign(
            { email: dto.email, purpose: 'email-verification' },
            {
                secret: this.configService.getOrThrow('JWT_VERIFICATION_SECRET'),
                expiresIn: `${this.CODE_EXPIRY_MINUTES}m`,
            },
        );
        const expires = new Date();
        expires.setMinutes(expires.getMinutes() + this.CODE_EXPIRY_MINUTES);

        await this.userModel.updateOne(
            { _id: user._id },
            {
                verificationCode: await bcrypt.hash(code, 10),
                verificationToken,
                verificationExpires: expires,
            },
        );

        this.mailService
            .sendVerificationEmail(dto.email, code, verificationToken)
            .catch(console.error);

        return successMsg;
    }

    // ── PRIVATE HELPERS ─────────────────────────────────────────────────────────
    private async issueTokens(user: UserDocument): Promise<AuthTokens> {
        const payload: JwtPayload = {
            sub: user._id.toString(),
            email: user.email,
        };

        const [accessToken, refreshToken] = await Promise.all([
            this.jwtService.signAsync(payload, {
                secret: this.configService.getOrThrow('JWT_SECRET'),
                expiresIn: '15m', // short-lived
            }),
            this.jwtService.signAsync(payload, {
                secret: this.configService.getOrThrow('JWT_REFRESH_SECRET'),
                expiresIn: '7d', // long-lived
            }),
        ]);

        // Store hashed refresh token so we can invalidate it later
        await this.userModel.updateOne(
            { _id: user._id },
            { refreshToken: await bcrypt.hash(refreshToken, 10) },
        );

        return { accessToken, refreshToken };
    }
}