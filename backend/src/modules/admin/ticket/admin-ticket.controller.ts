import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SuperAdminGuard } from '../../../shared/guards/super-admin.guard';
import { resolvePage, resolveLimit } from '../../../shared/utils/pagination.util';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator';
import { AdminTicketService } from './admin-ticket.service';

@Controller('admin/tickets')
@UseGuards(SuperAdminGuard)
export class AdminTicketController {
  constructor(private readonly ticketService: AdminTicketService) {}

  @Get()
  async listTickets(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
  ) {
    return this.ticketService.listTickets(
      resolvePage(page),
      resolveLimit(limit, 20),
      status,
      priority,
    );
  }

  @Get(':id')
  async getTicketDetail(@Param('id') id: string) {
    return this.ticketService.getTicketDetail(id);
  }

  @Post(':id/reply')
  async replyTicket(
    @Param('id') id: string,
    @Body('content') content: string,
    @Body('isInternal') isInternal: boolean,
    @CurrentUser('userId') adminId: string,
  ) {
    return this.ticketService.replyTicket(id, content, isInternal, adminId);
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.ticketService.updateTicketStatus(id, status, adminId, adminEmail);
  }
}
