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
      sid: 'session-123',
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
      sid: 'session-123',
      tenant: { id: 'tenant-123', name: 'Test Shop', isActive: true },
    });
    expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'user-123',
          refreshTokens: {
            some: {
              sessionId: 'session-123',
              revokedAt: null,
              expiresAt: { gt: expect.any(Date) },
            },
          },
        },
      }),
    );
  });

  it('should throw UnauthorizedException when payload has no sub', async () => {
    await expect(strategy.validate({} as any)).rejects.toThrow(
      new UnauthorizedException('Token xác thực không hợp lệ.'),
    );
  });

  it('should throw UnauthorizedException when the login session is no longer active', async () => {
    mockPrismaService.user.findUnique.mockResolvedValue(null);

    await expect(
      strategy.validate({
        sub: 'user-123',
        email: 'test@test.com',
        tenantId: 't1',
        role: 'staff',
        sid: 'revoked-session',
      }),
    ).rejects.toThrow(new UnauthorizedException('Phiên đăng nhập không còn hiệu lực. Vui lòng đăng nhập lại.'));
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
      strategy.validate({
        sub: 'blocked-user',
        email: 'blocked@example.com',
        tenantId: 'tenant-1',
        role: 'staff',
        sid: 'session-123',
      }),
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
      strategy.validate({
        sub: 'user-2',
        email: 'user2@example.com',
        tenantId: 'tenant-blocked',
        role: 'orgadmin',
        sid: 'session-123',
      }),
    ).rejects.toThrow(
      new UnauthorizedException('Doanh nghiệp của bạn đã bị tạm ngưng hoạt động. Vui lòng liên hệ quản trị viên.'),
    );
  });

  it('should allow superadmin even when associated tenant is inactive', async () => {
    mockPrismaService.user.findUnique.mockResolvedValue({
      id: 'super-user',
      email: 'superadmin@vichat.vn',
      tenantId: 'tenant-sys',
      isActive: true,
      role: { name: 'superadmin' },
      tenant: { id: 'tenant-sys', name: 'System', isActive: false },
    });

    const result = await strategy.validate({
      sub: 'super-user',
      email: 'superadmin@vichat.vn',
      tenantId: 'tenant-sys',
      role: 'superadmin',
      sid: 'session-super',
    });

    expect(result.role).toBe('superadmin');
    expect(result.userId).toBe('super-user');
  });
});
