import { Controller } from '@nestjs/common';
import { PaymentService } from './payment.service';

/**
 * Thanh toán gói: VNPAY, MoMo, VietQR
 */
@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  // TODO: Implement endpoints
}
