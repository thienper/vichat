import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { UserService } from '../user.service';
import { PrismaService } from '../../../infra/prisma.service';
import { R2Service } from '../../../infra/r2.service';
import { MediaSignService } from '../../../infra/media-sign.service';

describe('UserService', () => {
  let service: UserService;
  const mockPrisma = {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      deleteMany: jest.fn(),
    },
  };
  const mockR2 = {
    uploadFile: jest.fn(),
    deleteFile: jest.fn(),
  };
  const mockMediaSign = {
    signUrl: jest.fn((url: string) => `${url}?exp=123&sig=abc`),
    verify: jest.fn(() => true),
  };

  const profileUser = {
    id: '709353b8-619d-470c-89a8-69932cd260a0',
    tenantId: 'tenant-1',
    username: 'tester',
    email: 'tester@example.com',
    displayName: 'Người kiểm thử',
    phone: '0900000000',
    avatarUrl: 'https://r2.example/users/avatar.jpg',
    avatarKey: 'users/user-1/avatars/old.jpg',
    tenant: { name: 'Công ty kiểm thử' },
    role: { name: 'staff' },
  };
  let passwordHash: string;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: R2Service, useValue: mockR2 },
        { provide: MediaSignService, useValue: mockMediaSign },
      ],
    }).compile();
    service = module.get<UserService>(UserService);
    passwordHash = await bcrypt.hash('CorrectPassword1', 10);
    jest.clearAllMocks();
    // Reset mock implementations on nested prisma tables so queues from previous
    // tests don't leak — `clearAllMocks()` only clears history, not queued returns.
    (mockPrisma.refreshToken.findMany as jest.Mock).mockReset();
    (mockPrisma.refreshToken.findFirst as jest.Mock).mockReset();
    (mockPrisma.refreshToken.updateMany as jest.Mock).mockReset();
    (mockPrisma.refreshToken.deleteMany as jest.Mock).mockReset();
    mockR2.deleteFile.mockResolvedValue(true);
  });

  it('rejects profile changes when the current password is incorrect', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({ passwordHash });

    await expect(service.updateProfile(profileUser.id, {
      displayName: 'Tên mới',
      currentPassword: 'wrong-password',
    })).rejects.toBeInstanceOf(UnauthorizedException);
    expect(mockPrisma.user.update).not.toHaveBeenCalled();
  });

  it('replaces an avatar in R2 then removes the owned previous object', async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce({ avatarKey: profileUser.avatarKey })
      .mockResolvedValueOnce(profileUser);
    mockR2.uploadFile.mockResolvedValue('https://r2.example/users/user-1/avatars/new.jpg');
    mockPrisma.user.update.mockResolvedValue(profileUser);

    const profile = await service.replaceAvatar(profileUser.id, {
      buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
      mimetype: 'image/jpeg',
    });

    expect(mockR2.uploadFile).toHaveBeenCalledWith(
      expect.stringMatching(/^users\/.+\/avatars\/.+\.jpg$/),
      expect.any(Buffer),
      'image/jpeg',
    );
    expect(mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: profileUser.id },
      data: expect.objectContaining({
        avatarUrl: 'https://r2.example/users/user-1/avatars/new.jpg',
        avatarKey: expect.stringMatching(/^users\/.+\/avatars\/.+\.jpg$/),
      }),
    });
    expect(mockR2.deleteFile).toHaveBeenCalledWith(profileUser.avatarKey);
    expect(profile.avatarUrl).toBe(mockMediaSign.signUrl(profileUser.avatarUrl));
  });

  it('clears the avatar reference before deleting its owned R2 object', async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce({ avatarKey: profileUser.avatarKey })
      .mockResolvedValueOnce({ ...profileUser, avatarUrl: null, avatarKey: null });
    mockPrisma.user.update.mockResolvedValue(profileUser);

    await service.deleteAvatar(profileUser.id);

    expect(mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: profileUser.id },
      data: { avatarUrl: null, avatarKey: null },
    });
    expect(mockR2.deleteFile).toHaveBeenCalledWith(profileUser.avatarKey);
  });

  it('groups rotated refresh tokens into one device session and exposes its active state', async () => {
    const now = Date.now();
    const latest = {
      id: 'a11353b8-619d-470c-89a8-69932cd260a0',
      sessionId: 'b11353b8-619d-470c-89a8-69932cd260a0',
      tokenHash: 'current-hash',
      createdAt: new Date(now),
      expiresAt: new Date(now + 60_000),
      revokedAt: null,
      userAgent: 'Mozilla/5.0 Chrome/120',
      ip: '127.0.0.1',
    };
    const older = {
      ...latest,
      id: 'd11353b8-619d-470c-89a8-69932cd260a0',
      tokenHash: 'older-hash',
      createdAt: new Date(now - 30_000),
    };

    mockPrisma.refreshToken.findMany.mockResolvedValueOnce([latest, older]);

    const sessions = await service.listSessions(
      profileUser.id,
      'b11353b8-619d-470c-89a8-69932cd260a0',
    );

    expect(sessions).toEqual([
      expect.objectContaining({
        id: 'b11353b8-619d-470c-89a8-69932cd260a0',
        status: 'active',
        isCurrent: true,
        canRevoke: false,
        canDelete: false,
      }),
    ]);
    // The findMany uses the composite filter that hides revoked/expired rows.
    const args = mockPrisma.refreshToken.findMany.mock.calls[0][0];
    expect(args.where).toEqual({
      userId: profileUser.id,
      revokedAt: null,
      expiresAt: { gt: expect.any(Date) },
    });
  });

  it('marks non-current sessions as revokable', async () => {
    const now = Date.now();
    mockPrisma.refreshToken.findMany.mockResolvedValueOnce([
      {
        id: 'token-current',
        sessionId: 'sid-current',
        createdAt: new Date(now),
        expiresAt: new Date(now + 60_000),
        revokedAt: null,
        userAgent: 'Chrome',
        ip: '1.2.3.4',
      },
      {
        id: 'token-other',
        sessionId: 'sid-other',
        createdAt: new Date(now - 60_000),
        expiresAt: new Date(now + 60_000),
        revokedAt: null,
        userAgent: 'Firefox',
        ip: '5.6.7.8',
      },
    ]);

    const sessions = await service.listSessions(profileUser.id, 'sid-current');

    expect(sessions).toHaveLength(2);
    const current = sessions.find((s) => s.id === 'sid-current');
    const other = sessions.find((s) => s.id === 'sid-other');
    expect(current).toMatchObject({ isCurrent: true, canRevoke: false });
    expect(other).toMatchObject({ isCurrent: false, canRevoke: true });
  });

  it('revokes every still-valid token belonging to the requested login session', async () => {
    mockPrisma.refreshToken.findFirst.mockResolvedValue({
      sessionId: 'b11353b8-619d-470c-89a8-69932cd260a0',
    });

    await service.revokeSession(profileUser.id, 'b11353b8-619d-470c-89a8-69932cd260a0');

    expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: {
        userId: profileUser.id,
        sessionId: 'b11353b8-619d-470c-89a8-69932cd260a0',
        revokedAt: null,
      },
      data: { revokedAt: expect.any(Date) },
    });
  });

  describe('revokeAllOtherSessions', () => {
    it('throws BadRequestException when no current sessionId is supplied', async () => {
      await expect(
        service.revokeAllOtherSessions(profileUser.id, ''),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(mockPrisma.refreshToken.updateMany).not.toHaveBeenCalled();
    });

    it('returns the count of non-current rows that were revoked', async () => {
      mockPrisma.refreshToken.updateMany.mockResolvedValue({ count: 3 });

      const result = await service.revokeAllOtherSessions(
        profileUser.id,
        'sid-current',
      );

      expect(result).toEqual({ revokedCount: 3 });
      expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalledWith({
        where: {
          userId: profileUser.id,
          sessionId: { not: 'sid-current' },
          revokedAt: null,
        },
        data: { revokedAt: expect.any(Date) },
      });
    });
  });

  describe('changePassword', () => {
    it('throws BadRequestException when new password matches current password', async () => {
      await expect(
        service.changePassword(profileUser.id, {
          currentPassword: 'SamePassword1',
          newPassword: 'SamePassword1',
        }),
      ).rejects.toThrow('Mật khẩu mới không được trùng với mật khẩu hiện tại');
    });

    it('throws NotFoundException when user does not exist', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.changePassword('unknown-id', {
          currentPassword: 'OldPassword1',
          newPassword: 'NewPassword1',
        }),
      ).rejects.toThrow('Không tìm thấy tài khoản');
    });

    it('throws UnauthorizedException when current password is wrong', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ passwordHash });

      await expect(
        service.changePassword(profileUser.id, {
          currentPassword: 'WrongPassword1',
          newPassword: 'NewPassword1',
        }),
      ).rejects.toThrow('Mật khẩu hiện tại không chính xác');
    });

    it('updates passwordHash when current password is valid', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ passwordHash });
      mockPrisma.user.update.mockResolvedValue({ ...profileUser });

      const result = await service.changePassword(profileUser.id, {
        currentPassword: 'CorrectPassword1',
        newPassword: 'BrandNewPassword1',
      });

      expect(result).toEqual({ success: true, message: 'Đổi mật khẩu thành công' });
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: profileUser.id },
        data: { passwordHash: expect.any(String) },
      });
    });
  });
});
