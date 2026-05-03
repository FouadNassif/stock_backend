import * as Joi from 'joi';

// ─── Env Validation ───────────────────────────────────────────────────────────
// This schema is passed to ConfigModule.
// NestJS will validate your .env on startup and CRASH immediately if anything
// is wrong — catching config mistakes before they cause weird runtime bugs.

export const envValidationSchema = Joi.object({
  // App
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),
  APP_URL: Joi.string().uri().default('http://localhost:3000'),

  // MongoDB
  MONGODB_URI: Joi.string().required().messages({
    'any.required': 'MONGODB_URI is required in your .env file',
  }),

  // JWT — three separate secrets for three token types
  JWT_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  JWT_VERIFICATION_SECRET: Joi.string().min(32).required(),

  // Mail
  MAIL_HOST: Joi.string().required(),
  MAIL_PORT: Joi.number().default(587),
  MAIL_SECURE: Joi.boolean().default(false),
  MAIL_USER: Joi.string().required(),
  MAIL_PASS: Joi.string().required(),
  MAIL_FROM: Joi.string().email().default('no-reply@stockapp.com'),
});