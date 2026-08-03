import { Controller } from '@nestjs/common';
import { OrderService } from './order.service';

/**
 * Tạo đơn hàng, endpoint ngoài, lịch sử
 */
@Controller('order')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  // TODO: Implement endpoints
}
