import { Controller, Get, Query, Req, Logger } from '@nestjs/common';
import { Request } from 'express';
import { ReportService } from './report.service';
import { PrismaService } from '../../infra/prisma.service';
import { RequireFeature } from '../package-features/decorators/require-feature.decorator';

/**
 * Controller Báo cáo & Thống kê KPI đa kênh (Report & Analytics)
 */
@Controller('report')
export class ReportController {
  private readonly logger = new Logger(ReportController.name);

  constructor(
    private readonly reportService: ReportService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Helper trích xuất tenantId từ JWT token hoặc session
   */
  private async getTenantId(req: Request): Promise<string> {
    const user = (req as any).user;
    if (user?.tenantId) return user.tenantId;

    const authHeader = req.headers?.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.substring(7);
        const parts = token.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
          if (payload?.tenantId) return payload.tenantId;
        }
      } catch {}
    }

    // Fallback tenant
    const tenant = await this.prisma.tenant.findFirst();
    if (tenant) return tenant.id;

    return 'default-tenant';
  }

  /**
   * GET /report/overview — Thống kê KPI tổng quan Dashboard
   * Cung cấp số liệu tổng quan cơ bản cho dashboard
   */
  @Get('overview')
  async getOverview(@Req() req: Request, @Query('range') range?: string) {
    const tenantId = await this.getTenantId(req);
    const rangeDays = range ? parseInt(range, 10) : 7;
    return this.reportService.getOverview(tenantId, rangeDays);
  }

  /**
   * GET /report/performance — Báo cáo hiệu suất nhân viên & kênh theo thời gian
   * Yêu cầu gói có tính năng Báo cáo & Phân tích chuyên sâu (analytics)
   */
  @Get('performance')
  @RequireFeature('analytics')
  async getPerformance(
    @Req() req: Request,
    @Query('range') range?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const tenantId = await this.getTenantId(req);
    const rangeDays = range ? parseInt(range, 10) : 30;
    return this.reportService.getPerformance(tenantId, rangeDays, startDate, endDate);
  }
}
