import { Test, TestingModule } from '@nestjs/testing';
import { StaffService } from '../staff.service';
import { StaffController } from '../staff.controller';
import { PrismaService } from '../../../infra/prisma.service';
import { MailerService } from '../../../infra/mailer.service';
import { ConfigService } from '@nestjs/config';
import { InboxGateway } from '../../inbox/inbox.gateway';
import { PackageFeaturesService } from '../../package-features/package-features.service';
import {
  getDefaultPermissions,
  getEffectivePermissions,
  ALL_PERMISSION_KEYS,
} from '../permissions.constant';
import { ForbiddenException } from '@nestjs/common';

describe('Staff Permissions Suite', () => {
  describe('Permissions Constants & Helpers', () => {
    it('should return all permissions for orgadmin by default', () => {
      const orgAdminPerms = getDefaultPermissions('orgadmin');
      expect(orgAdminPerms).toEqual(ALL_PERMISSION_KEYS);
    });

    it('should return all permissions except payment for manager by default', () => {
      const managerPerms = getDefaultPermissions('manager');
      expect(managerPerms).toContain('inbox');
      expect(managerPerms).toContain('reports');
      expect(managerPerms).toContain('channels');
      expect(managerPerms).not.toContain('payment');
    });

    it('should return only operational permissions for staff by default', () => {
      const staffPerms = getDefaultPermissions('staff');
      expect(staffPerms).toContain('inbox');
      expect(staffPerms).toContain('customers');
      expect(staffPerms).toContain('orders');
      expect(staffPerms).toContain('reminders');
      expect(staffPerms).toContain('quick_replies');
      expect(staffPerms).toContain('guides');
      expect(staffPerms).not.toContain('reports');
      expect(staffPerms).not.toContain('channels');
      expect(staffPerms).not.toContain('ai');
      expect(staffPerms).not.toContain('staff');
    });

    it('getEffectivePermissions should return custom permissions when provided', () => {
      const custom = ['inbox', 'orders', 'reports'];
      const effective = getEffectivePermissions('staff', custom);
      expect(effective).toEqual(custom);
    });

    it('getEffectivePermissions should fallback to default permissions when custom is empty', () => {
      const effective = getEffectivePermissions('staff', []);
      expect(effective).toEqual(getDefaultPermissions('staff'));
    });
  });

  describe('StaffService Permissions Methods', () => {
    let service: StaffService;

    const mockPrismaService: any = {
      $transaction: jest.fn((arg: any) =>
        typeof arg === 'function' ? arg(mockPrismaService) : Promise.all(arg),
      ),
      user: {
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      staffAuditLog: {
        create: jest.fn(),
      },
      conversation: {
        count: jest.fn().mockResolvedValue(0),
      },
      customer: {
        count: jest.fn().mockResolvedValue(0),
      },
    };

    const mockMailerService = {};
    const mockConfigService = { get: jest.fn() };
    const mockInboxGateway = {
      emitConversationUpdated: jest.fn(),
    };
    const mockPackageFeatures: any = {
      assertQuota: jest.fn(),
      getQuotaUsage: jest.fn(),
    };

    beforeEach(async () => {
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          StaffService,
          { provide: PrismaService, useValue: mockPrismaService },
          { provide: MailerService, useValue: mockMailerService },
          { provide: ConfigService, useValue: mockConfigService },
          { provide: InboxGateway, useValue: mockInboxGateway },
          { provide: PackageFeaturesService, useValue: mockPackageFeatures },
        ],
      }).compile();

      service = module.get<StaffService>(StaffService);
      jest.clearAllMocks();
      mockPrismaService.conversation.count.mockResolvedValue(0);
      mockPrismaService.customer.count.mockResolvedValue(0);
    });

    it('getPermissions should return user permissions and effective permissions', async () => {
      const actor = { id: 'admin-1', tenantId: 'tenant-1', role: 'orgadmin' as const };
      const targetUser = {
        id: 'staff-1',
        tenantId: 'tenant-1',
        displayName: 'Nhân viên 1',
        username: 'staff1',
        role: { name: 'staff' },
        permissions: ['inbox', 'customers'],
      };

      mockPrismaService.user.findFirst.mockResolvedValue(targetUser);

      const result = await service.getPermissions(actor, 'staff-1');
      expect(result.userId).toBe('staff-1');
      expect(result.role).toBe('staff');
      expect(result.permissions).toEqual(['inbox', 'customers']);
      expect(result.effectivePermissions).toEqual(['inbox', 'customers']);
      expect(result.availablePermissions).toBeDefined();
    });

    it('setPermissions should update user permissions and write audit log', async () => {
      const actor = { id: 'admin-1', tenantId: 'tenant-1', role: 'orgadmin' as const };
      const targetUser = {
        id: 'staff-1',
        tenantId: 'tenant-1',
        role: { name: 'staff' },
        permissions: ['inbox'],
      };

      const updatedUser = {
        ...targetUser,
        permissions: ['inbox', 'orders', 'reports'],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.user.findFirst.mockResolvedValue(targetUser);
      mockPrismaService.user.update.mockResolvedValue(updatedUser);

      const result = await service.setPermissions(actor, 'staff-1', {
        permissions: ['inbox', 'orders', 'reports'],
      });

      expect(mockPrismaService.user.update).toHaveBeenCalledWith({
        where: { id: 'staff-1' },
        data: { permissions: ['inbox', 'orders', 'reports'] },
        include: { role: true },
      });

      expect(mockPrismaService.staffAuditLog.create).toHaveBeenCalledWith({
        data: {
          tenantId: 'tenant-1',
          actorId: 'admin-1',
          targetId: 'staff-1',
          action: 'PERMISSION_CHANGE',
          meta: {
            previousPermissions: ['inbox'],
            newPermissions: ['inbox', 'orders', 'reports'],
          },
        },
      });

      expect(result.permissions).toEqual(['inbox', 'orders', 'reports']);
    });

    it('setPermissions should reject Manager attempting to set permissions on Manager or OrgAdmin', async () => {
      const actor = { id: 'mgr-1', tenantId: 'tenant-1', role: 'manager' as const };
      const targetManager = {
        id: 'mgr-2',
        tenantId: 'tenant-1',
        role: { name: 'manager' },
        permissions: [],
      };

      mockPrismaService.user.findFirst.mockResolvedValue(targetManager);

      await expect(
        service.setPermissions(actor, 'mgr-2', { permissions: ['inbox'] }),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
