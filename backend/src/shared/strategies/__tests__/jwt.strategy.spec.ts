import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtStrategy, JwtPayload } from '../jwt.strategy';
import { PrismaService } from '../../../infra/prisma.service';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;
  let mockConfigService: Partial<ConfigService>;
  let mockPrismaService: any;

  beforeEach(() => {
    mockConfigService = {
      get: jest.fn().mockReturnValue('test-jwt-secret-key-12345'),
    };

    mockPrismaService = {
      user: {
        findUnique: jest.fn(),
      },
    };

    strategy = new JwtStrategy(
      mockConfigService as ConfigService,
      mockPrismaService as PrismaService,
    );
  });

  it('should be defined', () => {
    expect(strategy).toBeDefined();
  });

  it('should validate and return user context for active user with active tenant', async () => {
    const payload: JwtPayload = {
      sub: 'user-123',
      email: 'user@example.com',
      tenantId: 'tenant-123',
      role: 'orgadmin',
    };

    mockPrismaService.user.findUnique.mockResolvedValue({
      id: 'user-123',
      email: 'user@example.com',
      tenantId: 'tenant-123',
      isActive: true,
      role: { name: 'orgadmin' },
      tenant: { id: 'tenant-123', name: 'Test Shop', isActive: true },
    });

    const result = await strategy.validate(payload);

    expect(result).toEqual({
      id: 'user-123',
      userId: 'user-123',
      sub: 'user-123',
      email: 'user@example.com',
      tenantId: 'tenant-123',
      role: 'orgadmin',
      tenant: { id: 'tenant-123', name: 'Test Shop', isActive: true },
    });
  });

  it('should throw UnauthorizedException when payload has no sub', async () => {
    await expect(strategy.validate({} as any)).rejects.toThrow(
      new UnauthorizedException('Token xác thực không hợp lệ.'),
    );
  });

  it('should throw UnauthorizedException when user does not exist in DB', async () => {
    mockPrismaService.user.findUnique.mockResolvedValue(null);

    await expect(
      strategy.validate({ sub: 'non-existent-user', email: 'test@test.com', tenantId: 't1', role: 'staff' }),
    ).rejects.toThrow(new UnauthorizedException('Tài khoản không tồn tại trong hệ thống.'));
  });

  it('should throw UnauthorizedException when user is blocked (isActive = false)', async () => {
    mockPrismaService.user.findUnique.mockResolvedValue({
      id: 'blocked-user',
      email: 'blocked@example.com',
      tenantId: 'tenant-1',
      isActive: false,
      role: { name: 'staff' },
      tenant: { id: 'tenant-1', name: 'Shop A', isActive: true },
    });

    await expect(
      strategy.validate({ sub: 'blocked-user', email: 'blocked@example.com', tenantId: 'tenant-1', role: 'staff' }),
    ).rejects.toThrow(
      new UnauthorizedException('Tài khoản đã bị khóa hoặc vô hiệu hóa. Vui lòng liên hệ quản trị viên.'),
    );
  });

  it('should throw UnauthorizedException when tenant is blocked (tenant.isActive = false)', async () => {
    mockPrismaService.user.findUnique.mockResolvedValue({
      id: 'user-2',
      email: 'user2@example.com',
      tenantId: 'tenant-blocked',
      isActive: true,
      role: { name: 'orgadmin' },
      tenant: { id: 'tenant-blocked', name: 'Shop Blocked', isActive: false },
    });

    await expect(
      strategy.validate({ sub: 'user-2', email: 'user2@example.com', tenantId: 'tenant-blocked', role: 'orgadmin' }),
    ).rejects.toThrow(
      new UnauthorizedException('Doanh nghiệp của bạn đã bị tạm ngưng hoạt động. Vui lòng liên hệ quản trị viên.'),
    );
  });
});
