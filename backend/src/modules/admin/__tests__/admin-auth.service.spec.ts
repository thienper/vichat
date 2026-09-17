import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AdminAuthService } from '../auth/admin-auth.service';
import { PrismaService } from '../../../infra/prisma.service';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';

describe('AdminAuthService', () => {
  let service: AdminAuthService;
  let prisma: PrismaService;
  let jwtService: JwtService;
  let auditLogService: AdminAuditLogService;

  const mockPrisma = {
    user: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
    },
    refreshToken: {
      create: jest.fn().mockResolvedValue({ id: 'rt-1' }),
      findFirst: jest.fn().mockResolvedValue(null),
    },
  };

  const mockJwt = {
    sign: jest.fn().mockReturnValue('mock-jwt-token'),
  };

  const mockAuditLog = {
    log: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminAuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwt },
        { provide: AdminAuditLogService, useValue: mockAuditLog },
      ],
    }).compile();

    service = module.get<AdminAuthService>(AdminAuthService);
    prisma = module.get<PrismaService>(PrismaService);
    jwtService = module.get<JwtService>(JwtService);
    auditLogService = module.get<AdminAuditLogService>(AdminAuditLogService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('login', () => {
    it('should throw UnauthorizedException if user not found', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);

      await expect(
        service.login({ email: 'unknown@vichat.vn', password: 'password' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw ForbiddenException if user role is not superadmin', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({
        id: 'u-1',
        email: 'staff@store.vn',
        passwordHash: 'hash',
        isActive: true,
        role: { name: 'staff' },
      });

      await expect(
        service.login({ email: 'staff@store.vn', password: 'password' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should successfully authenticate superadmin and return token', async () => {
      const passwordHash = await bcrypt.hash('secret123', 10);
      mockPrisma.user.findFirst.mockResolvedValue({
        id: 'super-1',
        email: 'superadmin@vichat.vn',
        displayName: 'Super Admin',
        passwordHash,
        isActive: true,
        avatarUrl: null,
        tenantId: 'tenant-1',
        role: { name: 'superadmin' },
      });

      const result = await service.login({
        email: 'superadmin@vichat.vn',
        password: 'secret123',
      });

      expect(result.accessToken).toBe('mock-jwt-token');
      expect(result.user.role).toBe('superadmin');
      expect(result.user.email).toBe('superadmin@vichat.vn');
      expect(mockPrisma.refreshToken.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: 'super-1',
            sessionId: expect.any(String),
            tokenHash: expect.any(String),
          }),
        }),
      );
      expect(mockJwt.sign).toHaveBeenCalledWith(
        expect.objectContaining({
          sub: 'super-1',
          email: 'superadmin@vichat.vn',
          role: 'superadmin',
          sid: expect.any(String),
        }),
      );
      expect(mockAuditLog.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'ADMIN_LOGIN' }),
      );
    });
  });
});
