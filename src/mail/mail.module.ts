import { Module } from '@nestjs/common';
import { MailService } from './mail.service';

@Module({
  providers: [MailService],
  exports: [MailService], // export so AuthModule can inject MailService
})
export class MailModule {}