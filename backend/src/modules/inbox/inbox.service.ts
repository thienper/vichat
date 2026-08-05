import { Injectable, Logger, NotFoundException, BadRequestException, Inject, forwardRef } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { R2Service } from '../../infra/r2.service';
import { ConversationResponseDto } from './dto/conversation-response.dto';
import { MessageResponseDto } from './dto/message-response.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { ZaloBridgeService } from '../channel/zalo-bridge/zalo-bridge.service';
import { TelegramBridgeService } from '../channel/telegram-bridge/telegram-bridge.service';
import { FbBridgeService } from '../channel/fb-bridge/fb-bridge.service';

@Injectable()
export class InboxService {
  private readonly logger = new Logger(InboxService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly r2Service: R2Service,
    @Inject(forwardRef(() => ZaloBridgeService))
    private readonly zaloBridgeService: ZaloBridgeService,
    @Inject(forwardRef(() => TelegramBridgeService))
    private readonly telegramBridgeService: TelegramBridgeService,
    @Inject(forwardRef(() => FbBridgeService))
    private readonly fbBridgeService: FbBridgeService,
  ) {}

  /**
   * Lấy danh sách hội thoại của tenant
   */
  async getConversations(
    tenantId: string,
    channelId?: string,
    platform?: string,
    search?: string,
    filterTab?: string,
    tagId?: string,
  ): Promise<ConversationResponseDto[]> {
    const where: any = { tenantId, isDeleted: false };

    if (channelId && channelId !== 'all') {
      where.channelId = channelId;
    }
    if (platform && platform !== 'all') {
      where.platform = platform;
    }

    if (filterTab === 'unread') {
      where.unreadCount = { gt: 0 };
    } else if (filterTab === 'pinned') {
      where.isPinned = true;
    } else if (filterTab === 'group') {
      where.isGroup = true;
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { lastMessageText: { contains: search, mode: 'insensitive' } },
      ];
    }

    const conversations = await this.prisma.conversation.findMany({
      where,
      orderBy: [
        { isPinned: 'desc' },
        { lastMessageAt: 'desc' },
      ],
    });

    // Lấy thông tin khách hàng đi kèm
    const customerIds = conversations.map((c) => c.customerId).filter(Boolean) as string[];
    const customers = customerIds.length > 0
      ? await this.prisma.customer.findMany({ where: { id: { in: customerIds } } })
      : [];

    const customerMap = new Map(customers.map((cust) => [cust.id, cust]));

    return conversations.map((c: any) => {
      const cust = c.customerId ? customerMap.get(c.customerId) : null;
      return {
        id: c.id,
        tenantId: c.tenantId,
        channelId: c.channelId,
        customerId: c.customerId,
        platform: c.platform,
        remoteId: c.remoteId,
        title: c.title || cust?.name || (c.isGroup ? 'Nhóm Chat' : 'Khách hàng'),
        isGroup: !!c.isGroup,
        tags: (c.tags as string[]) || [],
        lastMessageAt: c.lastMessageAt || c.updatedAt,
        lastMessageText: c.lastMessageText || '',
        unreadCount: c.unreadCount,
        isPinned: !!c.isPinned,
        isArchived: !!c.isArchived,
        isMuted: !!c.isMuted,
        createdAt: c.createdAt || new Date(),
        updatedAt: c.updatedAt || new Date(),
        customer: cust
          ? {
              id: cust.id,
              name: cust.name,
              phone: cust.phone,
              avatarUrl: cust.avatarUrl,
              platform: cust.platform,
              remoteId: cust.remoteId,
            }
          : undefined,
      };
    });
  }

  /**
   * Ghim / Bỏ ghim cuộc hội thoại
   */
  async togglePin(tenantId: string, conversationId: string): Promise<ConversationResponseDto> {
    const conversation: any = await this.prisma.conversation.findFirst({
      where: { id: conversationId, tenantId },
    });

    if (!conversation) {
      throw new NotFoundException('Không tìm thấy cuộc hội thoại');
    }

    const updated = await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { isPinned: !conversation.isPinned },
    });

    return (await this.getConversations(tenantId)).find((c) => c.id === updated.id)!;
  }

  /**
   * Tắt / Mở nhận tin nhắn riêng cho cuộc hội thoại này
   */
  async toggleMute(tenantId: string, conversationId: string): Promise<ConversationResponseDto> {
    const conversation: any = await this.prisma.conversation.findFirst({
      where: { id: conversationId, tenantId },
    });

    if (!conversation) {
      throw new NotFoundException('Không tìm thấy cuộc hội thoại');
    }

    const updated = await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { isMuted: !conversation.isMuted },
    });

    return (await this.getConversations(tenantId)).find((c) => c.id === updated.id)!;
  }

  /**
   * Cập nhật nhãn (tags) cho cuộc hội thoại
   */
  async updateTags(
    tenantId: string,
    conversationId: string,
    tags: string[],
  ): Promise<ConversationResponseDto> {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, tenantId },
    });

    if (!conversation) {
      throw new NotFoundException('Không tìm thấy cuộc hội thoại');
    }

    const updated = await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { tags },
    });

    // Đồng bộ nhãn sang bảng CustomerTag nếu có thông tin khách hàng
    let customerId = conversation.customerId;
    if (!customerId && conversation.remoteId) {
      const cust = await this.prisma.customer.findFirst({
        where: { tenantId, remoteId: conversation.remoteId },
        select: { id: true },
      });
      if (cust) customerId = cust.id;
    }

    if (customerId) {
      const tagCodeToLabel: Record<string, string> = {
        new: 'Khách mới',
        contacted: 'Đã liên hệ',
        interested: 'Quan tâm',
        quoted: 'Đã báo giá',
        closed: 'Đã chốt',
        lost: 'Mất',
        vip: 'VIP',
      };

      await this.prisma.customerTag.deleteMany({
        where: { customerId },
      }).catch(() => {});

      for (const tCode of tags) {
        if (!tCode) continue;
        const tagName = tagCodeToLabel[tCode] || tCode;
        const tag = await this.prisma.tag.upsert({
          where: { tenantId_name: { tenantId, name: tagName } },
          update: {},
          create: { tenantId, name: tagName, color: '#086AD8' },
        });

        await this.prisma.customerTag.create({
          data: { customerId, tagId: tag.id },
        }).catch(() => {});
      }
    }

    return (await this.getConversations(tenantId)).find((c) => c.id === updated.id)!;
  }

  /**
   * Lấy danh sách tin nhắn của một hội thoại
   */
  async getMessages(tenantId: string, conversationId: string): Promise<MessageResponseDto[]> {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, tenantId },
    });

    if (!conversation) {
      throw new NotFoundException('Không tìm thấy cuộc hội thoại');
    }

    // Đánh dấu đã đọc
    if (conversation.unreadCount > 0) {
      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: { unreadCount: 0 },
      });
    }

    const messages = await this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
    });

    return messages.map((m) => ({
      id: m.id,
      tenantId: m.tenantId,
      conversationId: m.conversationId,
      platform: m.platform,
      remoteId: m.remoteId,
      direction: m.direction,
      contentType: m.contentType,
      content: m.content,
      mediaUrl: m.mediaUrl,
      isAiGenerated: m.isAiGenerated,
      senderName: m.senderName,
      senderAvatar: m.senderAvatar,
      createdAt: m.createdAt,
    }));
  }

  /**
   * Upload file/ảnh lên Cloudflare R2
   */
  async uploadMedia(
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string,
  ): Promise<{ mediaUrl: string; key: string }> {
    const timestamp = Date.now();
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `inbox/${timestamp}_${cleanFileName}`;

    const mediaUrl = await this.r2Service.uploadFile(key, fileBuffer, mimeType);
    return { mediaUrl, key };
  }

  /**
   * Gửi tin nhắn phản hồi tới khách hàng qua Zalo/Telegram & lưu DB
   */
  async sendMessage(tenantId: string, dto: SendMessageDto): Promise<MessageResponseDto> {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: dto.conversationId, tenantId },
    });

    if (!conversation) {
      throw new NotFoundException('Không tìm thấy cuộc hội thoại');
    }

    let channel = await this.prisma.channel.findFirst({
      where: { id: conversation.channelId, tenantId },
    });

    if (!channel) {
      const targetPlatform = conversation.platform === 'fb_official' ? 'facebook' : conversation.platform;
      channel = await this.prisma.channel.findFirst({
        where: {
          tenantId,
          platform: { in: [targetPlatform, 'fb_official', 'facebook'] },
          isConnected: true,
        },
      });

      if (channel) {
        await this.prisma.conversation.update({
          where: { id: conversation.id },
          data: { channelId: channel.id },
        });
      }
    }

    if (!channel) {
      throw new NotFoundException('Không tìm thấy kênh chat tương ứng');
    }

    if (!dto.content && !dto.mediaUrl) {
      throw new BadRequestException('Nội dung tin nhắn hoặc URL file media không được để trống');
    }

    // Tách remote ID (bỏ tiền tố group_ / user_)
    const bridgeRecipientId = conversation.remoteId.replace(/^(group_|user_)/, '');

    // Gửi tin nhắn thực tế qua API của Zalo, Telegram hoặc Facebook
    let sentSuccess = false;
    if (channel.platform === 'zalo' && channel.encryptedCookie) {
      sentSuccess = await this.zaloBridgeService.sendMessage(
        channel.encryptedCookie,
        bridgeRecipientId,
        dto.content,
        dto.mediaUrl,
      );
    } else if (channel.platform === 'telegram' && channel.encryptedToken) {
      sentSuccess = await this.telegramBridgeService.sendMessage(
        channel.encryptedToken,
        bridgeRecipientId,
        dto.content,
        dto.mediaUrl,
      );
    } else if (
      (channel.platform === 'fb_official' || channel.platform === 'facebook') &&
      channel.encryptedToken
    ) {
      sentSuccess = await this.fbBridgeService.sendMessage(
        channel.encryptedToken,
        bridgeRecipientId,
        dto.content,
        dto.mediaUrl,
      );
    }

    // Tạo bản ghi tin nhắn mới trong DB
    const message = await this.prisma.message.create({
      data: {
        tenantId,
        conversationId: conversation.id,
        platform: channel.platform,
        direction: 'outbound',
        contentType: dto.mediaUrl ? 'image' : 'text',
        content: dto.content || null,
        mediaUrl: dto.mediaUrl || null,
        senderName: channel.name,
        senderAvatar: channel.avatarUrl,
      },
    });

    // Cập nhật cuộc hội thoại
    await this.prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessageAt: new Date(),
        lastMessageText: dto.content || (dto.mediaUrl ? '[Hình ảnh/File]' : ''),
      },
    });

    return {
      id: message.id,
      tenantId: message.tenantId,
      conversationId: message.conversationId,
      platform: message.platform,
      remoteId: message.remoteId,
      direction: message.direction,
      contentType: message.contentType,
      content: message.content,
      mediaUrl: message.mediaUrl,
      isAiGenerated: message.isAiGenerated,
      senderName: message.senderName,
      senderAvatar: message.senderAvatar,
      createdAt: message.createdAt,
    };
  }

  /**
   * Tiếp nhận tin nhắn đến (inbound) từ webhook hoặc listener Zalo/Telegram
   */
  async receiveInboundMessage(params: {
    tenantId: string;
    channelId: string;
    platform: string;
    remoteCustomerUid: string;
    customerName: string;
    customerAvatar?: string;
    customerPhone?: string;
    content?: string;
    mediaUrl?: string;
    contentType?: string;
    isGroup?: boolean;
    groupId?: string;
    groupTitle?: string;
  }) {
    const {
      tenantId,
      channelId,
      platform,
      remoteCustomerUid,
      customerName,
      customerAvatar,
      customerPhone,
      content,
      mediaUrl,
      contentType = 'text',
      isGroup = false,
      groupId,
      groupTitle,
    } = params;

    // 1. Kiểm tra kênh có mở nhận tin nhắn không
    const channel = await this.prisma.channel.findFirst({
      where: { id: channelId, tenantId },
    });

    if (channel && (channel as any).receiveMessages === false) {
      this.logger.log(`Kênh ${channel.name} đang TẮT nhận tin nhắn. Bỏ qua tin nhắn này.`);
      return null;
    }

    if (isGroup && channel && channel.receiveGroupMessages === false) {
      this.logger.log(`Kênh ${channel.name} đang TẮT nhận tin nhắn nhóm. Bỏ qua tin nhắn nhóm này.`);
      return null;
    }

    const conversationRemoteId = isGroup && groupId ? `group_${groupId}` : `user_${remoteCustomerUid}`;

    // 2. Kiểm tra cuộc hội thoại có đang bị Tắt nhận tin không (isMuted = true)
    // 2. Tìm cuộc hội thoại đã tồn tại cho remoteId này để tránh trùng lặp
    let conversation: any = await this.prisma.conversation.findFirst({
      where: { tenantId, remoteId: conversationRemoteId },
    });

    if (conversation) {
      if (conversation.channelId !== channelId) {
        await this.prisma.conversation.update({
          where: { id: conversation.id },
          data: { channelId },
        });
        conversation.channelId = channelId;
      }
    } else {
      conversation = await this.prisma.conversation.findFirst({
        where: { tenantId, channelId, remoteId: conversationRemoteId },
      });
    }

    if (conversation && conversation.isMuted) {
      this.logger.log(`Cuộc hội thoại ${conversation.title} đang bị TẮT nhận tin nhắn riêng (isMuted = true). Bỏ qua.`);
      return null;
    }

    // 3. Upsert Customer (Chỉ tạo Customer nếu là chat riêng 1-on-1)
    let customerId: string | undefined = undefined;
    if (!isGroup) {
      let customer = await this.prisma.customer.findFirst({
        where: { tenantId, platform, remoteId: remoteCustomerUid },
      });

      if (!customer) {
        customer = await this.prisma.customer.create({
          data: {
            tenantId,
            channelId,
            platform,
            remoteId: remoteCustomerUid,
            name: customerName || 'Khách hàng',
            phone: customerPhone || null,
            avatarUrl: customerAvatar || null,
          },
        });
      } else if (customerName && customer.name !== customerName) {
        customer = await this.prisma.customer.update({
          where: { id: customer.id },
          data: { name: customerName, avatarUrl: customerAvatar || customer.avatarUrl },
        });
      }
      customerId = customer.id;
    }

    // 4. Upsert Conversation (Tách biệt hoàn toàn Chat Nhóm và Chat Riêng)
    const lastMsgText = content || (mediaUrl ? '[Hình ảnh/File]' : '');
    const convTitle = isGroup ? (groupTitle || `Nhóm Chat ${groupId}`) : customerName;

    if (!conversation) {
      conversation = await this.prisma.conversation.create({
        data: {
          tenantId,
          channelId,
          customerId,
          platform,
          remoteId: conversationRemoteId,
          title: convTitle,
          isGroup,
          lastMessageAt: new Date(),
          lastMessageText: lastMsgText,
          unreadCount: 1,
        },
      });
    } else {
      conversation = await this.prisma.conversation.update({
        where: { id: conversation.id },
        data: {
          lastMessageAt: new Date(),
          lastMessageText: lastMsgText,
          unreadCount: { increment: 1 },
        },
      });
    }

    // 5. Create Message
    const message = await this.prisma.message.create({
      data: {
        tenantId,
        conversationId: conversation.id,
        platform,
        direction: 'inbound',
        contentType,
        content: content || null,
        mediaUrl: mediaUrl || null,
        senderName: customerName,
        senderAvatar: customerAvatar,
      },
    });

    this.logger.log(`Received inbound message: sender=${customerName}, isGroup=${isGroup}, convId=${conversation.id}`);
    return { conversation, message };
  }

  /**
   * Lưu tin nhắn outbound do chủ kênh tự nhắn từ điện thoại / ứng dụng bên ngoài vào VieChat
   */
  async saveOutboundMessageFromExternalApp(params: {
    tenantId: string;
    channelId: string;
    platform: string;
    remoteCustomerUid: string;
    senderName?: string;
    content?: string;
    mediaUrl?: string;
    isGroup?: boolean;
    groupId?: string;
    groupTitle?: string;
  }) {
    const {
      tenantId,
      channelId,
      platform,
      remoteCustomerUid,
      senderName,
      content,
      mediaUrl,
      isGroup = false,
      groupId,
      groupTitle,
    } = params;

    const conversationRemoteId = isGroup && groupId ? `group_${groupId}` : `user_${remoteCustomerUid}`;

    let conversation: any = await this.prisma.conversation.findFirst({
      where: { tenantId, remoteId: conversationRemoteId },
    });

    if (!conversation) return null;

    const lastMsgText = content || (mediaUrl ? '[Hình ảnh/File]' : '');
    await this.prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessageAt: new Date(),
        lastMessageText: lastMsgText,
      },
    });

    const message = await this.prisma.message.create({
      data: {
        tenantId,
        conversationId: conversation.id,
        platform,
        direction: 'outbound',
        contentType: mediaUrl ? 'image' : 'text',
        content: content || null,
        mediaUrl: mediaUrl || null,
        senderName: senderName || 'Chủ tài khoản',
      },
    });

    return message;
  }

  /**
   * Xóa mềm cuộc hội thoại (và khách hàng tương ứng)
   */
  async softDeleteConversation(tenantId: string, convId: string): Promise<boolean> {
    const conv = await this.prisma.conversation.findFirst({
      where: { id: convId, tenantId },
    });
    if (!conv) throw new NotFoundException('Không tìm thấy cuộc hội thoại');

    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.conversation.update({
        where: { id: convId },
        data: { isDeleted: true, deletedAt: now },
      }),
      ...(conv.customerId
        ? [
            this.prisma.customer.updateMany({
              where: { id: conv.customerId, tenantId },
              data: { isDeleted: true, deletedAt: now },
            }),
          ]
        : []),
    ]);

    this.logger.log(`Soft deleted conversation ${convId} and matching customer`);
    return true;
  }

  /**
   * Khôi phục cuộc hội thoại đã xóa mềm (và khách hàng tương ứng)
   */
  async restoreConversation(tenantId: string, convId: string): Promise<boolean> {
    const conv = await this.prisma.conversation.findFirst({
      where: { id: convId, tenantId },
    });
    if (!conv) throw new NotFoundException('Không tìm thấy cuộc hội thoại');

    await this.prisma.$transaction([
      this.prisma.conversation.update({
        where: { id: convId },
        data: { isDeleted: false, deletedAt: null },
      }),
      ...(conv.customerId
        ? [
            this.prisma.customer.updateMany({
              where: { id: conv.customerId, tenantId },
              data: { isDeleted: false, deletedAt: null },
            }),
          ]
        : []),
    ]);

    this.logger.log(`Restored conversation ${convId} and matching customer`);
    return true;
  }

  /**
   * Xóa vĩnh viễn (xóa cứng) sạch toàn bộ data cuộc hội thoại & khách hàng từ DB
   */
  async hardDeleteConversation(tenantId: string, convId: string): Promise<boolean> {
    const conv = await this.prisma.conversation.findFirst({
      where: { id: convId, tenantId },
    });
    if (!conv) throw new NotFoundException('Không tìm thấy cuộc hội thoại');

    const customerId = conv.customerId;

    await this.prisma.conversation.delete({
      where: { id: convId },
    });

    if (customerId) {
      await this.prisma.customer.delete({
        where: { id: customerId },
      }).catch(() => {});
    }

    this.logger.log(`Permanently deleted conversation ${convId} and customer ${customerId}`);
    return true;
  }

  /**
   * Lấy danh sách các mục trong Thùng rác (các cuộc hội thoại đã xóa mềm)
   */
  async getTrashItems(tenantId: string): Promise<ConversationResponseDto[]> {
    const conversations = await this.prisma.conversation.findMany({
      where: { tenantId, isDeleted: true },
      orderBy: { deletedAt: 'desc' },
    });

    const custIds = conversations.map((c) => c.customerId).filter(Boolean) as string[];
    const customers = await this.prisma.customer.findMany({
      where: { id: { in: custIds } },
    });
    const custMap = new Map(customers.map((c) => [c.id, c]));

    return conversations.map((c) => ({
      id: c.id,
      tenantId: c.tenantId,
      channelId: c.channelId,
      customerId: c.customerId,
      platform: c.platform,
      remoteId: c.remoteId,
      title: c.title,
      isGroup: c.isGroup,
      tags: Array.isArray(c.tags) ? (c.tags as string[]) : [],
      lastMessageAt: c.lastMessageAt ? c.lastMessageAt.toISOString() : null,
      lastMessageText: c.lastMessageText,
      unreadCount: c.unreadCount,
      isPinned: c.isPinned,
      isArchived: c.isArchived,
      isMuted: c.isMuted,
      customer: c.customerId && custMap.has(c.customerId) ? custMap.get(c.customerId) : null,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    }));
  }
}
