import { Controller } from '@nestjs/common';
import { ReportService } from './report.service';

/**
 * Báo cáo, thống kê, dashboard KPI
 */
@Controller('report')
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  // TODO: Implement endpoints
}
