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
      useFactory: (configService: ConfigService) => {
        // P0 Security: Fail-fast nếu JWT_SECRET chưa cấu hình. Trước đây fallback
        // sang secret hardcoded trong source → bất kỳ ai đọc repo đều có thể forge
        // token hợp lệ. Bắt buộc cấu hình qua env để tránh silent misconfig.
        const secret = configService.get<string>('JWT_SECRET');
        if (!secret) {
          throw new Error(
            'JWT_SECRET is required but not set. Set it in environment variables before starting the server.',
          );
        }
        return {
          secret,
          signOptions: { expiresIn: '1h' },
        };
      },
      inject: [ConfigService],
    }),
    QuickReplyModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, PrismaService, MailerService],
  exports: [AuthService],
})
export class AuthModule {}

