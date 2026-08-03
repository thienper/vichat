import { Controller } from '@nestjs/common';
import { AppointmentService } from './appointment.service';

/**
 * Lịch hẹn lắp đặt/tư vấn
 */
@Controller('appointment')
export class AppointmentController {
  constructor(private readonly appointmentService: AppointmentService) {}

  // TODO: Implement endpoints
}
