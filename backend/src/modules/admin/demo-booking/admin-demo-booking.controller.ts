import {
  Controller,
  Get,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { SuperAdminGuard } from '../../../shared/guards/super-admin.guard';
import { resolvePage, resolveLimit } from '../../../shared/utils/pagination.util';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator';
import { AdminDemoBookingService } from './admin-demo-booking.service';
import { UpdateDemoBookingStatusDto } from './dto/update-demo-booking-status.dto';

@Controller('admin/demo-bookings')
@UseGuards(SuperAdminGuard)
export class AdminDemoBookingController {
  constructor(private readonly demoBookingService: AdminDemoBookingService) {}

  @Get()
  async listBookings(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.demoBookingService.listBookings(
      resolvePage(page),
      resolveLimit(limit, 20),
      status,
      search,
    );
  }

  @Get('stats')
  async getBookingStats() {
    return this.demoBookingService.getBookingStats();
  }

  @Get(':id')
  async getBooking(@Param('id') id: string) {
    return this.demoBookingService.getBooking(id);
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateDemoBookingStatusDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.demoBookingService.updateStatus(id, dto, adminId, adminEmail);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async deleteBooking(
    @Param('id') id: string,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.demoBookingService.deleteBooking(id, adminId, adminEmail);
  }
}
