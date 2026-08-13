import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { ZaloBridgeService } from './zalo-bridge/zalo-bridge.service';
import { TelegramBridgeService } from './telegram-bridge/telegram-bridge.service';
import { InitQrSessionResponseDto, QrSessionStatusResponseDto } from './dto/qr-session.dto';
import { ChannelResponseDto } from './dto/channel-response.dto';
import { ToggleAiDto } from './dto/toggle-ai.dto';
import { ToggleReceiveDto } from './dto/toggle-receive.dto';
import { ToggleReceiveGroupDto } from './dto/toggle-receive-group.dto';
import { ChannelListenerService } from './channel-listener.service';

@Injectable()
export class ChannelService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly zaloBridgeService: ZaloBridgeService,
    private readonly telegramBridgeService: TelegramBridgeService,
    private readonly channelListenerService: ChannelListenerService,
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
      // Kiểm tra nhanh qua active listener (in-memory, O(1), không tạo connection mới)
      let isConnected = c.isConnected;
      if (c.platform === 'telegram' && c.encryptedToken) {
        isConnected = this.channelListenerService.isClientActive(c.id) || c.isConnected;
      } else if (c.platform === 'zalo' && c.encryptedCookie) {
        isConnected = !!this.channelListenerService.getActiveZaloApi(c.id) || c.isConnected;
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
   * Khởi tạo phiên kết nối QR Zalo
   */
  async createZaloQrSession(tenantId: string): Promise<InitQrSessionResponseDto> {
    return this.zaloBridgeService.startQrSession(tenantId);
  }

  /**
   * Lấy trạng thái phiên kết nối QR Zalo
   */
  getZaloQrStatus(sessionId: string): QrSessionStatusResponseDto {
    return this.zaloBridgeService.getSessionStatus(sessionId);
  }

  /**
   * Khởi tạo phiên kết nối QR Telegram
   */
  async createTelegramQrSession(tenantId: string): Promise<InitQrSessionResponseDto> {
    return this.telegramBridgeService.startQrSession(tenantId);
  }

  /**
   * Lấy trạng thái phiên kết nối QR Telegram
   */
  getTelegramQrStatus(sessionId: string): QrSessionStatusResponseDto {
    return this.telegramBridgeService.getSessionStatus(sessionId);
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

    return this.zaloBridgeService.getFriends(channel.encryptedCookie);
  }

  /**
   * Test gửi tin nhắn thử nghiệm Telegram
   */
  async testTelegram(tenantId: string, channelId: string): Promise<{ success: boolean; message: string }> {
    const channel = await this.prisma.channel.findFirst({
      where: { id: channelId, tenantId, platform: 'telegram' },
    });

    if (!channel || !channel.encryptedToken) {
      throw new NotFoundException('Không tìm thấy tài khoản Telegram hoặc chưa đăng nhập');
    }

    return this.telegramBridgeService.testConnection(channel.id);
  }

  /**
   * Bật/Tắt nhận tin nhắn từ kênh này (Không ảnh hưởng đến session đăng nhập)
   */
  async toggleReceive(
    tenantId: string,
    channelId: string,
    dto?: ToggleReceiveDto,
  ): Promise<ChannelResponseDto> {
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
    dto?: ToggleReceiveGroupDto,
  ): Promise<ChannelResponseDto> {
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

    let isValid = true;

    if (channel.platform === 'zalo' && channel.encryptedCookie) {
      isValid = await this.zaloBridgeService.validateSession(channel.encryptedCookie, channelId);
    } else if (channel.platform === 'telegram' && channel.encryptedToken) {
      isValid = this.channelListenerService.isClientActive(channelId)
        || await this.telegramBridgeService.validateSession(channel.encryptedToken, channelId);
    }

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
    mode: 'disconnect' | 'clear_data' | 'purge_all' = 'disconnect',
  ): Promise<{ success: boolean; message: string }> {
    const channel = await this.prisma.channel.findFirst({
      where: {
        id: channelId,
        tenantId,
      },
    });

    if (!channel) {
      throw new NotFoundException('Không tìm thấy kênh chat để xóa');
    }

    if (mode === 'disconnect') {
      // Option 1: Ngắt kết nối kênh nhưng GIỮ LẠI cuộc hội thoại
      if (channel.platform === 'zalo') {
        this.channelListenerService.stopZaloListener(channelId);
      } else if (channel.platform === 'telegram') {
        await this.channelListenerService.stopTelegramListener(channelId);
      }

      await this.prisma.channel.update({
        where: { id: channelId },
        data: { isConnected: false },
      });

      return {
        success: true,
        message: 'Đã ngắt kết nối kênh thành công. Dữ liệu các cuộc hội thoại và khách hàng được giữ nguyên.',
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
      // Option 2: Xóa HẾT dữ liệu cuộc hội thoại, tin nhắn... nhưng GIỮ LẠI KÊNH CHAT
      await this.prisma.$transaction(async (tx) => {
        if (convIds.length > 0) {
          await tx.message.deleteMany({ where: { conversationId: { in: convIds } } });
          await tx.scheduledMessage.deleteMany({ where: { conversationId: { in: convIds } } });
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
        message: 'Đã làm sạch toàn bộ dữ liệu cuộc hội thoại, tin nhắn và khách hàng của kênh này thành công.',
      };
    }

    // Option 3: Purge ALL — Xóa SẠCH cả kênh VÀ toàn bộ dữ liệu liên quan
    if (channel.platform === 'zalo') {
      this.channelListenerService.stopZaloListener(channelId);
    } else if (channel.platform === 'telegram') {
      await this.channelListenerService.stopTelegramListener(channelId);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.staffChannelAccess.deleteMany({ where: { channelId } });
      if (convIds.length > 0) {
        await tx.message.deleteMany({ where: { conversationId: { in: convIds } } });
        await tx.scheduledMessage.deleteMany({ where: { conversationId: { in: convIds } } });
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
      message: 'Đã xóa vĩnh viễn kênh chat và toàn bộ dữ liệu liên quan thành công.',
    };
  }

  /**
   * Bật/tắt AI tự động cho kênh chat
   */
  async toggleAi(
    tenantId: string,
    channelId: string,
    dto?: ToggleAiDto,
  ): Promise<ChannelResponseDto> {
    const channel = await this.prisma.channel.findFirst({
      where: { id: channelId, tenantId },
    });

    if (!channel) {
      throw new NotFoundException('Không tìm thấy kênh chat');
    }

    const newAiEnabled = dto?.aiEnabled !== undefined ? dto.aiEnabled : !channel.aiEnabled;
    const newAiLevel = dto?.aiLevel !== undefined ? dto.aiLevel : (newAiEnabled ? 'L1' : 'Tắt');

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
