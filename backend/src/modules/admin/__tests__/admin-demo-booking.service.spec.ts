import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { AdminDemoBookingService } from '../demo-booking/admin-demo-booking.service';
import { PrismaService } from '../../../infra/prisma.service';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';

describe('AdminDemoBookingService', () => {
  let service: AdminDemoBookingService;
  let prisma: PrismaService;

  const mockPrisma = {
    demoBooking: {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  const mockAuditLog = {
    log: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminDemoBookingService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AdminAuditLogService, useValue: mockAuditLog },
      ],
    }).compile();

    service = module.get<AdminDemoBookingService>(AdminDemoBookingService);
    prisma = module.get<PrismaService>(PrismaService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createBooking', () => {
    it('should create demo booking with status pending', async () => {
      const mockCreated = {
        id: 'booking-1',
        fullName: 'Nguyễn Văn A',
        phone: '0912345678',
        email: 'vana@gmail.com',
        companyName: 'Shop Thời Trang A',
        businessScale: 'small',
        notes: 'Cần tích hợp Zalo và AI',
        status: 'pending',
        source: 'landing_banner',
        bannerId: 'banner-demo',
        createdAt: new Date(),
      };
      mockPrisma.demoBooking.create.mockResolvedValue(mockCreated);

      const result = await service.createBooking({
        fullName: 'Nguyễn Văn A',
        phone: '0912345678',
        email: 'vana@gmail.com',
        companyName: 'Shop Thời Trang A',
        businessScale: 'small',
        notes: 'Cần tích hợp Zalo và AI',
        bannerId: 'banner-demo',
      });

      expect(result.id).toBe('booking-1');
      expect(result.status).toBe('pending');
      expect(mockPrisma.demoBooking.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('listBookings', () => {
    it('should return paginated list and count', async () => {
      const mockList = [
        { id: 'b-1', fullName: 'Khách 1', status: 'pending' },
        { id: 'b-2', fullName: 'Khách 2', status: 'processing' },
      ];
      mockPrisma.demoBooking.findMany.mockResolvedValue(mockList);
      mockPrisma.demoBooking.count.mockResolvedValue(2);

      const result = await service.listBookings(1, 10, 'all', 'Khách');

      expect(result.items).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.totalPages).toBe(1);
      expect(mockPrisma.demoBooking.findMany).toHaveBeenCalled();
    });
  });

  describe('getBookingStats', () => {
    it('should aggregate counts for each status', async () => {
      mockPrisma.demoBooking.count
        .mockResolvedValueOnce(10) // total
        .mockResolvedValueOnce(4)  // pending
        .mockResolvedValueOnce(3)  // processing
        .mockResolvedValueOnce(2)  // completed
        .mockResolvedValueOnce(1); // cancelled

      const stats = await service.getBookingStats();

      expect(stats.total).toBe(10);
      expect(stats.pending).toBe(4);
      expect(stats.processing).toBe(3);
      expect(stats.completed).toBe(2);
      expect(stats.cancelled).toBe(1);
    });
  });

  describe('updateStatus', () => {
    it('should update booking status and record audit log', async () => {
      mockPrisma.demoBooking.findUnique.mockResolvedValue({
        id: 'b-1',
        status: 'pending',
      });
      mockPrisma.demoBooking.update.mockResolvedValue({
        id: 'b-1',
        status: 'processing',
        adminNotes: 'Đã gọi điện lần 1',
      });

      const result = await service.updateStatus(
        'b-1',
        { status: 'processing', adminNotes: 'Đã gọi điện lần 1' },
        'admin-1',
        'admin@vichat.vn',
      );

      expect(result.status).toBe('processing');
      expect(mockPrisma.demoBooking.update).toHaveBeenCalled();
      expect(mockAuditLog.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'UPDATE_DEMO_BOOKING_STATUS' }),
      );
    });

    it('should throw NotFoundException if booking not found', async () => {
      mockPrisma.demoBooking.findUnique.mockResolvedValue(null);

      await expect(
        service.updateStatus('b-notfound', { status: 'completed' }, 'admin-1'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteBooking', () => {
    it('should delete booking and record audit log', async () => {
      mockPrisma.demoBooking.findUnique.mockResolvedValue({ id: 'b-del' });
      mockPrisma.demoBooking.delete.mockResolvedValue({});

      const result = await service.deleteBooking('b-del', 'admin-1', 'admin@vichat.vn');

      expect(result.success).toBe(true);
      expect(mockPrisma.demoBooking.delete).toHaveBeenCalledWith({ where: { id: 'b-del' } });
      expect(mockAuditLog.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'DELETE_DEMO_BOOKING' }),
      );
    });
  });
});
