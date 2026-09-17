import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { SlaService } from '../sla.service';
import { PrismaService } from '../../../infra/prisma.service';
import { InboxGateway } from '../../inbox/inbox.gateway';

describe('SlaService (P2 — SLA tracking + escalate)', () => {
  let service: SlaService;

  const mockPrismaService = {
    tenantSetting: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
    conversation: {
      findMany: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  const mockInboxGateway = {
    emitUnassignedAlert: jest.fn(),
    emitConversationUpdated: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SlaService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: InboxGateway, useValue: mockInboxGateway },
      ],
    }).compile();

    service = module.get<SlaService>(SlaService);
    jest.clearAllMocks();
  });

  describe('computeFirstResponseDueAt', () => {
    it('SLA chưa bật → trả null', async () => {
      mockPrismaService.tenantSetting.findUnique.mockResolvedValue(null); // default enabled:false
      const result = await service.computeFirstResponseDueAt('tenant-1');
      expect(result).toBeNull();
    });

    it('SLA bật, ngưỡng 15 phút → trả đúng thời điểm hết hạn', async () => {
      mockPrismaService.tenantSetting.findUnique.mockResolvedValue({
        value: JSON.stringify({ enabled: true, firstResponseMinutes: 15 }),
      });
      const from = new Date('2026-08-17T03:00:00.000Z');
      const result = await service.computeFirstResponseDueAt('tenant-1', from);
      expect(result).toEqual(new Date('2026-08-17T03:15:00.000Z'));
    });
  });

  describe('updateConfig', () => {
    it('OrgAdmin cập nhật được', async () => {
      mockPrismaService.tenantSetting.findUnique.mockResolvedValue(null);
      mockPrismaService.tenantSetting.upsert.mockResolvedValue({});
      const actor = { id: 'admin-1', tenantId: 'tenant-1', role: 'orgadmin' as const };

      await service.updateConfig('tenant-1', actor, { enabled: true, firstResponseMinutes: 30 });

      expect(mockPrismaService.tenantSetting.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { tenantId_key: { tenantId: 'tenant-1', key: 'sla_config' } },
        }),
      );
    });

    it('Staff không có quyền cập nhật', async () => {
      const actor = { id: 'staff-1', tenantId: 'tenant-1', role: 'staff' as const };
      await expect(service.updateConfig('tenant-1', actor, { enabled: true })).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockPrismaService.tenantSetting.upsert).not.toHaveBeenCalled();
    });
  });

  describe('checkFirstResponseBreaches (cron)', () => {
    it('không có hội thoại quá hạn → không làm gì', async () => {
      mockPrismaService.conversation.findMany.mockResolvedValue([]);

      await service.checkFirstResponseBreaches();

      expect(mockPrismaService.conversation.updateMany).not.toHaveBeenCalled();
      expect(mockInboxGateway.emitUnassignedAlert).not.toHaveBeenCalled();
    });

    it('có hội thoại quá hạn → đánh dấu slaEscalatedAt + báo quản lý đúng tenant', async () => {
      mockPrismaService.conversation.findMany.mockResolvedValue([
        { id: 'conv-1', tenantId: 'tenant-1', assignedUserId: 'staff-1', firstResponseDueAt: new Date() },
        { id: 'conv-2', tenantId: 'tenant-2', assignedUserId: 'staff-2', firstResponseDueAt: new Date() },
      ]);

      await service.checkFirstResponseBreaches();

      expect(mockPrismaService.conversation.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ['conv-1', 'conv-2'] } },
        data: { slaEscalatedAt: expect.any(Date) },
      });
      expect(mockInboxGateway.emitUnassignedAlert).toHaveBeenCalledTimes(2);
      expect(mockInboxGateway.emitUnassignedAlert).toHaveBeenCalledWith('tenant-1', {
        conversationId: 'conv-1',
        reason: 'sla_first_response_breached',
        assignedUserId: 'staff-1',
      });
      expect(mockInboxGateway.emitUnassignedAlert).toHaveBeenCalledWith('tenant-2', {
        conversationId: 'conv-2',
        reason: 'sla_first_response_breached',
        assignedUserId: 'staff-2',
      });
    });
  });
});
