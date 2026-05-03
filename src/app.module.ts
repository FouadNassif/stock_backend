import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { APP_GUARD, APP_PIPE } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';

import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { envValidationSchema } from './config/env.validation';

// ─── App Module ───────────────────────────────────────────────────────────────
// This is the ROOT module. NestJS starts here.
// Everything you import here becomes available to the whole app.

@Module({
  imports: [
    // ConfigModule — loads .env and validates it
    // isGlobal: true means you don't need to import ConfigModule in every module
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envValidationSchema,
    }),

    // MongooseModule — async so it can use ConfigService
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('MONGODB_URI'),
      }),
    }),

    AuthModule,
  ],
  providers: [
    // APP_GUARD — applies JwtAuthGuard to EVERY route globally.
    // Routes that need to be public must use @Public() decorator.
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    // APP_PIPE — applies ValidationPipe globally so every @Body() is validated.
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,        // strip properties not in the DTO
        forbidNonWhitelisted: true, // throw if extra properties are sent
        transform: true,        // auto-convert types (e.g. string "true" → boolean)
        transformOptions: {
          enableImplicitConversion: true,
        },
      }),
    },
  ],
})
export class AppModule { }