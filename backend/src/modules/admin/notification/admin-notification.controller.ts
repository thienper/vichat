import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SuperAdminGuard } from '../../../shared/guards/super-admin.guard';
import { resolvePage, resolveLimit } from '../../../shared/utils/pagination.util';
import { Public } from '../../../shared/decorators/public.decorator';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator';
import { AdminNotificationService, CreateSystemNotificationParams } from './admin-notification.service';

@Controller('admin/notifications')
@UseGuards(SuperAdminGuard)
export class AdminNotificationController {
  constructor(private readonly notifService: AdminNotificationService) {}

  @Get()
  async listNotifications(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.notifService.listNotifications(
      resolvePage(page),
      resolveLimit(limit, 20),
    );
  }

  @Post()
  async createNotification(
    @Body() dto: CreateSystemNotificationParams,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.notifService.createNotification(dto, adminId, adminEmail);
  }

  @Delete(':id')
  async deleteNotification(
    @Param('id') id: string,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.notifService.deleteNotification(id, adminId, adminEmail);
  }
}

@Controller('notifications/system')
export class SystemNotificationClientController {
  constructor(private readonly notifService: AdminNotificationService) {}

  @Public()
  @Get('active')
  async getActiveNotifications(@Query('tenantId') tenantId?: string) {
    return this.notifService.getActiveNotifications(tenantId);
  }
}
