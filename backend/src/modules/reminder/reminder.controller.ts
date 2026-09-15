import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { ReminderService } from './reminder.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { CompleteTaskDto, RespondTaskDto, UpdateTaskDto } from './dto/update-task.dto';
import { RequireFeature } from '../package-features/decorators/require-feature.decorator';

/**
 * P2 (Task CRM độc lập — "Nhắc việc"). Route `/reminders` — KHÔNG dùng
 * `/task*` vì `/task/assigned` đã là màn "Giao việc" theo dõi khách hàng
 * (customer/task.controller.ts), khác mục đích hoàn toàn.
 */
@Controller('reminders')
@RequireFeature('reminders')
export class ReminderController {
  constructor(private readonly reminderService: ReminderService) {}

  private getActor(req: Request) {
    const user = (req as any).user;
    if (!user?.id || !user?.tenantId || !user?.role) return null;
    return {
      id: user.id as string,
      tenantId: user.tenantId as string,
      role: user.role as 'orgadmin' | 'manager' | 'staff',
    };
  }

  @Get()
  async list(
    @Req() req: Request,
    @Query('status') status?: string,
    @Query('scope') scope?: 'mine' | 'all',
    @Query('assignedUserId') assignedUserId?: string,
  ) {
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.reminderService.list(actor.tenantId, actor, { status, scope, assignedUserId });
  }

  @Post()
  async create(@Req() req: Request, @Body() dto: CreateTaskDto) {
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.reminderService.create(actor.tenantId, actor, dto);
  }

  /**
   * POST /api/v1/reminders/broadcast
   * Giao 1 việc cho TOÀN BỘ nhân viên — mỗi người 1 bản riêng. Chỉ Manager/OrgAdmin.
   */
  @Post('broadcast')
  async createForAll(@Req() req: Request, @Body() dto: CreateTaskDto) {
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.reminderService.createForAll(actor.tenantId, actor, dto);
  }

  @Put(':id')
  async update(@Req() req: Request, @Param('id') id: string, @Body() dto: UpdateTaskDto) {
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.reminderService.update(actor.tenantId, actor, id, dto);
  }

  /**
   * POST /api/v1/reminders/:id/respond
   * Người nhận việc gửi phản hồi / cập nhật tiến độ
   */
  @Post(':id/respond')
  async respond(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: RespondTaskDto,
  ) {
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.reminderService.respond(actor.tenantId, actor, id, dto);
  }

  /**
   * POST /api/v1/reminders/:id/complete
   * Hoàn thành việc kèm ghi chú minh chứng và danh sách ảnh minh chứng
   */
  @Post(':id/complete')
  async complete(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto?: CompleteTaskDto,
  ) {
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    return this.reminderService.complete(actor.tenantId, actor, id, dto);
  }

  @Delete(':id')
  async remove(@Req() req: Request, @Param('id') id: string) {
    const actor = this.getActor(req);
    if (!actor) throw new ForbiddenException('Yêu cầu đăng nhập');
    await this.reminderService.remove(actor.tenantId, actor, id);
    return { success: true };
  }
}
