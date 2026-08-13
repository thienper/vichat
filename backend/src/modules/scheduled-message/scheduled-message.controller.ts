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
import { ScheduledMessageService } from './scheduled-message.service';
import { CreateScheduledMessageDto } from './dto/create-scheduled-message.dto';
import { UpdateScheduledMessageDto } from './dto/update-scheduled-message.dto';
import { ScheduledMessageResponseDto } from './dto/scheduled-message-response.dto';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';

@Controller('scheduled-message')
export class ScheduledMessageController {
  constructor(private readonly scheduledMessageService: ScheduledMessageService) {}

  /**
   * Tạo tin nhắn hẹn giờ mới
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
    @Body() dto: CreateScheduledMessageDto,
  ): Promise<ScheduledMessageResponseDto> {
    return this.scheduledMessageService.createScheduledMessage(tenantId, userId, dto);
  }

  /**
   * Lấy danh sách tin nhắn hẹn giờ đang PENDING của 1 cuộc hội thoại
   */
  @Get('conversation/:conversationId')
  getByConversation(
    @CurrentUser('tenantId') tenantId: string,
    @Param('conversationId') conversationId: string,
  ): Promise<ScheduledMessageResponseDto[]> {
    return this.scheduledMessageService.getScheduledMessagesByConversation(tenantId, conversationId);
  }

  /**
   * Cập nhật tin nhắn hẹn giờ
   */
  @Patch(':id')
  update(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateScheduledMessageDto,
  ): Promise<ScheduledMessageResponseDto> {
    return this.scheduledMessageService.updateScheduledMessage(tenantId, id, dto);
  }

  /**
   * Xóa / Hủy tin nhắn hẹn giờ
   */
  @Delete(':id')
  delete(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ): Promise<{ success: boolean }> {
    return this.scheduledMessageService.deleteScheduledMessage(tenantId, id);
  }
}
