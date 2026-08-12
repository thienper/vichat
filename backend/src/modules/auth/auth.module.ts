import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PrismaService } from '../../infra/prisma.service';
import { MailerService } from '../../infra/mailer.service';
import { QuickReplyModule } from '../quick-reply/quick-reply.module';

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET', 'GE9z6fGIHHhIzjfBxMz5bFvzFBtX9kmg'),
        signOptions: { expiresIn: '1h' },
      }),
      inject: [ConfigService],
    }),
    QuickReplyModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, PrismaService, MailerService],
  exports: [AuthService],
})
export class AuthModule {}

