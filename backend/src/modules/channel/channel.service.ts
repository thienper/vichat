import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { ActorScope } from '../staff/staff-scope';
import { BridgeRegistry } from './contracts/bridge-registry.service';
import {
  isFriendsListCapable,
  isQrLoginCapable,
} from './contracts/channel-bridge.interface';
import { InitQrSessionResponseDto, QrSessionStatusResponseDto } from './dto/qr-session.dto';
import { ChannelResponseDto } from './dto/channel-response.dto';
import { ToggleAiDto } from './dto/toggle-ai.dto';
import { ToggleReceiveDto } from './dto/toggle-receive.dto';
import { ToggleReceiveGroupDto } from './dto/toggle-receive-group.dto';

@Injectable()
export class ChannelService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly bridgeRegistry: BridgeRegistry,
  ) {}

  /**
   * Lấy danh sách kênh chat của tenant.
   * KHÔNG gọi validateSession() mỗi request để tránh tạo session xung đột & tốn tài nguyên.
   * Chỉ kiểm tra nhanh qua active listener map (O(1) in-memory) + DB isConnected.
   *
   * Với per-channel access control:
   *   - scope=undefined/empty → OrgAdmin full, Manager/Staff chỉ thấy kênh mình có quyền
   *   - scope='all'           → OrgAdmin/Manager xem tất cả (dùng cho modal Quyền kênh)
   *                             Staff KHÔNG được phép (service tự throw 403)
   */
  async getChannels(
    tenantId: string,
    actor?: { id: string; tenantId: string; role: 'orgadmin' | 'manager' | 'staff' },
    accessibleChannelIds?: string[] | null,
    scope?: 'all',
  ): Promise<ChannelResponseDto[]> {
    const where: any = { tenantId };
    if (scope === 'all') {
      if (actor?.role === 'staff') {
        throw new ForbiddenException('Chỉ quản lý mới được xem tất cả kênh');
      }
    } else if (accessibleChannelIds !== undefined && accessibleChannelIds !== null) {
      if (accessibleChannelIds.length === 0) {
        return [];
      }
      where.id = { in: accessibleChannelIds };
    }

    const channels = await this.prisma.channel.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return channels.map((c) => {
      const bridge = this.bridgeRegistry.tryGet(c.platform);
      let isConnected = c.isConnected;

      // Với platform có persistent listener (Zalo, Telegram): trạng thái kết nối thực tế phụ thuộc vào active listener
      if (c.platform === 'zalo' || c.platform === 'telegram') {
        const hasCredentials = !!(c.encryptedToken || c.encryptedCookie);
        const isActive = bridge ? bridge.isActive(c.id) : false;
        isConnected = hasCredentials ? isActive : false;

        // Nếu DB đang lưu true nhưng thực tế listener đã mất kết nối -> tự động đồng bộ DB
        if (c.isConnected && !isConnected) {
          Promise.resolve(
            this.prisma.channel.update({
              where: { id: c.id },
              data: { isConnected: false },
            }),
          ).catch(() => {});
        }
      }

      return {
        id: c.id,
        tenantId: c.tenantId,
        platform: c.platform,
        name: c.name,
        uid: c.uid,
        avatarUrl: c.avatarUrl,
        isConnected,
        receiveMessages: c.receiveMessages ?? true,
        receiveGroupMessages: c.receiveGroupMessages ?? true,
        aiEnabled: c.aiEnabled,
        aiLevel: c.aiLevel,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      };
    });
  }

  /**
   * Kiểm tra phiên đăng nhập thực tế của TOÀN BỘ kênh chat trong tenant
   * Chạy validateSession song song cho tất cả channels và đồng bộ vào DB
   */
  async checkAllChannelsStatus(
    tenantId: string,
    actor?: { id: string; tenantId: string; role: 'orgadmin' | 'manager' | 'staff' },
    accessibleChannelIds?: string[] | null,
  ): Promise<ChannelResponseDto[]> {
    const where: any = { tenantId };
    if (accessibleChannelIds !== undefined && accessibleChannelIds !== null) {
      if (accessibleChannelIds.length === 0) {
        return [];
      }
      where.id = { in: accessibleChannelIds };
    }

    const channels = await this.prisma.channel.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    const validationResults = await Promise.allSettled(
      channels.map(async (c) => {
        const bridge = this.bridgeRegistry.tryGet(c.platform);
        const isValid = bridge ? await bridge.validateSession(c) : c.isConnected;

        if (c.isConnected !== isValid) {
          await this.prisma.channel.update({
            where: { id: c.id },
            data: { isConnected: isValid },
          });
        }

        return {
          id: c.id,
          tenantId: c.tenantId,
          platform: c.platform,
          name: c.name,
          uid: c.uid,
          avatarUrl: c.avatarUrl,
          isConnected: isValid,
          receiveMessages: c.receiveMessages ?? true,
          receiveGroupMessages: c.receiveGroupMessages ?? true,
          aiEnabled: c.aiEnabled,
          aiLevel: c.aiLevel,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
        };
      }),
    );

    return validationResults.map((res, index) => {
      if (res.status === 'fulfilled') {
        return res.value;
      }
      const c = channels[index];
      return {
        id: c.id,
        tenantId: c.tenantId,
        platform: c.platform,
        name: c.name,
        uid: c.uid,
        avatarUrl: c.avatarUrl,
        isConnected: false,
        receiveMessages: c.receiveMessages ?? true,
        receiveGroupMessages: c.receiveGroupMessages ?? true,
        aiEnabled: c.aiEnabled,
        aiLevel: c.aiLevel,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      };
    });
  }

  /**
   * Khởi tạo phiên kết nối QR Zalo
   */
  async createZaloQrSession(tenantId: string): Promise<InitQrSessionResponseDto> {
    const bridge = this.bridgeRegistry.get('zalo');
    if (!isQrLoginCapable(bridge)) throw new NotFoundException('Zalo không hỗ trợ đăng nhập QR');
    return bridge.startQrSession(tenantId);
  }

  /**
   * Lấy trạng thái phiên kết nối QR Zalo
   */
  getZaloQrStatus(sessionId: string): QrSessionStatusResponseDto {
    const bridge = this.bridgeRegistry.get('zalo');
    if (!isQrLoginCapable(bridge)) throw new NotFoundException('Zalo không hỗ trợ đăng nhập QR');
    return bridge.getSessionStatus(sessionId);
  }

  /**
   * Khởi tạo phiên kết nối QR Telegram
   */
  async createTelegramQrSession(tenantId: string): Promise<InitQrSessionResponseDto> {
    const bridge = this.bridgeRegistry.get('telegram');
    if (!isQrLoginCapable(bridge)) throw new NotFoundException('Telegram không hỗ trợ đăng nhập QR');
    return bridge.startQrSession(tenantId);
  }

  /**
   * Lấy trạng thái phiên kết nối QR Telegram
   */
  getTelegramQrStatus(sessionId: string): QrSessionStatusResponseDto {
    const bridge = this.bridgeRegistry.get('telegram');
    if (!isQrLoginCapable(bridge)) throw new NotFoundException('Telegram không hỗ trợ đăng nhập QR');
    return bridge.getSessionStatus(sessionId);
  }

  /**
   * Lấy danh sách bạn bè Zalo của kênh
   */
  async getZaloFriends(tenantId: string, channelId: string): Promise<any[]> {
    const channel = await this.prisma.channel.findFirst({
      where: { id: channelId, tenantId, platform: 'zalo' },
    });

    if (!channel || !channel.encryptedCookie) {
      throw new NotFoundException('Không tìm thấy tài khoản Zalo hoặc chưa đăng nhập');
    }

    const bridge = this.bridgeRegistry.get('zalo');
    if (!isFriendsListCapable(bridge)) throw new NotFoundException('Zalo không hỗ trợ lấy danh sách bạn bè');
    return bridge.getFriends(channel);
  }

  /**
   * Bật/Tắt nhận tin nhắn từ kênh này (Không ảnh hưởng đến session đăng nhập)
   */
  async toggleReceive(
    tenantId: string,
    channelId: string,
    actor: ActorScope,
    dto?: ToggleReceiveDto,
  ): Promise<ChannelResponseDto> {
    // BR-04: thao tác cấu hình kênh (nhận tin, AI, xóa kênh) là manager-level.
    // Trước đây chỉ FE gate qua permissions → BE bypass nếu gọi trực tiếp.
    if (actor.role !== 'orgadmin' && actor.role !== 'manager') {
      throw new ForbiddenException('Chỉ Chủ doanh nghiệp / Quản lý mới cấu hình kênh');
    }
    const channel = await this.prisma.channel.findFirst({
      where: { id: channelId, tenantId },
    });

    if (!channel) {
      throw new NotFoundException('Không tìm thấy kênh chat');
    }

    const currentReceive = (channel as any).receiveMessages !== undefined ? (channel as any).receiveMessages : true;
    const newReceiveMessages = dto?.receiveMessages !== undefined ? dto.receiveMessages : !currentReceive;

    const updated = await this.prisma.channel.update({
      where: { id: channelId },
      data: { receiveMessages: newReceiveMessages } as any,
    });

    return {
      id: updated.id,
      tenantId: updated.tenantId,
      platform: updated.platform,
      name: updated.name,
      uid: updated.uid,
      avatarUrl: updated.avatarUrl,
      isConnected: updated.isConnected,
      receiveMessages: updated.receiveMessages ?? true,
      receiveGroupMessages: updated.receiveGroupMessages ?? true,
      aiEnabled: updated.aiEnabled,
      aiLevel: updated.aiLevel,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }

  /**
   * Bật/Tắt nhận tin nhắn nhóm từ kênh này
   */
  async toggleReceiveGroup(
    tenantId: string,
    channelId: string,
    actor: ActorScope,
    dto?: ToggleReceiveGroupDto,
  ): Promise<ChannelResponseDto> {
    // BR-04: cấu hình kênh là manager-level (xem toggleReceive).
    if (actor.role !== 'orgadmin' && actor.role !== 'manager') {
      throw new ForbiddenException('Chỉ Chủ doanh nghiệp / Quản lý mới cấu hình kênh');
    }
    const channel = await this.prisma.channel.findFirst({
      where: { id: channelId, tenantId },
    });

    if (!channel) {
      throw new NotFoundException('Không tìm thấy kênh chat');
    }

    const currentReceiveGroup = channel.receiveGroupMessages ?? true;
    const newReceiveGroupMessages = dto?.receiveGroupMessages !== undefined ? dto.receiveGroupMessages : !currentReceiveGroup;

    const updated = await this.prisma.channel.update({
      where: { id: channelId },
      data: { receiveGroupMessages: newReceiveGroupMessages },
    });

    return {
      id: updated.id,
      tenantId: updated.tenantId,
      platform: updated.platform,
      name: updated.name,
      uid: updated.uid,
      avatarUrl: updated.avatarUrl,
      isConnected: updated.isConnected,
      receiveMessages: updated.receiveMessages ?? true,
      receiveGroupMessages: updated.receiveGroupMessages ?? true,
      aiEnabled: updated.aiEnabled,
      aiLevel: updated.aiLevel,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }

  /**
   * Kiểm tra phiên đăng nhập thực tế với Zalo / Telegram (Cập nhật isConnected)
   */
  async checkChannelStatus(tenantId: string, channelId: string): Promise<ChannelResponseDto> {
    const channel = await this.prisma.channel.findFirst({
      where: { id: channelId, tenantId },
    });

    if (!channel) {
      throw new NotFoundException('Không tìm thấy kênh chat');
    }

    const bridge = this.bridgeRegistry.tryGet(channel.platform);
    const isValid = bridge ? await bridge.validateSession(channel) : true;

    const updated = await this.prisma.channel.update({
      where: { id: channelId },
      data: { isConnected: isValid },
    });

    return {
      id: updated.id,
      tenantId: updated.tenantId,
      platform: updated.platform,
      name: updated.name,
      uid: updated.uid,
      avatarUrl: updated.avatarUrl,
      isConnected: updated.isConnected,
      receiveMessages: updated.receiveMessages ?? true,
      receiveGroupMessages: updated.receiveGroupMessages ?? true,
      aiEnabled: updated.aiEnabled,
      aiLevel: updated.aiLevel,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }

  /**
   * Xóa / Ngắt kết nối / Làm sạch dữ liệu kênh chat theo mode
   */
  async deleteChannel(
    tenantId: string,
    channelId: string,
    actor: ActorScope,
    mode: 'disconnect' | 'clear_data' | 'purge_all' = 'disconnect',
  ): Promise<{ success: boolean; message: string }> {
    // BR-04: xóa / ngắt kênh (đặc biệt `clear_data` / `purge_all` xóa hẳn data) là thao tác
    // phá hủy — chỉ OrgAdmin/Manager. Staff lỡ tay xóa có thể mất toàn bộ lịch sử chat với khách.
    if (actor.role !== 'orgadmin' && actor.role !== 'manager') {
      throw new ForbiddenException(
        'Chỉ Chủ doanh nghiệp / Quản lý mới ngắt / xóa được kênh chat',
      );
    }
    const channel = await this.prisma.channel.findFirst({
      where: {
        id: channelId,
        tenantId,
      },
    });

    if (!channel) {
      throw new NotFoundException('Không tìm thấy kênh chat để xóa');
    }

    const isZaloOrTele = channel.platform === 'zalo' || channel.platform === 'telegram';

    if (mode === 'disconnect') {
      // Option 1: Đăng xuất & Ngắt kết nối kênh nhưng GIỮ LẠI cuộc hội thoại
      await this.bridgeRegistry.tryGet(channel.platform)?.disconnect(channelId);

      await this.prisma.channel.update({
        where: { id: channelId },
        data: {
          isConnected: false,
          ...(isZaloOrTele ? { encryptedCookie: null, encryptedToken: null } : {}),
        },
      });

      return {
        success: true,
        message: isZaloOrTele
          ? 'Đã đăng xuất và ngắt kết nối kênh thành công. Dữ liệu các cuộc hội thoại và khách hàng được giữ nguyên.'
          : 'Đã ngắt kết nối kênh thành công. Dữ liệu các cuộc hội thoại và khách hàng được giữ nguyên.',
      };
    }

    // Lấy tất cả hội thoại liên quan đến kênh
    const convs = await this.prisma.conversation.findMany({
      where: { channelId, tenantId },
      select: { id: true, customerId: true },
    });
    const convIds = convs.map((c) => c.id);
    const custIds = convs.map((c) => c.customerId).filter(Boolean) as string[];

    if (mode === 'clear_data') {
      // Option 2: Xóa HẾT dữ liệu cuộc hội thoại, tin nhắn... nhưng GIỮ LẠI KÊNH CHAT (KHÔNG đăng xuất)
      await this.prisma.$transaction(async (tx) => {
        if (convIds.length > 0) {
          await tx.message.deleteMany({ where: { conversationId: { in: convIds } } });
          await tx.scheduledMessage.deleteMany({ where: { conversationId: { in: convIds } } });
          await tx.conversationTag.deleteMany({ where: { conversationId: { in: convIds } } });
          await tx.assignmentHistory.deleteMany({ where: { conversationId: { in: convIds } } });
          await tx.conversation.deleteMany({ where: { id: { in: convIds } } });
        }
        await tx.customerTag.deleteMany({
          where: {
            OR: [
              ...(custIds.length > 0 ? [{ customerId: { in: custIds } }] : []),
              { customer: { channelId } },
            ],
          },
        });
        await tx.customerNote.deleteMany({
          where: {
            OR: [
              ...(custIds.length > 0 ? [{ customerId: { in: custIds } }] : []),
              { customer: { channelId } },
            ],
          },
        });
        await tx.customerGroupMember.deleteMany({
          where: {
            OR: [
              ...(custIds.length > 0 ? [{ customerId: { in: custIds } }] : []),
              { customer: { channelId } },
            ],
          },
        });
        await tx.customer.deleteMany({
          where: {
            OR: [
              { channelId },
              ...(custIds.length > 0 ? [{ id: { in: custIds } }] : []),
            ],
          },
        });
      });

      return {
        success: true,
        message: 'Đã làm sạch toàn bộ dữ liệu cuộc hội thoại, tin nhắn và khách hàng của kênh này thành công. Kênh vẫn duy trì kết nối.',
      };
    }

    // Option 3: Purge ALL — Đăng xuất, xóa SẠCH dữ liệu VÀ xóa vĩnh viễn kênh
    await this.bridgeRegistry.tryGet(channel.platform)?.disconnect(channelId);

    await this.prisma.$transaction(async (tx) => {
      await tx.staffChannelAccess.deleteMany({ where: { channelId } });
      if (convIds.length > 0) {
        await tx.message.deleteMany({ where: { conversationId: { in: convIds } } });
        await tx.scheduledMessage.deleteMany({ where: { conversationId: { in: convIds } } });
        await tx.conversationTag.deleteMany({ where: { conversationId: { in: convIds } } });
        await tx.assignmentHistory.deleteMany({ where: { conversationId: { in: convIds } } });
        await tx.conversation.deleteMany({ where: { id: { in: convIds } } });
      }
      await tx.customerTag.deleteMany({
        where: {
          OR: [
            ...(custIds.length > 0 ? [{ customerId: { in: custIds } }] : []),
            { customer: { channelId } },
          ],
        },
      });
      await tx.customerNote.deleteMany({
        where: {
          OR: [
            ...(custIds.length > 0 ? [{ customerId: { in: custIds } }] : []),
            { customer: { channelId } },
          ],
        },
      });
      await tx.customerGroupMember.deleteMany({
        where: {
          OR: [
            ...(custIds.length > 0 ? [{ customerId: { in: custIds } }] : []),
            { customer: { channelId } },
          ],
        },
      });
      await tx.customer.deleteMany({
        where: {
          OR: [
            { channelId },
            ...(custIds.length > 0 ? [{ id: { in: custIds } }] : []),
          ],
        },
      });
      await tx.channel.delete({ where: { id: channelId } });
    });

    return {
      success: true,
      message: isZaloOrTele
        ? 'Đã đăng xuất và xóa vĩnh viễn kênh cùng toàn bộ dữ liệu liên quan khỏi hệ thống.'
        : 'Đã xóa vĩnh viễn kênh cùng toàn bộ dữ liệu liên quan khỏi hệ thống.',
    };
  }

  /**
   * Bật/tắt AI tự động cho kênh chat
   */
  async toggleAi(
    tenantId: string,
    channelId: string,
    actor: ActorScope,
    dto?: ToggleAiDto,
  ): Promise<ChannelResponseDto> {
    // BR-04: bật/tắt AI cũng là cấu hình kênh → manager-level (xem toggleReceive).
    if (actor.role !== 'orgadmin' && actor.role !== 'manager') {
      throw new ForbiddenException(
        'Chỉ Chủ doanh nghiệp / Quản lý mới bật/tắt AI cho kênh',
      );
    }
    const channel = await this.prisma.channel.findFirst({
      where: { id: channelId, tenantId },
    });

    if (!channel) {
      throw new NotFoundException('Không tìm thấy kênh chat');
    }

    const newAiEnabled = dto?.aiEnabled !== undefined ? dto.aiEnabled : !channel.aiEnabled;
    const newAiLevel = dto?.aiLevel !== undefined ? dto.aiLevel : (newAiEnabled ? (channel.aiLevel === 'Tắt' ? null : channel.aiLevel) : 'Tắt');

    const updated = await this.prisma.channel.update({
      where: { id: channelId },
      data: {
        aiEnabled: newAiEnabled,
        aiLevel: newAiLevel,
      },
    });

    return {
      id: updated.id,
      tenantId: updated.tenantId,
      platform: updated.platform,
      name: updated.name,
      uid: updated.uid,
      avatarUrl: updated.avatarUrl,
      isConnected: updated.isConnected,
      receiveMessages: updated.receiveMessages ?? true,
      receiveGroupMessages: updated.receiveGroupMessages ?? true,
      aiEnabled: updated.aiEnabled,
      aiLevel: updated.aiLevel,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }
}
