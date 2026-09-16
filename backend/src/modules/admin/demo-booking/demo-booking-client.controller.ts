import {
  Controller,
  Post,
  Body,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { Public } from '../../../shared/decorators/public.decorator';
import { AdminDemoBookingService } from './admin-demo-booking.service';
import { CreateDemoBookingDto } from './dto/create-demo-booking.dto';

@Controller('demo-bookings')
export class DemoBookingClientController {
  constructor(private readonly demoBookingService: AdminDemoBookingService) {}

  @Public()
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createBooking(@Body() dto: CreateDemoBookingDto) {
    return this.demoBookingService.createBooking(dto);
  }
}
