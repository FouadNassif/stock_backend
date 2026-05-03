import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private transporter: Transporter;
  private readonly logger = new Logger(MailService.name);

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: configService.getOrThrow('MAIL_HOST'),
      port: configService.get<number>('MAIL_PORT', 587),
      secure: configService.get<boolean>('MAIL_SECURE', false),
      auth: {
        user: configService.getOrThrow('MAIL_USER'),
        pass: configService.getOrThrow('MAIL_PASS'),
      },
    });
  }

  async sendVerificationEmail(
    to: string,
    code: string,
    token: string,
  ): Promise<void> {
    const appUrl = this.configService.get('APP_URL', 'http://localhost:3000');
    const verifyUrl = `${appUrl}/auth/verify-email?token=${token}`;

    await this.transporter.sendMail({
      from: `"Stock Market App" <${this.configService.get('MAIL_FROM', 'no-reply@stockapp.com')}>`,
      to,
      subject: 'Verify your email address',
      text: `Your verification code is: ${code}\n\nOr click this link: ${verifyUrl}\n\nThis link expires in 15 minutes.`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2>Verify your email</h2>
          <p>Your 6-digit verification code:</p>
          <div style="font-size: 36px; font-weight: bold; letter-spacing: 12px; padding: 20px; background: #f5f5f5; border-radius: 8px; text-align: center;">
            ${code}
          </div>
          <p style="margin-top: 24px;">Or click the button below:</p>
          <a href="${verifyUrl}" style="display:inline-block;padding:12px 24px;background:#0070f3;color:#fff;border-radius:6px;text-decoration:none;font-weight:600;">
            Verify Email
          </a>
          <p style="color:#666;font-size:13px;margin-top:24px;">
            This code expires in 15 minutes. If you didn't create an account, you can safely ignore this email.
          </p>
        </div>
      `,
    });

    this.logger.log(`Verification email sent to ${to}`);
  }
}