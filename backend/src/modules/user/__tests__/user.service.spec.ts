import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { UnauthorizedException } from '@nestjs/common';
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
    const activeRecord = {
      id: 'a11353b8-619d-470c-89a8-69932cd260a0',
      sessionId: 'b11353b8-619d-470c-89a8-69932cd260a0',
      tokenHash: 'current-hash',
      createdAt: new Date(now),
      expiresAt: new Date(now + 60_000),
      revokedAt: null,
      userAgent: 'Mozilla/5.0 Chrome/120',
      ip: '127.0.0.1',
    };
    const inactiveRecord = {
      id: 'c11353b8-619d-470c-89a8-69932cd260a0',
      sessionId: 'b11353b8-619d-470c-89a8-69932cd260a0',
      tokenHash: 'old-hash',
      createdAt: new Date(now - 60_000),
      expiresAt: new Date(now + 60_000),
      revokedAt: new Date(now - 1_000),
      userAgent: 'Mozilla/5.0 Chrome/120',
      ip: '127.0.0.1',
    };

    // 1) active records query, 2) inactive page query, 3) sibling fetch
    mockPrisma.refreshToken.findMany
      .mockResolvedValueOnce([activeRecord])
      .mockResolvedValueOnce([inactiveRecord])
      .mockResolvedValueOnce([inactiveRecord]);

    const { sessions, nextCursor } = await service.listSessions(
      profileUser.id,
      'b11353b8-619d-470c-89a8-69932cd260a0',
    );

    expect(nextCursor).toBeNull();
    expect(sessions).toEqual([
      expect.objectContaining({
        id: 'b11353b8-619d-470c-89a8-69932cd260a0',
        status: 'active',
        canRevoke: true,
        isCurrent: true,
      }),
    ]);
  });

  it('returns nextCursor when there are more inactive sessions than the requested limit', async () => {
    const now = Date.now();
    // limit (default 50) + 1 inactive records: triggers hasMore
    const page = Array.from({ length: 51 }, (_, i) => ({
      id: `tok-${i}`,
      sessionId: `sess-${i}`,
      createdAt: new Date(now - i * 1000),
      expiresAt: new Date(now - 60_000),
      revokedAt: new Date(now - 60_000),
      userAgent: 'UA',
      ip: '1.2.3.4',
    }));

    mockPrisma.refreshToken.findMany
      .mockResolvedValueOnce([]) // active
      .mockResolvedValueOnce(page) // inactive page (51 records)
      .mockResolvedValueOnce(page.slice(0, 50)); // siblings for distinct sessionIds

    const { sessions, nextCursor } = await service.listSessions(profileUser.id);

    expect(sessions.length).toBe(50);
    expect(nextCursor).toBe('tok-49');
    // First findMany (active) should NOT have taken/used cursor
    expect(mockPrisma.refreshToken.findMany.mock.calls[0][0]).not.toHaveProperty('cursor');
    expect(mockPrisma.refreshToken.findMany.mock.calls[1][0]).toHaveProperty('take', 51);
    expect(mockPrisma.refreshToken.findMany.mock.calls[1][0]).not.toHaveProperty('cursor');
  });

  it('passes cursor through to the inactive query and skips the cursor record', async () => {
    mockPrisma.refreshToken.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);

    await service.listSessions(profileUser.id, undefined, { cursor: 'cursor-xyz' });

    const inactiveArgs = mockPrisma.refreshToken.findMany.mock.calls[1][0];
    expect(inactiveArgs).toHaveProperty('cursor', { id: 'cursor-xyz' });
    expect(inactiveArgs).toHaveProperty('skip', 1);
  });

  it('clamps the limit to [1, 100]', async () => {
    mockPrisma.refreshToken.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);

    await service.listSessions(profileUser.id, undefined, { limit: 9999 });

    expect(mockPrisma.refreshToken.findMany.mock.calls[1][0]).toHaveProperty('take', 101);
  });

  it('skips the siblings query when the page has no inactive records', async () => {
    mockPrisma.refreshToken.findMany
      .mockResolvedValueOnce([{
        id: 'active-only',
        sessionId: 'sess-a',
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 60_000),
        revokedAt: null,
        userAgent: 'UA',
        ip: null,
      }])
      .mockResolvedValueOnce([]); // empty inactive page

    const { sessions, nextCursor } = await service.listSessions(profileUser.id);

    expect(nextCursor).toBeNull();
    expect(sessions).toHaveLength(1);
    // Only 2 findMany calls expected (active + inactive page), no siblings
    expect(mockPrisma.refreshToken.findMany).toHaveBeenCalledTimes(2);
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

  describe('deleteExpiredSession', () => {
    it('throws NotFoundException when session does not exist', async () => {
      mockPrisma.refreshToken.findMany.mockResolvedValue([]);

      await expect(
        service.deleteExpiredSession(profileUser.id, 'non-existent-session'),
      ).rejects.toThrow('Phiên đăng nhập không tồn tại');
    });

    it('throws BadRequestException when session is still active', async () => {
      mockPrisma.refreshToken.findMany.mockResolvedValue([
        {
          id: 'token-1',
          revokedAt: null,
          expiresAt: new Date(Date.now() + 60_000),
        },
      ]);

      await expect(
        service.deleteExpiredSession(profileUser.id, 'active-session'),
      ).rejects.toThrow('Chỉ có thể xoá phiên đã đăng xuất hoặc hết hạn');
    });

    it('deletes session tokens when session is revoked or expired', async () => {
      mockPrisma.refreshToken.findMany.mockResolvedValue([
        {
          id: 'token-1',
          revokedAt: new Date(Date.now() - 1000),
          expiresAt: new Date(Date.now() + 60_000),
        },
      ]);
      mockPrisma.refreshToken.deleteMany.mockResolvedValue({ count: 1 });

      await service.deleteExpiredSession(profileUser.id, 'revoked-session');

      expect(mockPrisma.refreshToken.deleteMany).toHaveBeenCalledWith({
        where: {
          userId: profileUser.id,
          sessionId: 'revoked-session',
        },
      });
    });
  });

    describe('deleteAllExpiredSessions', () => {
    it('deletes all expired or revoked tokens for user', async () => {
      mockPrisma.refreshToken.deleteMany.mockResolvedValue({ count: 5 });

      const result = await service.deleteAllExpiredSessions(profileUser.id);

      expect(result).toEqual({ deletedCount: 5 });
      expect(mockPrisma.refreshToken.deleteMany).toHaveBeenCalledWith({
        where: {
          userId: profileUser.id,
          OR: [
            { revokedAt: { not: null } },
            { expiresAt: { lte: expect.any(Date) } },
          ],
        },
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
          currentPassword: 'WrongPassword',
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
