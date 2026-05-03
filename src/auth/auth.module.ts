import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { PassportModule } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { User, UserSchema } from '../users/schemas/user.schema';
import { MailModule } from '../mail/mail.module';

// ─── What a Module Is ─────────────────────────────────────────────────────────
// A Module is how NestJS organizes code.
// Think of it like a "feature box" — it declares what belongs together.
//
//   imports   → other modules whose exports this module needs
//   controllers → handle HTTP routes (instantiated automatically)
//   providers  → services, strategies, guards (dependency injection)
//   exports    → what OTHER modules can use from this module

@Module({
  imports: [
    // Register the User Mongoose model so we can @InjectModel(User.name)
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),

    // Passport — needed for the @UseGuards(AuthGuard('jwt')) mechanism
    PassportModule.register({ defaultStrategy: 'jwt' }),

    // JwtModule with async config so we can use ConfigService
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '15m' },
      }),
    }),

    // MailModule so AuthService can inject MailService
    MailModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy, // registers the strategy with Passport
  ],
  exports: [
    AuthService, // export if other modules need to call AuthService
    JwtModule,   // export so other modules can sign tokens too
  ],
})
export class AuthModule { }