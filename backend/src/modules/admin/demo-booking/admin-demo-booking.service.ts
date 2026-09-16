import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';
import { CreateDemoBookingDto } from './dto/create-demo-booking.dto';
import { UpdateDemoBookingStatusDto } from './dto/update-demo-booking-status.dto';

@Injectable()
export class AdminDemoBookingService {
  private readonly logger = new Logger(AdminDemoBookingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AdminAuditLogService,
  ) {}

  /**
   * Tạo yêu cầu đặt lịch demo từ khách hàng (Public API dành cho Landing page)
   */
  async createBooking(dto: CreateDemoBookingDto) {
    const booking = await this.prisma.demoBooking.create({
      data: {
        fullName: dto.fullName.trim(),
        phone: dto.phone.trim(),
        email: dto.email.trim().toLowerCase(),
        companyName: dto.companyName?.trim() || null,
        businessScale: dto.businessScale || null,
        notes: dto.notes?.trim() || null,
        source: dto.source || 'landing_banner',
        bannerId: dto.bannerId || null,
        status: 'pending',
      },
    });

    this.logger.log(
      `[DemoBooking] Nhận yêu cầu đặt lịch mới từ: ${booking.fullName} (${booking.phone}, ${booking.email})`,
    );

    return booking;
  }

  /**
   * Danh sách đặt lịch demo phân trang và lọc theo trạng thái/tìm kiếm (SuperAdmin)
   */
  async listBookings(page = 1, limit = 20, status?: string, search?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};

    if (status && status !== 'all') {
      where.status = status;
    }

    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { fullName: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { companyName: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.demoBooking.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.demoBooking.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Thống kê số lượng yêu cầu đặt lịch theo từng trạng thái
   */
  async getBookingStats() {
    const [total, pending, processing, completed, cancelled] = await Promise.all([
      this.prisma.demoBooking.count(),
      this.prisma.demoBooking.count({ where: { status: 'pending' } }),
      this.prisma.demoBooking.count({ where: { status: 'processing' } }),
      this.prisma.demoBooking.count({ where: { status: 'completed' } }),
      this.prisma.demoBooking.count({ where: { status: 'cancelled' } }),
    ]);

    return {
      total,
      pending,
      processing,
      completed,
      cancelled,
    };
  }

  /**
   * Lấy chi tiết một yêu cầu đặt lịch demo
   */
  async getBooking(id: string) {
    const booking = await this.prisma.demoBooking.findUnique({ where: { id } });
    if (!booking) {
      throw new NotFoundException(`Không tìm thấy yêu cầu đặt lịch với ID: ${id}`);
    }
    return booking;
  }

  /**
   * Cập nhật trạng thái và ghi chú nội bộ của SuperAdmin
   */
  async updateStatus(
    id: string,
    dto: UpdateDemoBookingStatusDto,
    adminId?: string,
    adminEmail?: string,
  ) {
    const existing = await this.prisma.demoBooking.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy yêu cầu đặt lịch với ID: ${id}`);
    }

    const updated = await this.prisma.demoBooking.update({
      where: { id },
      data: {
        status: dto.status,
        ...(dto.adminNotes !== undefined && { adminNotes: dto.adminNotes }),
        processedBy: adminEmail || adminId || 'SuperAdmin',
        processedAt: new Date(),
      },
    });

    await this.auditLogService.log({
      adminId: adminId || 'admin',
      adminEmail: adminEmail || 'admin@vichat.vn',
      action: 'UPDATE_DEMO_BOOKING_STATUS',
      entityType: 'demo_booking',
      entityId: id,
      oldValue: existing as unknown as Record<string, unknown>,
      newValue: updated as unknown as Record<string, unknown>,
    });

    this.logger.log(
      `[DemoBooking] Cập nhật trạng thái yêu cầu ${id} sang "${dto.status}" bởi ${adminEmail || adminId}`,
    );

    return updated;
  }

  /**
   * Xóa yêu cầu đặt lịch demo
   */
  async deleteBooking(id: string, adminId?: string, adminEmail?: string) {
    const existing = await this.prisma.demoBooking.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy yêu cầu đặt lịch với ID: ${id}`);
    }

    await this.prisma.demoBooking.delete({ where: { id } });

    await this.auditLogService.log({
      adminId: adminId || 'admin',
      adminEmail: adminEmail || 'admin@vichat.vn',
      action: 'DELETE_DEMO_BOOKING',
      entityType: 'demo_booking',
      entityId: id,
      oldValue: existing as unknown as Record<string, unknown>,
    });

    this.logger.log(`[DemoBooking] Đã xóa yêu cầu ${id} bởi ${adminEmail || adminId}`);

    return { success: true, message: 'Đã xóa yêu cầu đặt lịch demo thành công' };
  }
}
