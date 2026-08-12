import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { QuickReplyService } from './quick-reply.service';
import { CreateQuickReplyDto } from './dto/create-quick-reply.dto';
import { UpdateQuickReplyDto } from './dto/update-quick-reply.dto';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';

/**
 * Mẫu trả lời nhanh — CRUD
 * Tất cả route đều yêu cầu JWT (global JwtAuthGuard).
 * tenantId và userId lấy trực tiếp từ JWT payload qua @CurrentUser.
 */
@Controller('quick-reply')
export class QuickReplyController {
  constructor(private readonly quickReplyService: QuickReplyService) {}

  /** Lấy danh sách tất cả quick replies của tenant (tự động seed nếu chưa có) */
  @Get()
  findAll(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
  ) {
    return this.quickReplyService.findAll(tenantId, userId);
  }

  /** Tạo quick reply mới */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
    @Body() dto: CreateQuickReplyDto,
  ) {
    return this.quickReplyService.create(tenantId, userId, dto);
  }

  /** Cập nhật quick reply theo id */
  @Patch(':id')
  update(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateQuickReplyDto,
  ) {
    return this.quickReplyService.update(tenantId, id, dto);
  }

  /** Xóa quick reply theo id */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ) {
    return this.quickReplyService.remove(tenantId, id);
  }
}
