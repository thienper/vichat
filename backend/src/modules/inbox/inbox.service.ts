import { Injectable, Logger, NotFoundException, BadRequestException, Inject, forwardRef } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { R2Service } from '../../infra/r2.service';
import { ConversationResponseDto } from './dto/conversation-response.dto';
import { MessageResponseDto } from './dto/message-response.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { ZaloBridgeService } from '../channel/zalo-bridge/zalo-bridge.service';
import { TelegramBridgeService } from '../channel/telegram-bridge/telegram-bridge.service';
import { FbBridgeService } from '../channel/fb-bridge/fb-bridge.service';
import { InboxGateway } from './inbox.gateway';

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
    private readonly inboxGateway: InboxGateway,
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
    targetConvId?: string,
  ): Promise<ConversationResponseDto[]> {
    const where: any = { tenantId, isDeleted: false };

    if (targetConvId) {
      where.id = targetConvId;
    }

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
      take: 100, // Giới hạn để tránh tải toàn bộ DB (scalability)
    });

    // Lấy thông tin khách hàng đi kèm (qua customerId VÀ qua remoteId để đảm bảo không bị bỏ sót avatar)
    const customerIds = conversations.map((c) => c.customerId).filter(Boolean) as string[];
    const remoteIds = conversations.map((c) => c.remoteId).filter(Boolean) as string[];

    const customers = (customerIds.length > 0 || remoteIds.length > 0)
      ? await this.prisma.customer.findMany({
          where: {
            tenantId,
            isDeleted: false,
            OR: [
              ...(customerIds.length > 0 ? [{ id: { in: customerIds } }] : []),
              ...(remoteIds.length > 0 ? [{ remoteId: { in: remoteIds } }] : []),
            ],
          },
        })
      : [];

    const customerMapById = new Map(customers.map((cust) => [cust.id, cust]));
    const customerMapByRemote = new Map(customers.filter((cust) => cust.remoteId).map((cust) => [cust.remoteId!, cust]));

    return conversations.map((c: any) => {
      const cust = (c.customerId ? customerMapById.get(c.customerId) : null) || (c.remoteId ? customerMapByRemote.get(c.remoteId) : null);
      return {
        id: c.id,
        tenantId: c.tenantId,
        channelId: c.channelId,
        customerId: c.customerId || cust?.id || null,
        platform: c.platform,
        remoteId: c.remoteId,
        title: c.title || cust?.name || (c.isGroup ? 'Nhóm Chat' : 'Khách hàng'),
        // Chat nhóm: avatar nhóm (c.avatarUrl). Chat riêng: avatar khách (cust.avatarUrl).
        avatarUrl: c.avatarUrl || cust?.avatarUrl || null,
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

    const [res] = await this.getConversations(tenantId, undefined, undefined, undefined, undefined, undefined, updated.id);
    return res || (updated as any);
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

    const [res] = await this.getConversations(tenantId, undefined, undefined, undefined, undefined, undefined, updated.id);
    return res || (updated as any);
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

      const tagNames = tags.map((tCode) => tagCodeToLabel[tCode] || tCode).filter(Boolean);
      if (tagNames.length > 0) {
        // Find or create tags in batch
        const existingTags = await this.prisma.tag.findMany({
          where: { tenantId, name: { in: tagNames } },
          select: { id: true, name: true },
        });

        const existingMap = new Map(existingTags.map((t) => [t.name, t.id]));
        const missingNames = tagNames.filter((name) => !existingMap.has(name));

        if (missingNames.length > 0) {
          await this.prisma.tag.createMany({
            data: missingNames.map((name) => ({ tenantId, name, color: '#086AD8' })),
            skipDuplicates: true,
          });
          const newlyCreated = await this.prisma.tag.findMany({
            where: { tenantId, name: { in: missingNames } },
            select: { id: true, name: true },
          });
          for (const t of newlyCreated) {
            existingMap.set(t.name, t.id);
          }
        }

        const tagIds = Array.from(existingMap.values());
        if (tagIds.length > 0) {
          await this.prisma.customerTag.createMany({
            data: tagIds.map((tagId) => ({ customerId, tagId })),
            skipDuplicates: true,
          });
        }
      }
    }

    const [res] = await this.getConversations(tenantId, undefined, undefined, undefined, undefined, undefined, updated.id);
    return res || (updated as any);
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

    // Đánh dấu đã đọc và broadcast qua WebSocket
    if (conversation.unreadCount > 0) {
      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: { unreadCount: 0 },
      });
      this.inboxGateway.emitConversationUpdated(tenantId, {
        id: conversationId,
        unreadCount: 0,
      });
    }

    let customerAvatar: string | null = null;
    if (conversation.customerId) {
      const cust = await this.prisma.customer.findFirst({
        where: { id: conversation.customerId, tenantId },
        select: { avatarUrl: true },
      });
      customerAvatar = cust?.avatarUrl || null;
    }
    if (!customerAvatar && conversation.remoteId) {
      const cust = await this.prisma.customer.findFirst({
        where: { tenantId, remoteId: conversation.remoteId },
        select: { avatarUrl: true },
      });
      customerAvatar = cust?.avatarUrl || null;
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
      senderAvatar: m.senderAvatar || (m.direction === 'inbound' ? customerAvatar : null),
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

    const channel = await this.prisma.channel.findFirst({
      where: { id: conversation.channelId, tenantId },
    });

    if (!channel) {
      throw new NotFoundException('Không tìm thấy kênh chat tương ứng');
    }

    if (!dto.content && !dto.mediaUrl) {
      throw new BadRequestException('Nội dung tin nhắn hoặc URL file media không được để trống');
    }

    // Truyền remoteId đầy đủ (bao gồm prefix group_/user_) vào bridge.
    // Bridge tự xác định ThreadType (Group vs User) dựa vào prefix, sau đó strip nội bộ.
    const bridgeRecipientId = conversation.remoteId;

    // Gửi tin nhắn thực tế qua API của Zalo, Telegram hoặc Facebook
    let sentSuccess = false;
    if (channel.platform === 'zalo' && channel.encryptedCookie) {
      sentSuccess = await this.zaloBridgeService.sendMessage(
        channel.encryptedCookie,
        bridgeRecipientId,
        dto.content,
        dto.mediaUrl,
        channel.id,
      );
    } else if (channel.platform === 'telegram' && channel.encryptedToken) {
      sentSuccess = await this.telegramBridgeService.sendMessage(
        channel.encryptedToken,
        bridgeRecipientId,
        dto.content,
        dto.mediaUrl,
        channel.id,
      );
    } else if (
      (channel.platform === 'fb_official' || channel.platform === 'facebook') &&
      channel.encryptedToken
    ) {
      sentSuccess = await this.fbBridgeService.sendMessage(
        channel.encryptedToken,
        bridgeRecipientId.replace(/^(group_|user_)/, ''),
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

    // Cập nhật cuộc hội thoại và reset unreadCount = 0 (vì user đang tương tác gửi tin nhắn)
    await this.prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        lastMessageAt: new Date(),
        lastMessageText: dto.content || (dto.mediaUrl ? '[Hình ảnh/File]' : ''),
        unreadCount: 0,
      },
    });

    const messageResponse: MessageResponseDto = {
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

    // Phát sự kiện WebSocket realtime
    this.inboxGateway.emitNewMessage(tenantId, messageResponse as unknown as Record<string, unknown>);
    this.inboxGateway.emitConversationUpdated(tenantId, {
      id: conversation.id,
      lastMessageAt: new Date().toISOString(),
      lastMessageText: dto.content || (dto.mediaUrl ? '[Hình ảnh/File]' : ''),
      unreadCount: 0,
    });

    return messageResponse;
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
    groupAvatar?: string;
    direction?: 'inbound' | 'outbound'; // outbound khi user tự nhắn từ Zalo/Telegram app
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
      groupAvatar,
      direction = 'inbound',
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
    let conversation: any = await this.prisma.conversation.findFirst({
      where: { tenantId, channelId, remoteId: conversationRemoteId },
    });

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
      } else {
        // Cập nhật nếu tên đổi, hoặc có avatar mới (backfill avatar cho khách cũ thiếu ảnh).
        // Lưu ý: KHÔNG ghi đè tên thật bằng placeholder fallback ("Khách Zalo <UID>" / "Khách Telegram <ID>" / "Khách hàng")
        // khi upstream listener không fetch được tên thật (getUserInfo timeout, stranger không phải bạn bè, v.v.)
        const isPlaceholder = !!customerName && (
          customerName === 'Khách hàng' ||
          /^Khách (Zalo|Telegram|Facebook)\s/.test(customerName)
        );
        const nameChanged = !!customerName && customer.name !== customerName && !isPlaceholder;
        const avatarChanged = !!customerAvatar && customer.avatarUrl !== customerAvatar;
        if (nameChanged || avatarChanged) {
          customer = await this.prisma.customer.update({
            where: { id: customer.id },
            data: {
              ...(nameChanged ? { name: customerName } : {}),
              avatarUrl: customerAvatar || customer.avatarUrl,
            },
          });
        }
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
          // Chat nhóm: lưu avatar nhóm. Chat riêng: null (dùng Customer.avatarUrl ở tầng render)
          avatarUrl: isGroup ? (groupAvatar || null) : null,
          isGroup,
          lastMessageAt: new Date(),
          lastMessageText: lastMsgText,
          // Chỉ tăng unreadCount cho tin inbound (không tăng cho tin do account tự gửi từ app)
          unreadCount: direction === 'inbound' ? 1 : 0,
        },
      });
    } else {
      conversation = await this.prisma.conversation.update({
        where: { id: conversation.id },
        data: {
          lastMessageAt: new Date(),
          lastMessageText: lastMsgText,
          // Chỉ tăng unreadCount cho tin inbound (không tăng cho tin do account tự gửi từ app)
          ...(direction === 'inbound' ? { unreadCount: { increment: 1 } } : {}),
          // Chat nhóm: cập nhật tên/avatar nhóm nếu có giá trị mới (đề phòng đổi tên/đổi ảnh)
          ...(isGroup
            ? {
                ...(groupTitle ? { title: groupTitle } : {}),
                ...(groupAvatar ? { avatarUrl: groupAvatar } : {}),
              }
            : {}),
        },
      });
    }

    // 5. Create Message
    const message = await this.prisma.message.create({
      data: {
        tenantId,
        conversationId: conversation.id,
        platform,
        direction,
        contentType,
        content: content || null,
        mediaUrl: mediaUrl || null,
        senderName: customerName,
        senderAvatar: customerAvatar,
      },
    });

    this.logger.log(`Received ${direction} message: sender=${customerName}, isGroup=${isGroup}, convId=${conversation.id}`);

    // Phát sự kiện WebSocket realtime cho tin nhắn đến
    this.inboxGateway.emitNewMessage(tenantId, {
      id: message.id,
      tenantId: message.tenantId,
      conversationId: message.conversationId,
      platform: message.platform,
      direction: message.direction,
      contentType: message.contentType,
      content: message.content,
      mediaUrl: message.mediaUrl,
      senderName: message.senderName,
      senderAvatar: message.senderAvatar,
      status: 'delivered',
      createdAt: message.createdAt instanceof Date ? message.createdAt.toISOString() : message.createdAt,
    });
    this.inboxGateway.emitConversationUpdated(tenantId, {
      id: conversation.id,
      lastMessageAt: conversation.lastMessageAt instanceof Date
        ? conversation.lastMessageAt.toISOString()
        : conversation.lastMessageAt,
      lastMessageText: conversation.lastMessageText,
      unreadCount: conversation.unreadCount,
    });

    return { conversation, message };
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
