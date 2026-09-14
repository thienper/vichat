import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrderQueryDto } from './dto/order-query.dto';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';

/**
 * Quản lý Đơn Hàng — Bán lẻ & Chốt đơn từ AI / Nhân viên
 */
@Controller('order')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  /** Lấy danh sách đơn hàng có phân trang & bộ lọc */
  @Get()
  findAll(
    @CurrentUser('tenantId') tenantId: string,
    @Query() query: OrderQueryDto,
  ) {
    return this.orderService.findAll(tenantId, query);
  }

  /** Thống kê số lượng đơn hàng theo trạng thái & doanh thu */
  @Get('stats')
  getStats(@CurrentUser('tenantId') tenantId: string) {
    return this.orderService.getStats(tenantId);
  }

  /** Xem chi tiết 1 đơn hàng */
  @Get(':id')
  findOne(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ) {
    return this.orderService.findOne(tenantId, id);
  }

  /** Tạo đơn hàng mới từ nhân viên / chat */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
    @Body() dto: CreateOrderDto,
  ) {
    return this.orderService.create(tenantId, userId, dto);
  }

  /** Cập nhật trạng thái đơn hàng (Tiếp nhận, Đang giao, Hoàn thành, Hủy...) */
  @Patch(':id/status')
  updateStatus(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.orderService.updateStatus(tenantId, id, userId, dto);
  }

  /** Xóa đơn hàng */
  @Delete(':id')
  remove(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ) {
    return this.orderService.delete(tenantId, id);
  }
}