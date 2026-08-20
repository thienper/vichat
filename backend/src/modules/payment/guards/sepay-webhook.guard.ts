import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Guard xác thực webhook request từ Sepay.
 * Kiểm tra header `Authorization: Apikey {SEPAY_API_KEY}`.
 * Chỉ dùng cho endpoint `/payment/sepay-webhook`.
 */
@Injectable()
export class SepayWebhookGuard implements CanActivate {
  private readonly logger = new Logger(SepayWebhookGuard.name);

  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader: string | undefined = request.headers['authorization'];

    if (!authHeader) {
      this.logger.warn('Sepay webhook: missing Authorization header');
      throw new UnauthorizedException('Missing Authorization header');
    }

    const expectedKey = this.configService.get<string>('SEPAY_API_KEY');
    if (!expectedKey) {
      this.logger.error('SEPAY_API_KEY not configured in environment');
      throw new UnauthorizedException('Payment gateway not configured');
    }

    // Sepay gửi header dạng: "Apikey YOUR_API_KEY"
    const token = authHeader.replace(/^Apikey\s+/i, '').trim();

    if (token !== expectedKey) {
      this.logger.warn('Sepay webhook: invalid API key');
      throw new UnauthorizedException('Invalid API key');
    }

    return true;
  }
}
