import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { TicketService } from './ticket.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { ReplyTicketDto } from './dto/reply-ticket.dto';
import { QueryTicketDto } from './dto/query-ticket.dto';

@Controller('tickets')
@UseGuards(JwtAuthGuard)
export class TicketController {
  constructor(private readonly ticketService: TicketService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createTicket(
    @CurrentUser('userId') userId: string,
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: CreateTicketDto,
  ) {
    return this.ticketService.createTicket(userId, tenantId, dto);
  }

  @Get()
  async listTickets(
    @CurrentUser('tenantId') tenantId: string,
    @Query() query: QueryTicketDto,
  ) {
    return this.ticketService.listTickets(tenantId, query);
  }

  @Get(':id')
  async getTicketDetail(
    @Param('id') id: string,
    @CurrentUser('tenantId') tenantId: string,
  ) {
    return this.ticketService.getTicketDetail(id, tenantId);
  }

  @Post(':id/reply')
  async replyTicket(
    @Param('id') id: string,
    @CurrentUser('userId') userId: string,
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: ReplyTicketDto,
  ) {
    return this.ticketService.replyTicket(id, userId, tenantId, dto.content);
  }

  @Patch(':id/close')
  async closeTicket(
    @Param('id') id: string,
    @CurrentUser('tenantId') tenantId: string,
  ) {
    return this.ticketService.closeTicket(id, tenantId);
  }
}
