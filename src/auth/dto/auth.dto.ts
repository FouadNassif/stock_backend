import { IsEmail, IsString, MinLength, MaxLength, Matches, IsNotEmpty, Length, } from 'class-validator';

// ─── What DTOs are ────────────────────────────────────────────────────────────
// DTO = Data Transfer Object.
// It's a class that describes exactly what shape of data a route expects.
// class-validator decorators validate each field automatically when you use
// the ValidationPipe globally in main.ts.

// ─── Signup ───────────────────────────────────────────────────────────────────
export class SignupDto {
    @IsEmail({}, { message: 'Please provide a valid email address' })
    email!: string;

    @IsString()
    @MinLength(8, { message: 'Password must be at least 8 characters' })
    @MaxLength(64)
    @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
        message: 'Password must contain uppercase, lowercase, and a number',
    })
    password!: string;
}

// ─── Login ────────────────────────────────────────────────────────────────────
export class LoginDto {
    @IsEmail()
    email!: string;

    @IsString()
    @IsNotEmpty()
    password!: string;
}

// ─── Verify email (user submits the 6-digit code + the token from the link) ───
export class VerifyEmailDto {
    @IsString()
    @IsNotEmpty()
    token!: string; // the JWT sent in the email link

    @IsString()
    @Length(6, 6, { message: 'Verification code must be exactly 6 digits' })
    @Matches(/^\d{6}$/, { message: 'Code must be 6 digits' })
    code!: string;
}

// ─── Resend verification ──────────────────────────────────────────────────────
export class ResendVerificationDto {
    @IsEmail()
    email!: string;
}

// ─── Refresh token ────────────────────────────────────────────────────────────
export class RefreshTokenDto {
    @IsString()
    @IsNotEmpty()
    refreshToken!: string;
}