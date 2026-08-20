import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Req,
  HttpCode,
  HttpStatus,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { PaymentService } from './payment.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { SepayWebhookDto } from './dto/sepay-webhook.dto';
import { SepayWebhookGuard } from './guards/sepay-webhook.guard';
import { Public } from '../../shared/decorators/public.decorator';

/**
 * Thanh toán gói dịch vụ VieChat qua Sepay VietQR.
 */
@Controller('payment')
export class PaymentController {
  private readonly logger = new Logger(PaymentController.name);

  constructor(private readonly paymentService: PaymentService) {}

  // ── Public: Danh sách gói ────────────────────
  @Public()
  @Get('packages')
  async getPackages() {
    return this.paymentService.getPackages();
  }

  // ── Tạo đơn thanh toán ──────────────────────
  @Post('create-order')
  @HttpCode(HttpStatus.CREATED)
  async createOrder(@Body() dto: CreateOrderDto, @Req() req: any) {
    const userId: string = req.user?.id || req.user?.userId || req.user?.sub || '';
    const tenantId: string = req.user?.tenantId || '';
    return this.paymentService.createOrder(userId, tenantId, dto);
  }

  // ── Polling trạng thái đơn ──────────────────
  @Get('order-status/:id')
  async getOrderStatus(@Param('id') id: string, @Req() req: any) {
    const tenantId: string = req.user?.tenantId || '';
    return this.paymentService.getOrderStatus(id, tenantId);
  }

  // ── Lấy chi tiết đơn để tiếp tục thanh toán ──
  @Get('order/:id')
  async getOrderDetail(@Param('id') id: string, @Req() req: any) {
    const tenantId: string = req.user?.tenantId || '';
    return this.paymentService.getOrderDetail(id, tenantId);
  }

  // ── Lấy thông tin subscription ──────────────
  @Get('subscription')
  async getSubscription(@Req() req: any) {
    const tenantId: string = req.user?.tenantId || '';
    return this.paymentService.getSubscription(tenantId);
  }

  // ── Lịch sử hóa đơn ────────────────────────
  @Get('invoices')
  async getInvoices(@Req() req: any) {
    const tenantId: string = req.user?.tenantId || '';
    return this.paymentService.getInvoices(tenantId);
  }

  // ── Hủy đơn pending ─────────────────────────
  @Post('cancel-order/:id')
  @HttpCode(HttpStatus.OK)
  async cancelOrder(@Param('id') id: string, @Req() req: any) {
    const tenantId: string = req.user?.tenantId || '';
    await this.paymentService.cancelOrder(id, tenantId);
    return { message: 'Đã hủy đơn thanh toán' };
  }

  // ── Yêu cầu hoàn tiền (trong 7 ngày) ───────
  @Post('refund/:id')
  @HttpCode(HttpStatus.OK)
  async requestRefund(@Param('id') id: string, @Req() req: any) {
    const tenantId: string = req.user?.tenantId || '';
    return this.paymentService.requestRefund(id, tenantId);
  }

  // ── Sepay Webhook (Public — xác thực bằng API Key) ──
  @Public()
  @UseGuards(SepayWebhookGuard)
  @Post('sepay-webhook')
  @HttpCode(HttpStatus.OK)
  async handleSepayWebhook(@Body() dto: SepayWebhookDto) {
    this.logger.log('Received Sepay webhook');
    return this.paymentService.handleSepayWebhook(dto);
  }
}
