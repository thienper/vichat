import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';
import { PrismaService } from '../../infra/prisma.service';
import { SepayWebhookGuard } from './guards/sepay-webhook.guard';

/**
 * Thanh toán gói dịch vụ VieChat qua Sepay VietQR.
 */
@Module({
  imports: [ConfigModule],
  controllers: [PaymentController],
  providers: [PaymentService, PrismaService, SepayWebhookGuard],
  exports: [PaymentService],
})
export class PaymentModule {}
