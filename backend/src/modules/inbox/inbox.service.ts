import { Injectable, Logger, NotFoundException, BadRequestException, ForbiddenException, ConflictException, Inject, forwardRef } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../infra/prisma.service';
import { R2Service } from '../../infra/r2.service';
import { MediaSignService } from '../../infra/media-sign.service';
import { ConversationResponseDto } from './dto/conversation-response.dto';
import { MessageResponseDto } from './dto/message-response.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { BridgeRegistry } from '../channel/contracts/bridge-registry.service';
import { isUndoCapable, isTypingCapable } from '../channel/contracts/channel-bridge.interface';
import { InboxGateway } from './inbox.gateway';
import {
  ActorScope,
  applyStaffAssignmentScope,
  applyChannelScope,
  AccessibleChannelIds,
} from '../staff/staff-scope';
import { TagAssignService } from '../tag/tag-assign.service';
import { TagService } from '../tag/tag.service';
import { NotificationService } from '../notification/notification.service';
import { AssignmentHistoryResponseDto } from './dto/assignment-history-response.dto';
import { BusinessHoursService } from '../business-hours/business-hours.service';
import { SlaService } from '../sla/sla.service';
import { AiEngineService } from '../ai/engine/ai-engine.service';
import { AiRateLimiterService } from '../ai/engine/ai-rate-limiter.service';
import { PushService } from '../push/push.service';
import { DeepLTranslationProvider } from '../translation/deepl-translation.provider';
import { TranslationService } from '../translation/translation.service';
import {
  OUTBOUND_SEND_QUEUE,
  OUTBOUND_JOB,
  MESSAGE_TRANSLATION_QUEUE,
  TRANSLATION_JOB,
} from '../../infra/queue/queue.constants';

// Giao việc: quá ngưỡng này trong khoảng thời gian ngắn → coi là "đá việc",
// staff phải nhờ Manager/OrgAdmin xử lý thay vì tiếp tục tự chuyển.
const MAX_CONSECUTIVE_TRANSFERS = 3;
const MAX_CONSECUTIVE_TRANSFERS_WINDOW_MS = 24 * 60 * 60 * 1000;

// Giao việc — hàng chờ "Chưa ai nhận": số hội thoại tối đa trả về / giao 1 lượt.
const UNASSIGNED_QUEUE_LIMIT = 200;
const BULK_ASSIGN_MAX = 100;

// Ca làm việc / Giờ hành chính: không gửi lại auto-reply ngoài giờ nếu vừa
// gửi trong khoảng thời gian này — tránh spam khách mỗi tin nhắn họ gửi thêm.
const BUSINESS_HOURS_AUTO_REPLY_DEBOUNCE_MS = 4 * 60 * 60 * 1000;

@Injectable()
export class InboxService {
  private readonly logger = new Logger(InboxService.name);

  // AI Debounce In-memory buffer per conversation + per-tenant debounce config cache (30s TTL)
  private readonly aiDebounceTimers = new Map<string, NodeJS.Timeout>();
  private readonly aiDebounceBuffers = new Map<string, string[]>();
  private readonly aiDebounceFirstArrival = new Map<string, number>();
  private readonly aiDebounceConfigCache = new Map<string, { ms: number; fetchedAt: number }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly r2Service: R2Service,
    private readonly mediaSign: MediaSignService,
    private readonly configService: ConfigService,
    @Inject(forwardRef(() => BridgeRegistry))
    private readonly bridgeRegistry: BridgeRegistry,
    private readonly inboxGateway: InboxGateway,
    /**
     * Outbound queue — sẽ là undefined nếu BULLMQ_ENABLED=false
     * (fallback về fire-and-forget inline cũ).
     */
    @InjectQueue(OUTBOUND_SEND_QUEUE) private readonly outboundQueue: Queue | undefined,
    @InjectQueue(MESSAGE_TRANSLATION_QUEUE) private readonly translationQueue: Queue | undefined,
    @Inject(forwardRef(() => TagAssignService))
    private readonly tagAssignService: TagAssignService,
    @Inject(forwardRef(() => TagService))
    private readonly tagService: TagService,
    @Inject(forwardRef(() => NotificationService))
    private readonly notificationService: NotificationService,
    private readonly businessHoursService: BusinessHoursService,
    @Inject(forwardRef(() => SlaService))
    private readonly slaService: SlaService,
    @Inject(forwardRef(() => AiEngineService))
    private readonly aiEngineService: AiEngineService,
    @Inject(forwardRef(() => AiRateLimiterService))
    private readonly aiRateLimiter: AiRateLimiterService,
    @Inject(forwardRef(() => PushService))
    private readonly pushService: PushService,
    @Inject(forwardRef(() => DeepLTranslationProvider))
    private readonly deeplProvider: DeepLTranslationProvider,
    @Inject(forwardRef(() => TranslationService))
    private readonly translationService: TranslationService,
  ) { }

  /**
   * BULLMQ_ENABLED=false → caller dùng legacy inline path.
   * Lưu ý: `this.outboundQueue` luôn được BullModule inject (kể cả khi flag off)
   * — check config flag là nguồn quyết định duy nhất.
   */
  private get bullmqEnabled(): boolean {
    return this.configService.get<string>('BULLMQ_ENABLED', 'true') === 'true';
  }

  private isPlaceholderCustomerName(name?: string | null): boolean {
    if (!name || !name.trim()) return true;
    const trimmed = name.trim();
    return (
      trimmed === 'Khách hàng' ||
      trimmed === 'Khách hàng Facebook' ||
      trimmed === 'Khách hàng Instagram' ||
      /^Khách (Zalo|Telegram|Facebook|Instagram)\s/.test(trimmed)
    );
  }

  /**
   * Lấy danh sách hội thoại của tenant
   * BR-04: Staff chỉ thấy hội thoại gán cho mình hoặc chưa ai nhận.
   */
  async getConversations(
    tenantId: string,
    channelId?: string,
    platform?: string,
    search?: string,
    filterTab?: string,
    tagId?: string,
    actor?: ActorScope,
    accessibleChannelIds?: AccessibleChannelIds,
    targetConvId?: string,
    take?: number,
    skip?: number,
  ): Promise<ConversationResponseDto[]> {
    let where: any = { tenantId, isDeleted: false };
    if (actor) {
      where = applyStaffAssignmentScope(where, actor);
    }
    if (accessibleChannelIds !== undefined && accessibleChannelIds !== null) {
      where = applyChannelScope(where, accessibleChannelIds);
    }

    if (targetConvId) {
      where.id = targetConvId;
    }

    if (channelId && channelId !== 'all') {
      where.channelId = channelId;
    }
    if (platform && platform !== 'all') {
      where.platform = platform;
    }

    // ── Tag filter — dùng denormalized tagIds[] + GIN index.
    // tagId có thể là:
    //   - single:   "5"
    //   - comma:    "5,7,9" (AND mode mặc định — conversation phải có tất cả)
    //   - mode any: "5,7,9" + tagMode=any (chỉ cần 1)
    if (tagId && tagId.trim()) {
      const ids = tagId
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n) && n > 0);
      if (ids.length > 0) {
        // Conversation.tagIds[] GIN indexed → very fast
        where.tagIds = { hasSome: ids };
      }
    }

    if (filterTab === 'unread') {
      where.unreadCount = { gt: 0 };
    } else if (filterTab === 'pinned') {
      where.isPinned = true;
    } else if (filterTab === 'group') {
      where.isGroup = true;
    } else if (filterTab === 'mine') {
      // Tab "Của tôi" — chỉ hội thoại đang gán cho chính actor, không mix
      // thêm hội thoại chưa ai nhận (khác với tab "Tất cả" ở staff).
      where.assignedUserId = actor?.id;
    } else if (filterTab === 'unassigned') {
      // Tab "Chưa ai nhận" — staff/manager tự pick hội thoại chưa có người phụ trách.
      // applyStaffAssignmentScope đã filter theo role:
      //   - Staff   → chỉ thấy unassigned + của mình (AND)
      //   - Manager → thấy tất cả unassigned
      //   - OrgAdmin → thấy tất cả unassigned
      where.assignedUserId = null;
    } else if (filterTab === 'resolved') {
      // Tab "Đã hoàn tất hỗ trợ"
      where.isResolved = true;
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { customer: { name: { contains: search, mode: 'insensitive' } } },
        { customer: { phone: { contains: search } } },
      ];
    }

    const conversations = await this.prisma.conversation.findMany({
      where,
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            phone: true,
            avatarUrl: true,
            platform: true,
            remoteId: true,
            preferredLanguage: true,
            autoDetectedLanguage: true,
            languageSource: true,
            countryCode: true,
          },
        },
        assignedUser: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            role: { select: { name: true } },
          },
        },
      },
      orderBy: [
        { isPinned: 'desc' },
        { lastMessageAt: 'desc' },
        { updatedAt: 'desc' },
      ],
      ...(take ? { take } : { take: 100 }),
      ...(skip ? { skip } : {}),
    });

    // Lấy fallback thông tin khách hàng cho các bản ghi cũ chưa có customerId nếu có remoteId
    const missingRemoteIds = [
      ...new Set(
        conversations
          .filter((c) => !c.customer && c.remoteId)
          .map((c) => c.remoteId!),
      ),
    ];

    const fallbackCustomers = missingRemoteIds.length > 0
      ? await this.prisma.customer.findMany({
          where: {
            tenantId,
            isDeleted: false,
            remoteId: { in: missingRemoteIds },
          },
          select: {
            id: true,
            name: true,
            phone: true,
            avatarUrl: true,
            platform: true,
            remoteId: true,
            preferredLanguage: true,
            autoDetectedLanguage: true,
            languageSource: true,
            countryCode: true,
          },
        })
      : [];

    const customerMapByRemote = new Map(
      fallbackCustomers.filter((cust) => cust.remoteId).map((cust) => [cust.remoteId!, cust]),
    );

    // Gộp khách hàng đa kênh — đếm số lần đã gộp VÀO mỗi khách (chưa tách lại)
    // để FE hiển thị badge "Đã gộp" trên panel hội thoại. 1 query batch thay vì
    // N+1 theo từng conversation.
    const customerIdsInPage = [
      ...new Set(
        conversations
          .map((c: any) => c.customer?.id || (c.remoteId ? customerMapByRemote.get(c.remoteId)?.id : null))
          .filter((id): id is string => !!id),
      ),
    ];
    const mergeCounts = customerIdsInPage.length > 0
      ? await this.prisma.customerMergeLog.groupBy({
          by: ['primaryId'],
          where: { tenantId, primaryId: { in: customerIdsInPage }, undone: false },
          _count: { _all: true },
        })
      : [];
    const mergeCountMap = new Map(mergeCounts.map((m) => [m.primaryId, m._count._all]));

    return conversations.map((c: any) => {
      const cust = c.customer || (c.remoteId ? customerMapByRemote.get(c.remoteId) : null);
      const assignee = c.assignedUser;
      const resolvedTitle =
        !c.isGroup && this.isPlaceholderCustomerName(c.title) && cust?.name && !this.isPlaceholderCustomerName(cust.name)
          ? cust.name
          : (c.title || cust?.name || (c.isGroup ? 'Nhóm Chat' : 'Khách hàng'));
      return {
        id: c.id,
        tenantId: c.tenantId,
        channelId: c.channelId,
        customerId: c.customerId || cust?.id || null,
        platform: c.platform,
        remoteId: c.remoteId,
        title: resolvedTitle,
        // Chat nhóm: avatar nhóm (c.avatarUrl). Chat riêng: avatar khách (cust.avatarUrl).
        avatarUrl: c.avatarUrl || cust?.avatarUrl || null,
        isGroup: !!c.isGroup,
        tags: (c.tags as string[]) || [],
        // Denormalized tagIds[] cache trả về trong response. Trước đây response
        // thiếu field này → khi remount inbox (navigate tab khác rồi quay lại),
        // FE không có tagIds để render chips → user mất tag hiển thị dù DB đã
        // lưu đúng. TagAssignService đã sync Conversation.tagIds khi assign,
        // nên chỉ cần include field này là đủ — không cần JOIN bảng ConversationTag.
        tagIds: c.tagIds || [],
        lastMessageAt: c.lastMessageAt || c.updatedAt,
        lastMessageText: c.lastMessageText || '',
        unreadCount: c.unreadCount,
        isPinned: !!c.isPinned,
        isArchived: !!c.isArchived,
        isMuted: !!c.isMuted,
        isLocked: !!c.isLocked,
        isResolved: !!c.isResolved,
        resolvedAt: c.resolvedAt,
        resolvedBy: c.resolvedBy,
        aiEnabled: c.aiEnabled,
        firstResponseDueAt: c.firstResponseDueAt,
        firstRespondedAt: c.firstRespondedAt,
        slaEscalatedAt: c.slaEscalatedAt,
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
              preferredLanguage: cust.preferredLanguage,
              autoDetectedLanguage: cust.autoDetectedLanguage,
              languageSource: cust.languageSource,
              countryCode: cust.countryCode,
              mergedCount: mergeCountMap.get(cust.id) || 0,
            }
          : undefined,
        // Thông tin người đang phụ trách — để UI hiển thị "đang giữ bởi X"
        // và nút "Chuyển". Null khi conversation chưa có ai nhận.
        assignee: assignee
          ? {
              id: assignee.id,
              username: assignee.username,
              displayName: assignee.displayName,
              avatarUrl: assignee.avatarUrl,
              role: assignee.role?.name ?? 'staff',
            }
          : null,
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

    this.inboxGateway.emitConversationUpdated(tenantId, {
      id: updated.id,
      isPinned: updated.isPinned,
    });

    const [res] = await this.getConversations(tenantId, undefined, undefined, undefined, undefined, undefined, undefined, undefined, updated.id);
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

    const [res] = await this.getConversations(tenantId, undefined, undefined, undefined, undefined, undefined, undefined, undefined, updated.id);
    return res || (updated as any);
  }

  /**
   * Cập nhật nhãn (tags) cho cuộc hội thoại
   *
   * LEGACY behavior — input là mảng tag code/name (string). Giữ backward-compat với frontend cũ.
   * NEW behavior (recommended) — dùng PUT /tags/assign-conversation/:id với body { tagIds: number[] }.
   *
   * Logic:
   *   1. Nhận tags: string[] (có thể là code cũ như 'quoted' hoặc tên 'Đã báo giá').
   *   2. Map code → label (nếu có).
   *   3. Find/create Tag theo name (giữ unique [tenantId, name]).
   *   4. Gọi TagAssignService.assignToConversation() — xử lý sync ConversationTag + cache + cascade CustomerTag.
   */
  async updateTags(
    tenantId: string,
    conversationId: string,
    tags: string[],
    actor: ActorScope,
  ): Promise<ConversationResponseDto> {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, tenantId },
    });

    if (!conversation) {
      throw new NotFoundException('Không tìm thấy cuộc hội thoại');
    }

    // Map code → label (backward compat với hardcode frontend cũ)
    const tagCodeToLabel: Record<string, string> = {
      new: 'Khách mới',
      contacted: 'Đã liên hệ',
      interested: 'Quan tâm',
      quoted: 'Đã báo giá',
      closed: 'Đã chốt',
      lost: 'Mất',
      vip: 'VIP',
    };

    const tagNames = (tags || [])
      .map((tCode) => tagCodeToLabel[tCode] || tCode)
      .filter((s) => s && s.trim().length > 0);

    // Tìm/upsert Tag theo name, lấy tagIds
    let tagIds: number[] = [];
    if (tagNames.length > 0) {
      const existing = await this.prisma.tag.findMany({
        where: { tenantId, name: { in: tagNames } },
        select: { id: true, name: true },
      });
      const map = new Map(existing.map((t) => [t.name, t.id]));
      const missing = tagNames.filter((n) => !map.has(n));
      if (missing.length > 0) {
        await this.prisma.tag.createMany({
          data: missing.map((name) => ({
            tenantId,
            name,
            slug: this.slugifyTag(name),
            color: '#086AD8',
          })),
          skipDuplicates: true,
        });
        const created = await this.prisma.tag.findMany({
          where: { tenantId, name: { in: missing } },
          select: { id: true, name: true },
        });
        for (const t of created) map.set(t.name, t.id);
      }
      tagIds = Array.from(map.values());
    }

    // Gọi TagAssignService — xử lý toàn bộ: ConversationTag + CustomerTag cascade + tagIds cache.
    // Truyền actor thật từ controller; nếu thiếu sẽ fail-fast ở runtime (TypeScript compile
    // cũng đã enforce nhờ signature `actor: ActorScope` bắt buộc).
    await this.tagAssignService.assignToConversation(
      tenantId,
      conversationId,
      { tagIds },
      actor,
    );

    // Vẫn sync Conversation.tags (JSON column cũ) để backward-compat 30 ngày
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { tags: tagNames },
    }).catch(() => { });

    const [res] = await this.getConversations(tenantId, undefined, undefined, undefined, undefined, undefined, undefined, undefined, conversationId);
    return res || (conversation as any);
  }

  /**
   * Helper: slugify tag name (mirror với TagService.slugify).
   */
  private slugifyTag(input: string): string {
    return input
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'tag';
  }

  /**
   * Lấy danh sách tin nhắn của một hội thoại (phân trang 20 tin nhắn gần nhất)
   * BR-04: Staff chỉ đọc nếu conversation gán cho mình hoặc chưa ai nhận.
   */
  async getMessages(
    tenantId: string,
    conversationId: string,
    actor?: ActorScope,
    accessibleChannelIds?: AccessibleChannelIds,
    limit: number = 20,
    before?: string,
    translationTarget: string = 'VI',
  ): Promise<{ messages: MessageResponseDto[]; hasMore: boolean }> {
    let where: any = { id: conversationId, tenantId };
    if (actor) {
      where = applyStaffAssignmentScope(where, actor);
    }
    if (accessibleChannelIds !== undefined && accessibleChannelIds !== null) {
      where = applyChannelScope(where, accessibleChannelIds);
    }
    const conversation = await this.prisma.conversation.findFirst({
      where,
      include: {
        customer: { select: { avatarUrl: true } },
      },
    });

    if (!conversation) {
      throw new NotFoundException('Không tìm thấy cuộc hội thoại');
    }

    // Đánh dấu đã đọc và broadcast qua WebSocket
    // Dùng updateMany với WHERE unreadCount > 0 để tránh race khi 2 clients cùng
    // mở conv. Trước đây `findFirst` rồi `update` toàn bộ row → race window giữa
    // 2 transaction: nếu listener inbound tăng unreadCount lên N+1 giữa chừng,
    // client B đọc N → update 0 (mất unread vừa nhận). Bây giờ updateMany chỉ áp
    // dụng khi unreadCount > 0 (atomic ở DB).
    const updateResult = await this.prisma.conversation.updateMany({
      where: { id: conversationId, unreadCount: { gt: 0 } },
      data: { unreadCount: 0 },
    });
    if (updateResult.count > 0) {
      this.inboxGateway.emitConversationUpdated(tenantId, {
        id: conversationId,
        unreadCount: 0,
      });
    }

    // "Giao việc": người đang phụ trách mở hội thoại lần đầu sau khi được giao → đã xem.
    if (actor?.id && conversation.customerId && conversation.assignedUserId === actor.id) {
      await this.prisma.customer.updateMany({
        where: {
          id: conversation.customerId,
          tenantId,
          assignedUserId: actor.id,
          assignmentViewedAt: null,
        },
        data: { assignmentViewedAt: new Date() },
      });
    }

    let customerAvatar: string | null = conversation.customer?.avatarUrl || null;
    if (!customerAvatar && conversation.remoteId) {
      // conversation.remoteId lưu dạng "user_<uid>"/"group_<id>" (xem receiveInboundMessage),
      // trong khi customer.remoteId lưu UID trần — phải bỏ prefix trước khi so khớp,
      // nếu không query luôn trả null (bug cũ: kết quả bị fetch nhưng không dùng tới).
      const bareRemoteId = conversation.remoteId.replace(/^(user_|group_)/, '');
      const cust = await this.prisma.customer.findFirst({
        where: { tenantId, remoteId: bareRemoteId },
        select: { avatarUrl: true },
      });
      customerAvatar = cust?.avatarUrl || null;
    }

    const messageWhere: any = { conversationId };
    if (before) {
      const beforeMsg = await this.prisma.message.findFirst({
        where: { id: before, conversationId },
        select: { createdAt: true },
      });
      if (beforeMsg) {
        messageWhere.createdAt = { lt: beforeMsg.createdAt };
      }
    }

    const rawMessages = await this.prisma.message.findMany({
      where: messageWhere,
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      include: {
        translations: {
          where: { targetLanguage: translationTarget },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    const hasMore = rawMessages.length > limit;
    const pageMessages = hasMore ? rawMessages.slice(0, limit) : rawMessages;

    // Đảo ngược lại theo thứ tự thời gian tăng dần (cũ đến mới) để render khung chat
    pageMessages.reverse();

    const mappedMessages: MessageResponseDto[] = pageMessages.map((m) => ({
      id: m.id,
      tenantId: m.tenantId,
      conversationId: m.conversationId,
      platform: m.platform,
      remoteId: m.remoteId,
      direction: m.direction,
      contentType: m.contentType,
      content: m.content,
      mediaUrl: m.mediaUrl,
      metadata: m.metadata as Record<string, any> | null,
      isAiGenerated: m.isAiGenerated,
      senderName: m.senderName,
      senderAvatar: m.senderAvatar || (m.direction === 'inbound' ? customerAvatar : null),
      isRevoked: m.isRevoked,
      isPinned: m.isPinned,
      reactions: m.reactions,
      replyToId: m.replyToId,
      forwardedFromId: m.forwardedFromId,
      status: m.status,
      error: m.error,
      translation: m.translations?.[0]
        ? {
            id: m.translations[0].id,
            targetLanguage: m.translations[0].targetLanguage,
            detectedSourceLanguage: m.translations[0].detectedSourceLanguage,
            translatedContent: m.translations[0].translatedContent,
            status: m.translations[0].status,
            errorCode: m.translations[0].errorCode,
          }
        : null,
      originalContent: m.originalContent,
      outboundTranslationMode: m.outboundTranslationMode,
      outboundTranslationStatus: m.outboundTranslationStatus,
      createdAt: m.createdAt,
    }));

    return { messages: mappedMessages, hasMore };
  }

  /**
   * Đánh dấu cuộc hội thoại đã đọc và reset unreadCount = 0
   */
  async markAsRead(tenantId: string, conversationId: string): Promise<{ success: boolean }> {
    const updateResult = await this.prisma.conversation.updateMany({
      where: { id: conversationId, tenantId, unreadCount: { gt: 0 } },
      data: { unreadCount: 0 },
    });
    if (updateResult.count > 0) {
      this.inboxGateway.emitConversationUpdated(tenantId, {
        id: conversationId,
        unreadCount: 0,
      });
    }
    return { success: true };
  }

  /**
   * Upload file/ảnh lên Cloudflare R2
   *
   * URL trả về đã ký HMAC qua MediaSignService → frontend có thể embed
   * trực tiếp làm `<img src>` mà không phải xử lý thêm.
   */
  async uploadMedia(
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string,
  ): Promise<{ mediaUrl: string; key: string }> {
    const timestamp = Date.now();
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `inbox/${timestamp}_${cleanFileName}`;

    const unsignedUrl = await this.r2Service.uploadFile(key, fileBuffer, mimeType);
    const mediaUrl = this.mediaSign.signUrl(unsignedUrl);
    return { mediaUrl, key };
  }

  /**
   * Gửi tin nhắn phản hồi tới khách hàng qua Zalo/Telegram & lưu DB
   * BR-04: Staff chỉ gửi được nếu conversation gán cho mình hoặc chưa ai nhận.
   */
  async sendMessage(
    tenantId: string,
    dto: SendMessageDto,
    actor?: ActorScope,
    accessibleChannelIds?: AccessibleChannelIds,
  ): Promise<MessageResponseDto> {
    let where: any = { id: dto.conversationId, tenantId };
    if (actor) {
      where = applyStaffAssignmentScope(where, actor);
    }
    if (accessibleChannelIds !== undefined && accessibleChannelIds !== null) {
      where = applyChannelScope(where, accessibleChannelIds);
    }
    const conversation = await this.prisma.conversation.findFirst({ where });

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

    // Xác định contentType chính xác (ưu tiên dto.contentType -> mediaUrl extension -> 'text')
    let contentType = dto.contentType;
    if (!contentType) {
      if (dto.mediaUrl) {
        const isImageExt = /\.(jpg|jpeg|png|gif|webp)$/i.test(dto.mediaUrl);
        contentType = isImageExt ? 'image' : 'file';
      } else {
        contentType = 'text';
      }
    }

    // Xác định target language nếu gửi bản dịch
    let targetLang = dto.targetLanguage;
    const isTranslatedMode = dto.sendMode === 'translated' && Boolean(dto.content);
    if (isTranslatedMode && !targetLang && conversation.customerId) {
      const cust = await this.prisma.customer.findUnique({
        where: { id: conversation.customerId },
        select: { preferredLanguage: true, autoDetectedLanguage: true },
      });
      targetLang = cust?.preferredLanguage || cust?.autoDetectedLanguage || 'EN';
    }
    if (isTranslatedMode && !targetLang) targetLang = 'EN';

    // Tạo message + cập nhật conversation trong 1 transaction — tránh trường hợp 1 trong 2
    // bước lỗi giữa chừng khiến Message và Conversation.lastMessageText/lastMessageAt lệch nhau.
    //
    // Outbox pattern: ghi message với status='pending' TRƯỚC, enqueue worker SAU — không
    // gọi platform API sync trong request scope. Worker xử lý platform call async với retry.
    const [message] = await this.prisma.$transaction([
      this.prisma.message.create({
        data: {
          tenantId,
          conversationId: conversation.id,
          platform: channel.platform,
          direction: 'outbound',
          contentType,
          content: dto.content || null,
          mediaUrl: dto.mediaUrl || null,
          originalContent: isTranslatedMode ? dto.content : null,
          outboundTranslationMode: isTranslatedMode ? 'TRANSLATED' : 'ORIGINAL',
          outboundTranslationStatus: isTranslatedMode ? 'PENDING' : null,
          targetLanguage: isTranslatedMode ? targetLang : null,
          metadata: dto.metadata ?? undefined,
          isAiGenerated: dto.isAiGenerated ?? false,
          aiPersonaVersion: dto.aiPersonaVersion ?? null,
          senderName: channel.name,
          senderAvatar: channel.avatarUrl,
          replyToId: dto.replyToId || null,
          status: 'pending', // ← Outbox pattern: pending → sent/failed
        },
      }),
      // Cập nhật cuộc hội thoại và reset unreadCount = 0 (vì user đang tương tác gửi tin nhắn)
      this.prisma.conversation.update({
        where: { id: conversation.id },
        data: {
          lastMessageAt: new Date(),
          lastMessageText: dto.content || (dto.mediaUrl ? '[Hình ảnh/File]' : ''),
          unreadCount: 0,
          // SLA tracking: tin outbound đầu tiên của chu kỳ hiện tại — chỉ set
          // 1 lần, không ghi đè nếu đã có (đã "đạt SLA" cho chu kỳ này rồi).
          ...(conversation.assignedUserId && !conversation.firstRespondedAt
            ? { firstRespondedAt: new Date() }
            : {}),
        },
      }),
    ]);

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
      metadata: (message as any).metadata || null,
      isAiGenerated: message.isAiGenerated,
      senderName: message.senderName,
      senderAvatar: message.senderAvatar,
      replyToId: message.replyToId,
      status: message.status,
      originalContent: message.originalContent,
      outboundTranslationMode: message.outboundTranslationMode,
      outboundTranslationStatus: message.outboundTranslationStatus,
      error: (message as any).error ?? null,
      createdAt: message.createdAt,
    };

    // Phát sự kiện WebSocket realtime — emit message mới với status='pending' ngay
    // để frontend hiển thị bubble (icon spinner/clock). Worker sẽ emit message_status
    // sau khi xử lý xong.
    this.inboxGateway.emitNewMessage(tenantId, messageResponse as unknown as Record<string, unknown>);
    this.inboxGateway.emitConversationUpdated(tenantId, {
      id: conversation.id,
      lastMessageAt: new Date().toISOString(),
      lastMessageText: dto.content || (dto.mediaUrl ? '[Hình ảnh/File]' : ''),
      unreadCount: 0,
    });

    // Enqueue job xử lý: Nếu gửi bản dịch -> enqueue MESSAGE_TRANSLATION_QUEUE trước; nếu không -> gửi thẳng
    if (isTranslatedMode) {
      if (this.bullmqEnabled && this.translationQueue) {
        await this.translationQueue.add(
          TRANSLATION_JOB.TRANSLATE_OUTBOUND,
          {
            tenantId,
            conversationId: conversation.id,
            messageId: message.id,
            originalContent: dto.content!,
            targetLanguage: targetLang!,
          },
          {
            jobId: `outbound-trans-${message.id}`,
            attempts: 3,
            backoff: { type: 'exponential', delay: 2000 },
          },
        );
        this.logger.debug(
          `[sendMessage] messageId=${message.id} enqueued to translation queue. Target: ${targetLang}`,
        );
      }
    } else if (this.bullmqEnabled && this.outboundQueue) {
      await this.outboundQueue.add(
        OUTBOUND_JOB.SEND_MESSAGE,
        {
          messageId: message.id,
          channelId: channel.id,
          bridgeRecipientId,
          tenantId,
          payload: {
            content: dto.content,
            mediaUrl: dto.mediaUrl,
          },
        },
        {
          // Idempotency key — nếu cùng message được retry enqueue, chỉ 1 job chạy.
          jobId: `outbound-${message.id}`,
          // removeOnComplete/removeOnFail kế thừa từ DEFAULT_JOB_OPTIONS.
        },
      );
      this.logger.debug(
        `[sendMessage] messageId=${message.id} enqueued. Worker sẽ gửi qua ${channel.platform}.`,
      );
    } else {
      // Fallback path: BULLMQ_ENABLED=false. Gọi bridge sync như code cũ (backward compat).
      // Giữ cho tới khi rollout ổn định — xóa sau khi tất cả tenants on queue.
      this.logger.warn(
        `[sendMessage] BULLMQ_ENABLED=false — gọi bridge sync (legacy fallback).`,
      );
      const bridge = this.bridgeRegistry.tryGet(channel.platform);
      if (bridge) {
        let replyToRemoteId: string | undefined;
        let replyToMessage: { content?: string; senderUid?: string; ts?: number } | undefined;
        let legacyZaloQuoteData: Record<string, any> | undefined;
        if (dto.replyToId) {
          const replied = await this.prisma.message.findUnique({
            where: { id: dto.replyToId },
            select: { remoteId: true, content: true, createdAt: true, senderName: true, direction: true, metadata: true },
          });
          if (replied?.remoteId) {
            replyToRemoteId = replied.remoteId;

            // Ưu tiên raw zaloQuoteData đã lưu từ event gốc
            const meta = replied.metadata as Record<string, any> | null;
            if (channel.platform === 'zalo' && meta?.zaloQuoteData) {
              legacyZaloQuoteData = meta.zaloQuoteData;
            }

            if (!legacyZaloQuoteData) {
              // Fallback: resolve senderUid cho Zalo quote API
              let senderUid: string | undefined;
              if (channel.platform === 'zalo') {
                if (replied.direction === 'inbound') {
                  senderUid = conversation.remoteId || undefined;
                } else {
                  senderUid = channel.uid || undefined;
                }
              }
              replyToMessage = {
                content: replied.content || '',
                senderUid,
                ts: replied.createdAt.getTime(),
              };
            }
          }
        }
        bridge
          .sendMessage(channel, bridgeRecipientId, {
            content: dto.content,
            mediaUrl: dto.mediaUrl,
            replyToRemoteId,
            replyToMessage,
            zaloQuoteData: legacyZaloQuoteData,
          } as any)
          .then(async (result) => {
            // Result là { success, remoteId } thay vì boolean — remoteId dùng để
            // map delivery/read receipt từ platform về message row.
            if (result.success) {
              const sanitizedRemoteId =
                result.remoteId != null && String(result.remoteId).trim() !== ''
                  ? String(result.remoteId)
                  : null;

              await this.prisma.message.update({
                where: { id: message.id },
                data: {
                  status: 'sent',
                  error: null,
                  ...(sanitizedRemoteId ? { remoteId: sanitizedRemoteId } : {}),
                },
              });
              this.inboxGateway.emitMessageStatus(tenantId, {
                messageId: message.id,
                conversationId: conversation.id,
                status: 'sent',
              });
            } else {
              await this.prisma.message.update({
                where: { id: message.id },
                data: { status: 'failed', error: 'Bridge returned success=false' },
              });
            }
          })
          .catch(async (err) => {
            this.logger.error(`[sendMessage legacy] bridge error: ${(err as Error).message}`);
            await this.prisma.message.update({
              where: { id: message.id },
              data: { status: 'failed', error: (err as Error).message.slice(0, 500) },
            });
          });
      }
    }

    return messageResponse;
  }

  /**
   * Reserve 1 webhook event id cho idempotency. Trả về true nếu event mới
   * (chưa được xử lý), false nếu đã tồn tại (duplicate — caller phải skip).
   *
   * Meta retry 5 lần trong 5s, Telegram getUpdates có thể re-deliver.
   * Trước đây không có dedup → duplicate messages + unreadCount sai.
   * Caller pattern:
   *   const fresh = await this.inboxService.tryReserveEventId('facebook', pageId_msgId);
   *   if (!fresh) return; // duplicate, skip
   *   await this.inboxService.receiveInboundMessage({...});
   *
   * NHẸ (best-effort): Nếu không reserve được vì lý do khác ngoài duplicate
   * (DB blip, race), vẫn fallback về true (process) thay vì âm thầm nuốt
   * message. Ưu tiên availability hơn là strict dedup.
   */
  async tryReserveEventId(
    platform: string,
    externalId: string,
    tenantId?: string,
    channelId?: string,
  ): Promise<boolean> {
    if (!externalId || !platform) return true;
    try {
      // Scope dedup per-channel if channelId is provided, so that multiple channels
      // linking the same external account (e.g. across tenants) each receive events,
      // while still preventing duplicate delivery to the SAME channel.
      const dedupKey = channelId ? `${channelId}:${externalId}` : externalId;
      await this.prisma.webhookEvent.create({
        data: {
          platform,
          externalId: dedupKey,
          tenantId: tenantId || 'unknown',
          channelId: channelId || null,
        },
      });
      return true; // Mới — caller xử lý tiếp
    } catch (err: any) {
      // Unique constraint violation → duplicate
      if (err?.code === 'P2002') {
        this.logger.warn(`Duplicate webhook event ignored: ${platform}/${channelId ? channelId + ':' : ''}${externalId}`);
        return false;
      }
      // Các lỗi khác (DB down, etc.) → log + best-effort cho qua
      this.logger.warn(
        `tryReserveEventId failed (${platform}/${externalId}): ${err?.message || err}`,
      );
      return true;
    }
  }

  /**
   * Map `remoteId` (platform message ID) → DB Message row. Dùng bởi 4 receipt
   * handlers (FB/IG/Zalo/Telegram) khi nhận delivery/read event từ platform →
   * tìm message tương ứng trong DB để update status.
   *
   * Index `@@index([tenantId, remoteId])` đã có sẵn trên Message model → O(1) lookup.
   *
   * CHỈ tìm message direction='outbound' vì receipt chỉ apply cho tin admin gửi đi.
   * (Tin inbound đã có status='sent' sẵn — không cần receipt từ platform.)
   *
   * Edge case: nếu cùng remoteId có nhiều row (vd: retry send tạo message mới), lấy
   * row MỚI NHẤT theo `createdAt` — receiver chỉ care về tin cuối cùng được gửi.
   */
  async findOutboundMessageByRemoteId(
    tenantId: string,
    platform: string,
    remoteId: string,
  ): Promise<{ id: string; conversationId: string; status: string } | null> {
    if (!remoteId) return null;
    const platformFilter =
      platform === 'facebook' || platform === 'fb_official'
        ? { in: ['facebook', 'fb_official'] }
        : platform;
    const msg = await this.prisma.message.findFirst({
      where: {
        tenantId,
        platform: platformFilter,
        remoteId,
        direction: 'outbound',
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true, conversationId: true, status: true },
    });
    return msg ? { id: msg.id, conversationId: msg.conversationId, status: msg.status } : null;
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
    metadata?: Record<string, any>;
    isGroup?: boolean;
    groupId?: string;
    groupTitle?: string;
    groupAvatar?: string;
    direction?: 'inbound' | 'outbound'; // outbound khi user tự nhắn từ Zalo/Telegram app
    remoteMessageId?: string;
    replyToRemoteId?: string;
    replyToCliMsgId?: string;
    replyQuoteText?: string;
    replyQuoteSender?: string;
    /** Raw Zalo event data — lưu nguyên bản để pass lại cho Zalo quote API khi reply */
    zaloQuoteData?: Record<string, any>;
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
      metadata,
      isGroup = false,
      groupId,
      groupTitle,
      groupAvatar,
      direction = 'inbound',
      remoteMessageId,
      replyToRemoteId,
      replyToCliMsgId,
      replyQuoteText,
      replyQuoteSender,
      zaloQuoteData,
    } = params;

    // 1. Kiểm tra kênh có tồn tại, còn kết nối và có mở nhận tin nhắn không
    const channel = await this.prisma.channel.findFirst({
      where: { id: channelId, tenantId },
    });

    if (!channel || channel.isConnected === false) {
      this.logger.log(`Kênh ${channelId} không tồn tại hoặc đã bị ngắt kết nối (isConnected=false). Bỏ qua tin nhắn.`);
      return null;
    }

    if ((channel as any).receiveMessages === false) {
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

    // 3-5. Upsert Customer, Upsert Conversation, Create Message — gộp trong 1 transaction.
    // Trước đây 3 bước ghi tuần tự (không transaction, check-then-create) → 2 nguy cơ:
    //   a) Lỗi giữa chừng: Conversation bị update lastMessageText/unreadCount mà không có
    //      Message tương ứng (mất atomicity).
    //   b) Race condition: 2 tin nhắn đến gần như đồng thời cho cùng 1 khách/hội thoại MỚI
    //      → cả 2 request cùng thấy "chưa tồn tại" (findFirst) → cùng create() → DUPLICATE
    //      Customer/Conversation rows cho cùng 1 remoteId.
    // Fix (b) cần @@unique(tenantId, platform, remoteId) trên Customer và
    // @@unique(tenantId, channelId, remoteId) trên Conversation (xem migration
    // 20260818000000_add_customer_conversation_unique_constraints) — request thua cuộc
    // trong race sẽ bị DB throw P2002 khi create(), bắt lỗi đó rồi fetch lại row của
    // request thắng thay vì tạo trùng. Không dùng upsert() thuần vì logic update có điều
    // kiện (không ghi đè tên thật bằng placeholder — xem comment bên dưới) mà upsert()
    // không biểu diễn được.
    const lastMsgText = content || (mediaUrl ? '[Hình ảnh/File]' : '');
    const convTitle = isGroup ? (groupTitle || `Nhóm Chat ${groupId}`) : customerName;
    const conversationBeforeTx = conversation;

    const { conversation: txConversation, message, conversationJustCreated, autoAssignedUserId, isDuplicateOutbound } = await this.prisma.$transaction(async (tx) => {
      // 3. Upsert Customer (Chỉ tạo Customer nếu là chat riêng 1-on-1)
      let customerId: string | undefined = undefined;
      if (!isGroup) {
        let customer = await tx.customer.findFirst({
          where: { tenantId, platform, remoteId: remoteCustomerUid },
        });
        let customerJustCreated = false;

        if (!customer) {
          try {
            customer = await tx.customer.create({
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
            customerJustCreated = true;
          } catch (err: any) {
            if (err?.code === 'P2002') {
              // Race: request khác vừa tạo customer này trước — lấy lại row đó thay vì lỗi.
              customer = await tx.customer.findFirst({
                where: { tenantId, platform, remoteId: remoteCustomerUid },
              });
            }
            if (!customer) throw err;
          }
        }

        if (!customerJustCreated) {
          // Cập nhật nếu tên đổi, hoặc có avatar mới (backfill avatar cho khách cũ thiếu ảnh).
          // Lưu ý: KHÔNG ghi đè tên thật bằng placeholder fallback ("Khách Zalo <UID>" / "Khách Telegram <ID>" / "Khách hàng" / "Khách hàng Facebook")
          // khi upstream listener không fetch được tên thật (getUserInfo timeout, stranger không phải bạn bè, Meta chặn GET /{psid}, v.v.)
          const isPlaceholder = this.isPlaceholderCustomerName(customerName);
          const nameChanged = !!customerName && customer.name !== customerName && !isPlaceholder;
          const avatarChanged = !!customerAvatar && customer.avatarUrl !== customerAvatar;
          // Backfill SĐT cho khách cũ chưa có (vd tạo trước khi listener biết lấy SĐT từ
          // getUserInfo) — chỉ điền khi customer đang chưa có, không ghi đè SĐT đã có
          // (có thể do nhân viên tự nhập tay, ưu tiên hơn dữ liệu tự động).
          const phoneChanged = !!customerPhone && !customer.phone;
          if (nameChanged || avatarChanged || phoneChanged) {
            customer = await tx.customer.update({
              where: { id: customer.id },
              data: {
                ...(nameChanged ? { name: customerName } : {}),
                avatarUrl: customerAvatar || customer.avatarUrl,
                ...(phoneChanged ? { phone: customerPhone } : {}),
              },
            });
          }
        }
        customerId = customer.id;
      }

      // Giao việc — tự động phân công: chỉ áp dụng cho hội thoại MỚI TẠO và
      // chat riêng (không auto-assign chat nhóm cho 1 cá nhân — xem B4 trong
      // tài liệu logic). conversationBeforeTx null nghĩa là hội thoại này chưa
      // tồn tại trước request này (có thể vẫn thua race, xử lý ở dưới).
      const autoAssignedUserId =
        !conversationBeforeTx && !isGroup
          ? await this.pickAutoAssignee(tx, tenantId, channelId, customerId)
          : null;
      // SLA tracking: hội thoại mới auto-assign được luôn là chưa ai giữ →
      // có người giữ, bắt đầu chu kỳ chờ phản hồi ngay từ lúc tạo.
      const autoAssignFirstResponseDueAt = autoAssignedUserId
        ? await this.slaService.computeFirstResponseDueAt(tenantId)
        : null;

      // 4. Upsert Conversation (Tách biệt hoàn toàn Chat Nhóm và Chat Riêng)
      let conv = conversationBeforeTx;
      let conversationJustCreated = false;
      if (!conv) {
        try {
          conv = await tx.conversation.create({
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
              assignedUserId: autoAssignedUserId,
              firstResponseDueAt: autoAssignFirstResponseDueAt,
            },
          });
          conversationJustCreated = true;
        } catch (err: any) {
          if (err?.code === 'P2002') {
            // Race: request khác vừa tạo conversation này trước — lấy lại row đó thay vì lỗi.
            conv = await tx.conversation.findFirst({
              where: { tenantId, channelId, remoteId: conversationRemoteId },
            });
          }
          if (!conv) throw err;
        }
      }

      // Chỉ ghi audit log + cập nhật lastAutoAssignedAt khi CHÍNH request này thắng
      // race và thật sự tạo ra conversation (conversationJustCreated) — request thua
      // race không tự gán lại, tránh double-assign.
      if (conversationJustCreated && autoAssignedUserId) {
        await tx.assignmentHistory.create({
          data: {
            tenantId,
            conversationId: conv.id,
            fromUserId: null,
            toUserId: autoAssignedUserId,
            action: 'ASSIGN',
            reason: null,
            actorId: 'SYSTEM',
          },
        });
        await tx.user.update({
          where: { id: autoAssignedUserId },
          data: { lastAutoAssignedAt: new Date() },
        });
      }

      if (!conversationJustCreated) {
        const shouldUpdatePrivateTitle =
          !isGroup &&
          !!customerName &&
          !this.isPlaceholderCustomerName(customerName) &&
          conv.title !== customerName;

        conv = await tx.conversation.update({
          where: { id: conv.id },
          data: {
            lastMessageAt: new Date(),
            lastMessageText: lastMsgText,
            // Khi có tin inbound từ khách: tăng unreadCount và tự động Mở lại (Re-open) nếu đã Resolve
            ...(direction === 'inbound'
              ? {
                  unreadCount: { increment: 1 },
                  isResolved: false,
                  resolvedAt: null,
                  resolvedBy: null,
                }
              : {}),
            // Chat nhóm: cập nhật tên/avatar nhóm nếu có giá trị mới (đề phòng đổi tên/đổi ảnh)
            // Chat riêng: cập nhật title khi đã lấy được tên thật (vd backfill từ 'Khách hàng Facebook' → tên thật)
            ...(isGroup
              ? {
                ...(groupTitle ? { title: groupTitle } : {}),
                ...(groupAvatar ? { avatarUrl: groupAvatar } : {}),
              }
              : shouldUpdatePrivateTitle
                ? { title: customerName }
                : {}),
          },
        });
      }

      // 5. Create Message (Kèm dedup cho outbound echo từ Zalo/Telegram/Facebook)
      if (direction === 'outbound') {
        const recentCutoff = new Date(Date.now() - 15000);
        const existingOutbound = await tx.message.findFirst({
          where: {
            conversationId: conv.id,
            direction: 'outbound',
            createdAt: { gte: recentCutoff },
            content: content || null,
            mediaUrl: mediaUrl || null,
          },
        });

        if (existingOutbound) {
          return {
            conversation: conv,
            message: existingOutbound,
            conversationJustCreated,
            autoAssignedUserId,
            isDuplicateOutbound: true,
          };
        }
      }

      let replyToId: string | null = null;
      const candidateRemoteIds = [
        replyToRemoteId,
        replyToCliMsgId,
      ].filter(Boolean).map(String);

      if (candidateRemoteIds.length > 0) {
        // 1. Tìm theo remoteId trên conversation
        let replied = await tx.message.findFirst({
          where: {
            conversationId: conv.id,
            remoteId: { in: candidateRemoteIds },
          },
          select: { id: true },
          orderBy: { createdAt: 'desc' },
        });

        // 2. Nếu chưa thấy, tìm trong metadata (zaloQuoteData.cliMsgId hoặc zaloQuoteData.msgId)
        if (!replied && candidateRemoteIds.length > 0) {
          const recentMsgs = await tx.message.findMany({
            where: { conversationId: conv.id },
            select: { id: true, metadata: true },
            orderBy: { createdAt: 'desc' },
            take: 50,
          });
          for (const m of recentMsgs) {
            const meta = m.metadata as Record<string, any> | null;
            const q = meta?.zaloQuoteData;
            if (q) {
              const metaMsgId = String(q.msgId || '');
              const metaCliId = String(q.cliMsgId || '');
              if (
                (metaMsgId && candidateRemoteIds.includes(metaMsgId)) ||
                (metaCliId && candidateRemoteIds.includes(metaCliId))
              ) {
                replied = { id: m.id };
                break;
              }
            }
          }
        }

        if (replied) {
          replyToId = replied.id;
        }
      }

      // Lưu replySnippet vào metadata để nếu replied message không tìm thấy trong DB (tin cũ hoặc trước kết nối),
      // giao diện frontend vẫn hiển thị được trích dẫn nội dung tin gốc
      const replySnippet = (replyQuoteText || replyToRemoteId) ? {
        text: replyQuoteText || '',
        senderName: replyQuoteSender || '',
        remoteId: replyToRemoteId || '',
      } : undefined;

      const persistedStatus = direction === 'outbound' ? 'sent' : 'delivered';
      const msg = await tx.message.create({
        data: {
          tenantId,
          conversationId: conv.id,
          platform,
          direction,
          contentType,
          content: content || null,
          mediaUrl: mediaUrl || null,
          metadata: {
            ...(metadata || {}),
            ...(zaloQuoteData ? { zaloQuoteData } : {}),
            ...(replySnippet ? { replySnippet } : {}),
          } as any,
          senderName: direction === 'outbound' ? (channel.name || customerName) : customerName,
          senderAvatar: direction === 'outbound' ? (channel.avatarUrl ?? null) : customerAvatar,
          remoteId: remoteMessageId || (metadata as any)?.remoteId || null,
          replyToId,
          // Tin đã có mặt trên nền tảng gốc (inbound từ khách hoặc outbound echo từ app gốc / auto-reply)
          // KHÔNG được để default 'pending' vì không có outbound worker nào xử lý lại → tránh spinner quay mãi.
          status: persistedStatus,
        },
      });

      return { conversation: conv, message: msg, conversationJustCreated, autoAssignedUserId, isDuplicateOutbound: false };
    });

    conversation = txConversation;

    if (isDuplicateOutbound) {
      this.logger.log(
        `[Outbound Dedup] Bỏ qua tin nhắn outbound echo từ ${platform} (id=${message.id}, conv=${conversation.id})`,
      );
      return { conversation, message };
    }

    this.logger.log(`Received ${direction} message: sender=${customerName}, isGroup=${isGroup}, convId=${conversation.id}`);

    // Ca làm việc / Giờ hành chính: khách nhắn ngoài giờ → tự động trả lời 1
    // lần (debounce vài giờ), không phân biệt hội thoại mới hay cũ.
    if (direction === 'inbound' && channel) {
      await this.maybeSendBusinessHoursAutoReply(tenantId, channel, conversation);
    }

    // Báo cho người vừa được hệ thống tự động giao (tái dùng cơ chế
    // conversation_assigned — FE đã có badge/banner sẵn, chỉ cần actorId
    // đặc biệt 'SYSTEM' để FE hiển thị khác đi thay vì tên người).
    if (conversationJustCreated && autoAssignedUserId) {
      this.notificationService.notifyConversationAssigned(tenantId, autoAssignedUserId, {
        conversationId: conversation.id,
        assignedBy: 'SYSTEM',
        assignedByRole: 'system',
        reason: null,
      });
    } else if (conversationJustCreated && !isGroup && !autoAssignedUserId) {
      // Không ai đủ điều kiện (offline hết / đầy tải hết / kênh chưa cấp quyền ai) →
      // hội thoại vào hàng chờ Unassigned như cũ, nhưng cảnh báo ngay cho quản lý.
      this.inboxGateway.emitUnassignedAlert(tenantId, {
        conversationId: conversation.id,
        channelId,
      });
    }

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
      metadata: message.metadata,
      senderName: message.senderName,
      senderAvatar: message.senderAvatar,
      replyToId: message.replyToId,
      status: message.status || (direction === 'outbound' ? 'sent' : 'delivered'),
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

    // Tự động kích hoạt Trợ lý AI (L1 Gợi ý / L2 Tự động trả lời) qua cơ chế Debounce gom tin nhắn
    if (direction === 'inbound' && !isGroup && content) {
      this.handleInboundAiDebounced(tenantId, channel, conversation, content);
    }

    // Auto-detect ngôn ngữ khách hàng khi nhận tin inbound text (chat 1-on-1)
    // Fire-and-forget: không block flow nhận tin chính, lỗi chỉ log warning.
    if (direction === 'inbound' && !isGroup && content && contentType === 'text' && conversation.customerId) {
      this.autoDetectCustomerLanguage(tenantId, conversation.customerId, content).catch(
        (err: Error) => this.logger.warn(`Auto language detection failed: ${err.message}`),
      );
    }

    // Gửi Web Push Notification khi có tin nhắn mới từ khách hàng
    if (direction === 'inbound') {
      const platform = (conversation.platform || channel?.platform || '').toUpperCase();
      const senderTitle = platform
        ? `${message.senderName || 'Khách hàng'} (${platform})`
        : (message.senderName || 'Khách hàng');
      const snippet = message.content || (message.mediaUrl ? '[Đã gửi một hình ảnh/tệp tin]' : 'Bạn có tin nhắn mới');
      const pushPayload = {
        title: senderTitle,
        body: snippet,
        url: `/dashboard/inbox?conversationId=${conversation.id}`,
        convId: conversation.id,
        badgeCount: 1,
      };

      if (conversation.assignedUserId) {
        this.pushService
          .sendToUser(conversation.assignedUserId, pushPayload)
          .catch((err: Error) => this.logger.warn(`Push to assigned user failed: ${err.message}`));
      } else {
        this.pushService
          .sendToTenant(tenantId, pushPayload)
          .catch((err: Error) => this.logger.warn(`Push to tenant failed: ${err.message}`));
      }
    }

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
   *
   * Dùng $transaction để đảm bảo atomicity. Trước đây chạy 2 query tuần tự
   * (conversation.delete → customer.delete) → nếu query 2 fail sau khi query 1 OK:
   * - Customer bị xoá vĩnh viễn trong khi conversation (orphan) tồn tại
   * - Hoặc ngược lại: customer còn, conversation mất → FK cascade nhưng data dơ
   */
  async hardDeleteConversation(tenantId: string, convId: string): Promise<boolean> {
    const conv = await this.prisma.conversation.findFirst({
      where: { id: convId, tenantId },
    });
    if (!conv) throw new NotFoundException('Không tìm thấy cuộc hội thoại');

    const customerId = conv.customerId;

    await this.prisma.$transaction([
      this.prisma.conversation.delete({ where: { id: convId } }),
      ...(customerId
        ? [this.prisma.customer.delete({ where: { id: customerId } })]
        : []),
    ]);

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

  // ─── Auto-assignment (giao việc) ────────────────────────────

  /**
   * 1 nhân viên có đủ điều kiện nhận thêm hội thoại trên kênh này không:
   * active, có quyền trên kênh (StaffChannelAccess), và chưa chạm capacity
   * (maxConcurrentConversations null = không giới hạn).
   */
  private async isEligibleAssignee(
    tx: any,
    tenantId: string,
    channelId: string,
    userId: string,
  ): Promise<boolean> {
    const user = await tx.user.findFirst({
      where: { id: userId, tenantId, isActive: true },
      select: {
        maxConcurrentConversations: true,
        channelAccess: { where: { channelId }, select: { id: true } },
      },
    });
    if (!user || user.channelAccess.length === 0) return false;
    if (user.maxConcurrentConversations == null) return true;

    const openCount = await tx.conversation.count({
      where: { tenantId, assignedUserId: userId, isDeleted: false },
    });
    return openCount < user.maxConcurrentConversations;
  }

  /**
   * Chọn người nhận cho 1 hội thoại MỚI tạo (chat riêng, chưa từng tồn tại):
   *   1. Continuity — khách quen có chủ cũ (Customer.assignedUserId) còn đủ điều
   *      kiện (active + quyền kênh + chưa đầy tải) → gán lại cho họ ngay.
   *   2. Round-robin — trong tập nhân viên `staff` active có quyền kênh và chưa
   *      đầy tải, chọn người có `lastAutoAssignedAt` cũ nhất (null = ưu tiên nhất,
   *      tức nhân viên mới/chưa từng được tự động giao việc).
   *   3. Không ai đủ điều kiện → trả null, hội thoại vào hàng chờ Unassigned như cũ.
   *
   * Ca làm việc / Giờ hành chính: nếu tenant đã bật giới hạn giờ và hiện đang
   * NGOÀI giờ, coi như không ai "đang trực" — trả null ngay, không chạy
   * continuity/round-robin.
   */
  private async pickAutoAssignee(
    tx: any,
    tenantId: string,
    channelId: string,
    customerId?: string,
  ): Promise<string | null> {
    const businessHours = await this.businessHoursService.getConfig(tenantId);
    if (!this.businessHoursService.isWithinBusinessHours(businessHours)) {
      return null;
    }

    if (customerId) {
      const customer = await tx.customer.findFirst({
        where: { id: customerId },
        select: { assignedUserId: true },
      });
      if (
        customer?.assignedUserId &&
        (await this.isEligibleAssignee(tx, tenantId, channelId, customer.assignedUserId))
      ) {
        return customer.assignedUserId;
      }
    }

    const candidates = await tx.user.findMany({
      where: {
        tenantId,
        isActive: true,
        role: { name: 'staff' },
        channelAccess: { some: { channelId } },
      },
      select: { id: true, maxConcurrentConversations: true, lastAutoAssignedAt: true },
    });
    if (candidates.length === 0) return null;

    const eligible: typeof candidates = [];
    for (const c of candidates) {
      if (c.maxConcurrentConversations == null) {
        eligible.push(c);
        continue;
      }
      const openCount = await tx.conversation.count({
        where: { tenantId, assignedUserId: c.id, isDeleted: false },
      });
      if (openCount < c.maxConcurrentConversations) eligible.push(c);
    }
    if (eligible.length === 0) return null;

    eligible.sort((a, b) => {
      const at = a.lastAutoAssignedAt ? new Date(a.lastAutoAssignedAt).getTime() : 0;
      const bt = b.lastAutoAssignedAt ? new Date(b.lastAutoAssignedAt).getTime() : 0;
      return at - bt;
    });
    return eligible[0].id;
  }

  /**
   * Ca làm việc / Giờ hành chính: khách nhắn ngoài giờ hành chính đã cấu hình →
   * gửi 1 tin tự động báo ngoài giờ, debounce theo
   * BUSINESS_HOURS_AUTO_REPLY_DEBOUNCE_MS để không spam mỗi tin nhắn khách gửi
   * thêm trong lúc đang ngoài giờ.
   */
  private async maybeSendBusinessHoursAutoReply(
    tenantId: string,
    channel: any,
    conv: { id: string; remoteId: string },
  ): Promise<void> {
    const config = await this.businessHoursService.getConfig(tenantId);
    if (!config.enabled || this.businessHoursService.isWithinBusinessHours(config)) return;

    const recentAutoReply = await this.prisma.message.findFirst({
      where: {
        conversationId: conv.id,
        direction: 'outbound',
        createdAt: { gte: new Date(Date.now() - BUSINESS_HOURS_AUTO_REPLY_DEBOUNCE_MS) },
        metadata: { path: ['isBusinessHoursAutoReply'], equals: true },
      },
    });
    if (recentAutoReply) return;

    const bridge = this.bridgeRegistry.tryGet(channel.platform);
    if (!bridge) return;

    const sent = await bridge.sendMessage(channel, conv.remoteId, { content: config.autoReplyMessage });
    if (!sent) return;

    const msg = await this.prisma.message.create({
      data: {
        tenantId,
        conversationId: conv.id,
        platform: channel.platform,
        direction: 'outbound',
        contentType: 'text',
        content: config.autoReplyMessage,
        metadata: { isBusinessHoursAutoReply: true },
        senderName: channel.name,
        senderAvatar: channel.avatarUrl,
        remoteId: (sent as any)?.remoteId ? String((sent as any).remoteId) : null,
        status: 'sent',
      },
    });

    await this.prisma.conversation.update({
      where: { id: conv.id },
      data: { lastMessageAt: new Date(), lastMessageText: config.autoReplyMessage },
    });

    this.inboxGateway.emitNewMessage(tenantId, {
      id: msg.id,
      tenantId: msg.tenantId,
      conversationId: msg.conversationId,
      platform: msg.platform,
      direction: msg.direction,
      contentType: msg.contentType,
      content: msg.content,
      mediaUrl: msg.mediaUrl,
      metadata: msg.metadata,
      senderName: msg.senderName,
      senderAvatar: msg.senderAvatar,
      status: 'sent',
      createdAt: msg.createdAt instanceof Date ? msg.createdAt.toISOString() : msg.createdAt,
    });
    this.inboxGateway.emitConversationUpdated(tenantId, {
      id: conv.id,
      lastMessageAt: new Date().toISOString(),
      lastMessageText: config.autoReplyMessage,
    });
  }

  // ─── Assignment (BR-04) ──────────────────────────────────────

  /**
   * Gán thủ công 1 conversation cho 1 staff (hoặc bỏ gán bằng null).
   *
   * Authz:
   *   - OrgAdmin/Manager: gán tuỳ ý trong tenant.
   *   - Staff: chỉ được reassign conversation đang được gán cho chính mình
   *           (khi nhân viên đó không xử lý được, muốn chuyển cho người khác).
   *           Không được gán cho mình (idempotent, trả về state hiện tại).
   */
  async assignConversation(
    tenantId: string,
    conversationId: string,
    actor: ActorScope,
    assigneeUserId: string | null,
    accessibleChannelIds?: AccessibleChannelIds,
    reason?: string,
  ): Promise<{ id: string; assignedUserId: string | null }> {
    if (actor.role !== 'orgadmin' && actor.role !== 'manager' && actor.role !== 'staff') {
      throw new ForbiddenException('Bạn không có quyền gán cuộc hội thoại');
    }

    const existing = await this.prisma.conversation.findFirst({
      where: { id: conversationId, tenantId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy cuộc hội thoại');
    }

    // Staff chỉ được reassign conversation của chính mình.
    if (actor.role === 'staff' && existing.assignedUserId !== actor.id) {
      throw new ForbiddenException(
        'Bạn chỉ có thể chuyển cuộc hội thoại đang được gán cho mình',
      );
    }

    // Khóa hội thoại VIP: staff không được tự chuyển hội thoại đang khóa —
    // chỉ orgadmin/manager (người khóa/mở khóa được) mới thao tác được lúc này.
    if (existing.isLocked && actor.role === 'staff') {
      throw new ForbiddenException(
        'Hội thoại này đang bị khóa — chỉ Quản lý/Chủ doanh nghiệp mới chuyển được',
      );
    }

    // P0 (Giao việc): Staff chủ động chuyển việc phải ghi lý do — tránh chuyển
    // vô cớ / đá trách nhiệm qua lại. OrgAdmin/Manager gán hàng loạt nên không ép.
    const trimmedReason = reason?.trim() || null;
    if (actor.role === 'staff' && !trimmedReason) {
      throw new BadRequestException('Vui lòng nhập lý do khi chuyển cuộc hội thoại');
    }

    // assignee phải thuộc cùng tenant và đang active
    if (assigneeUserId) {
      const assignee = await this.prisma.user.findFirst({
        where: { id: assigneeUserId, tenantId, isActive: true },
        select: {
          id: true,
          role: { select: { name: true } },
          channelAccess: { where: { channelId: existing.channelId }, select: { id: true } },
        },
      });
      if (!assignee) {
        throw new NotFoundException(
          'Nhân viên được gán không tồn tại hoặc đã bị vô hiệu',
        );
      }
      // Chặn gán nhầm kênh: người nhận phải được cấp quyền trên kênh của hội thoại
      // (OrgAdmin có toàn quyền nên được miễn). Kiểm tra ở backend để không phụ
      // thuộc vào việc UI đã lọc danh sách nhân viên hay chưa.
      if (assignee.role?.name !== 'orgadmin' && !assignee.channelAccess?.length) {
        throw new BadRequestException(
          'Nhân viên này không được phân quyền quản lý kênh của cuộc hội thoại — không thể gán',
        );
      }
    }

    // Check quyền channel: Manager/Staff chỉ assign được conversation thuộc kênh mình có quyền.
    // OrgAdmin thấy hết (accessibleChannelIds === null).
    if (accessibleChannelIds !== undefined && accessibleChannelIds !== null) {
      if (
        accessibleChannelIds.length === 0 ||
        !accessibleChannelIds.includes(existing.channelId)
      ) {
        throw new ForbiddenException(
          'Bạn không có quyền thao tác trên cuộc hội thoại thuộc kênh này',
        );
      }
    }

    const fromUserId = existing.assignedUserId;
    const action = assigneeUserId === null ? 'UNASSIGN' : fromUserId ? 'REASSIGN' : 'ASSIGN';

    // Chặn đá việc liên tục — staff không được chuyển tiếp quá N lần trong
    // 1 khoảng thời gian ngắn. OrgAdmin/Manager không bị giới hạn.
    if (action === 'REASSIGN' && actor.role === 'staff') {
      const since = new Date(Date.now() - MAX_CONSECUTIVE_TRANSFERS_WINDOW_MS);
      const recentTransferCount = await this.prisma.assignmentHistory.count({
        where: { tenantId, conversationId, action: 'REASSIGN', createdAt: { gte: since } },
      });
      if (recentTransferCount >= MAX_CONSECUTIVE_TRANSFERS) {
        throw new ForbiddenException(
          'Hội thoại này đã được chuyển quá nhiều lần trong thời gian ngắn — nhờ Quản lý/Chủ doanh nghiệp xử lý thay vì tiếp tục chuyển.',
        );
      }
    }

    // SLA tracking: chuyển từ chưa ai giữ → có người giữ = bắt đầu 1 chu kỳ
    // chờ phản hồi mới. Không tính khi CHUYỂN giữa 2 người (đã có người phụ
    // trách từ trước, tổ chức coi như đã "nhận việc" từ lúc đó).
    const startsNewSlaClock = fromUserId === null && assigneeUserId !== null;
    const firstResponseDueAt = startsNewSlaClock
      ? await this.slaService.computeFirstResponseDueAt(tenantId)
      : undefined;

    const updated = await this.prisma.$transaction(async (tx) => {
      const u = await tx.conversation.update({
        where: { id: conversationId },
        data: {
          assignedUserId: assigneeUserId,
          ...(startsNewSlaClock
            ? { firstResponseDueAt, firstRespondedAt: null, slaEscalatedAt: null }
            : {}),
        },
        select: { id: true, assignedUserId: true },
      });
      await tx.assignmentHistory.create({
        data: {
          tenantId,
          conversationId,
          fromUserId,
          toUserId: assigneeUserId,
          action,
          reason: trimmedReason,
          actorId: actor.id,
        },
      });

      // Đồng bộ sang khách hàng 1-1 để màn "Giao việc" theo dõi được lượt giao này.
      // Mỗi lần đổi người phụ trách = 1 lượt giao mới → reset "đã xem".
      if (existing.customerId && !existing.isGroup && assigneeUserId !== fromUserId) {
        await tx.customer.updateMany({
          where: { id: existing.customerId, tenantId },
          data: {
            assignedUserId: assigneeUserId,
            assignedAt: assigneeUserId ? new Date() : null,
            assignmentViewedAt: null,
          },
        });
      }
      return u;
    });

    this.logger.log(
      `Conversation ${conversationId} assigned → ${assigneeUserId ?? '(unassigned)'} by ${actor.id} (${actor.role})`,
    );

    this.inboxGateway.emitConversationUpdated(tenantId, {
      id: updated.id,
      assignedUserId: updated.assignedUserId,
    });

    // Báo riêng cho người vừa được giao việc (không tự báo cho chính actor),
    // kèm lý do (nếu có) để họ biết ngay vì sao mà không phải hỏi lại.
    if (assigneeUserId && assigneeUserId !== actor.id) {
      this.notificationService.notifyConversationAssigned(tenantId, assigneeUserId, {
        conversationId: updated.id,
        assignedBy: actor.id,
        assignedByRole: actor.role,
        reason: trimmedReason,
      });
    }

    return updated;
  }

  /**
   * Hàng chờ "Chưa ai nhận" cho màn Giao việc (chỉ orgadmin/manager).
   *
   * Trả về các hội thoại chưa có người phụ trách + với mỗi kênh liên quan là
   * danh sách nhân viên ĐỦ ĐIỀU KIỆN nhận (active, có quyền trên đúng kênh đó,
   * kèm tải hiện tại) để UI chỉ cho chọn đúng người — tránh gán chéo kênh.
   * Manager chỉ thấy hội thoại thuộc các kênh mình được cấp quyền.
   */
  async getUnassignedQueue(
    tenantId: string,
    actor: ActorScope,
    accessibleChannelIds?: AccessibleChannelIds,
  ) {
    if (actor.role !== 'orgadmin' && actor.role !== 'manager') {
      throw new ForbiddenException('Chỉ Quản lý/Chủ doanh nghiệp mới xem được hàng chờ giao việc');
    }

    const where = applyChannelScope(
      { tenantId, assignedUserId: null, isDeleted: false, isResolved: false } as Prisma.ConversationWhereInput,
      accessibleChannelIds ?? null,
    );

    const [total, conversations] = await Promise.all([
      this.prisma.conversation.count({ where }),
      this.prisma.conversation.findMany({
        where,
        orderBy: [{ lastMessageAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
        take: UNASSIGNED_QUEUE_LIMIT,
        select: {
          id: true,
          channelId: true,
          platform: true,
          title: true,
          avatarUrl: true,
          isGroup: true,
          isLocked: true,
          lastMessageAt: true,
          lastMessageText: true,
          unreadCount: true,
          customer: { select: { name: true, avatarUrl: true } },
        },
      }),
    ]);

    const channelIds = Array.from(new Set(conversations.map((c) => c.channelId)));
    if (channelIds.length === 0) {
      return { total, conversations: [], channels: [] };
    }

    const [channels, users] = await Promise.all([
      this.prisma.channel.findMany({
        where: { id: { in: channelIds }, tenantId },
        select: { id: true, name: true, platform: true, avatarUrl: true },
      }),
      this.prisma.user.findMany({
        where: {
          tenantId,
          isActive: true,
          role: { name: { in: ['manager', 'staff'] } },
          channelAccess: { some: { channelId: { in: channelIds } } },
        },
        select: {
          id: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          maxConcurrentConversations: true,
          role: { select: { name: true } },
          channelAccess: { where: { channelId: { in: channelIds } }, select: { channelId: true } },
        },
      }),
    ]);

    const loadRows = users.length
      ? await this.prisma.conversation.groupBy({
          by: ['assignedUserId'],
          where: { tenantId, isDeleted: false, assignedUserId: { in: users.map((u) => u.id) } },
          _count: { _all: true },
        })
      : [];
    const openCountByUser = new Map<string, number>(
      loadRows.map((r) => [r.assignedUserId as string, r._count._all]),
    );

    const channelMap = new Map(channels.map((c) => [c.id, c]));
    return {
      total,
      conversations: conversations.map((c) => ({
        id: c.id,
        channelId: c.channelId,
        platform: c.platform,
        title: c.customer?.name || c.title || 'Khách hàng',
        avatarUrl: c.customer?.avatarUrl || c.avatarUrl || null,
        isGroup: c.isGroup,
        isLocked: c.isLocked,
        lastMessageAt: c.lastMessageAt ? c.lastMessageAt.toISOString() : null,
        lastMessageText: c.lastMessageText,
        unreadCount: c.unreadCount,
      })),
      channels: channelIds.map((channelId) => {
        const ch = channelMap.get(channelId);
        return {
          id: channelId,
          name: ch?.name ?? 'Kênh không rõ',
          platform: ch?.platform ?? null,
          avatarUrl: ch?.avatarUrl ?? null,
          assignees: users
            .filter((u) => u.channelAccess.some((a) => a.channelId === channelId))
            .map((u) => {
              const openCount = openCountByUser.get(u.id) ?? 0;
              const max = u.maxConcurrentConversations;
              return {
                id: u.id,
                displayName: u.displayName || u.username,
                avatarUrl: u.avatarUrl,
                role: u.role?.name,
                openCount,
                maxConcurrent: max,
                isFull: max != null && openCount >= max,
              };
            }),
        };
      }),
    };
  }

  /**
   * Giao hàng loạt các hội thoại CHƯA AI NHẬN cho 1 nhân viên. Từng hội thoại
   * đi qua assignConversation nên mọi kiểm tra (quyền kênh của người giao,
   * quyền kênh của người nhận, khóa VIP...) vẫn áp dụng; hội thoại nào lỗi
   * được báo riêng, không làm hỏng cả lô. Chỉ orgadmin/manager.
   */
  async bulkAssignUnassigned(
    tenantId: string,
    actor: ActorScope,
    conversationIds: string[],
    assigneeUserId: string,
    accessibleChannelIds?: AccessibleChannelIds,
    reason?: string,
  ): Promise<{
    assignedIds: string[];
    failed: Array<{ id: string; message: string }>;
  }> {
    if (actor.role !== 'orgadmin' && actor.role !== 'manager') {
      throw new ForbiddenException('Chỉ Quản lý/Chủ doanh nghiệp mới giao việc được');
    }
    const ids = Array.from(new Set(conversationIds.filter(Boolean)));
    if (ids.length === 0) {
      throw new BadRequestException('Chưa chọn cuộc hội thoại nào');
    }
    if (ids.length > BULK_ASSIGN_MAX) {
      throw new BadRequestException(`Chỉ giao tối đa ${BULK_ASSIGN_MAX} hội thoại mỗi lần`);
    }
    if (!assigneeUserId) {
      throw new BadRequestException('Chưa chọn nhân viên nhận việc');
    }

    const current = await this.prisma.conversation.findMany({
      where: { id: { in: ids }, tenantId },
      select: { id: true, assignedUserId: true },
    });
    const currentMap = new Map(current.map((c) => [c.id, c.assignedUserId]));

    const assignedIds: string[] = [];
    const failed: Array<{ id: string; message: string }> = [];
    for (const id of ids) {
      if (!currentMap.has(id)) {
        failed.push({ id, message: 'Không tìm thấy cuộc hội thoại' });
        continue;
      }
      // Hàng chờ chỉ dành cho hội thoại chưa ai nhận — người khác có thể đã
      // nhận/được gán trong lúc màn hình này đang mở.
      if (currentMap.get(id)) {
        failed.push({ id, message: 'Hội thoại đã có người nhận trước đó' });
        continue;
      }
      try {
        await this.assignConversation(tenantId, id, actor, assigneeUserId, accessibleChannelIds, reason);
        assignedIds.push(id);
      } catch (err) {
        failed.push({ id, message: (err as Error).message || 'Không thể giao hội thoại' });
      }
    }
    return { assignedIds, failed };
  }

  /**
   * Nhân viên thuộc tenant tự nhận 1 conversation chưa được ai gán.
   * BR-04: Staff + Manager + OrgAdmin đều có quyền tự pick khi hội thoại chưa
   *        có người giữ — phục vụ trường hợp doanh nghiệp chỉ có 1 admin/manager
   *        và không có staff để chuyển tay. OrgAdmin vẫn có thêm quyền
   *        assignConversation để gán thủ công cho người khác khi cần.
   *        Chỉ claim được khi assignedUserId IS NULL.
   */
  async selfClaimConversation(
    tenantId: string,
    conversationId: string,
    actor: ActorScope,
    accessibleChannelIds?: AccessibleChannelIds,
  ): Promise<{ id: string; assignedUserId: string | null }> {
    // Check channel access trước khi thực hiện atomic update — fail sớm với 403
    // rõ ràng thay vì để updateMany trả count=0 rồi mới phân biệt.
    if (accessibleChannelIds !== undefined && accessibleChannelIds !== null) {
      const exists = await this.prisma.conversation.findFirst({
        where: { id: conversationId, tenantId },
        select: { channelId: true },
      });
      if (!exists) {
        throw new NotFoundException('Không tìm thấy cuộc hội thoại');
      }
      if (
        accessibleChannelIds.length === 0 ||
        !accessibleChannelIds.includes(exists.channelId)
      ) {
        throw new ForbiddenException(
          'Bạn không có quyền trên cuộc hội thoại thuộc kênh này',
        );
      }
    }

    // SLA tracking: tự nhận luôn là chưa ai giữ → có người giữ, bắt đầu 1
    // chu kỳ chờ phản hồi mới.
    const firstResponseDueAt = await this.slaService.computeFirstResponseDueAt(tenantId);

    // Atomic update chỉ khi conversation chưa ai nhận VÀ không bị khóa (tránh
    // race 2 staff cùng click và tôn trọng khóa hội thoại VIP).
    const result = await this.prisma.$transaction(async (tx) => {
      const updateResult = await tx.conversation.updateMany({
        where: { id: conversationId, tenantId, assignedUserId: null, isLocked: false },
        data: { assignedUserId: actor.id, firstResponseDueAt, firstRespondedAt: null, slaEscalatedAt: null },
      });
      if (updateResult.count > 0) {
        await tx.assignmentHistory.create({
          data: {
            tenantId,
            conversationId,
            fromUserId: null,
            toUserId: actor.id,
            action: 'SELF_CLAIM',
            actorId: actor.id,
          },
        });
      }
      return updateResult;
    });

    if (result.count === 0) {
      // Có thể conversation không tồn tại, đã bị xóa, đang khóa, hoặc đã có người nhận trước.
      const exists = await this.prisma.conversation.findFirst({
        where: { id: conversationId, tenantId },
        select: { id: true, assignedUserId: true, isLocked: true },
      });
      if (!exists) {
        throw new NotFoundException('Không tìm thấy cuộc hội thoại');
      }
      if (exists.isLocked) {
        throw new ForbiddenException(
          'Hội thoại này đang bị khóa, không thể tự nhận',
        );
      }
      throw new ConflictException(
        'Hội thoại này đã có người nhận, không thể tự claim',
      );
    }

    this.logger.log(`Conversation ${conversationId} self-claimed by staff ${actor.id}`);

    this.inboxGateway.emitConversationUpdated(tenantId, {
      id: conversationId,
      assignedUserId: actor.id,
    });

    return { id: conversationId, assignedUserId: actor.id };
  }

  /**
   * Khóa hội thoại VIP — chỉ orgadmin/manager. Khi khóa, các quy trình TỰ ĐỘNG
   * (auto-assignment, auto-unassign khi nhân viên bị vô hiệu hóa, self-claim)
   * phải bỏ qua hội thoại này; orgadmin/manager vẫn gán/chuyển tay bình thường
   * (xem assignConversation).
   */
  async lockConversation(
    tenantId: string,
    conversationId: string,
    actor: ActorScope,
    accessibleChannelIds?: AccessibleChannelIds,
  ): Promise<{ id: string; isLocked: boolean }> {
    return this.setConversationLock(tenantId, conversationId, actor, true, accessibleChannelIds);
  }

  async unlockConversation(
    tenantId: string,
    conversationId: string,
    actor: ActorScope,
    accessibleChannelIds?: AccessibleChannelIds,
  ): Promise<{ id: string; isLocked: boolean }> {
    return this.setConversationLock(tenantId, conversationId, actor, false, accessibleChannelIds);
  }

  private async setConversationLock(
    tenantId: string,
    conversationId: string,
    actor: ActorScope,
    isLocked: boolean,
    accessibleChannelIds?: AccessibleChannelIds,
  ): Promise<{ id: string; isLocked: boolean }> {
    if (actor.role !== 'orgadmin' && actor.role !== 'manager') {
      throw new ForbiddenException('Chỉ Quản lý/Chủ doanh nghiệp mới khóa/mở khóa được hội thoại');
    }

    const existing = await this.prisma.conversation.findFirst({
      where: { id: conversationId, tenantId },
      select: { id: true, channelId: true },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy cuộc hội thoại');
    }

    if (accessibleChannelIds !== undefined && accessibleChannelIds !== null) {
      if (
        accessibleChannelIds.length === 0 ||
        !accessibleChannelIds.includes(existing.channelId)
      ) {
        throw new ForbiddenException(
          'Bạn không có quyền thao tác trên cuộc hội thoại thuộc kênh này',
        );
      }
    }

    const updated = await this.prisma.conversation.update({
      where: { id: conversationId },
      data: isLocked
        ? { isLocked: true, lockedBy: actor.id, lockedAt: new Date() }
        : { isLocked: false, lockedBy: null, lockedAt: null },
      select: { id: true, isLocked: true },
    });

    this.logger.log(
      `Conversation ${conversationId} ${isLocked ? 'locked' : 'unlocked'} by ${actor.id}`,
    );

    this.inboxGateway.emitConversationUpdated(tenantId, {
      id: updated.id,
      isLocked: updated.isLocked,
    });

    return updated;
  }

  /**
   * Lịch sử gán/chuyển/tự nhận/tự bỏ gán của 1 conversation (mới nhất ở cuối).
   * Quyền xem dùng chung scope với xem conversation: Staff chỉ xem được lịch sử
   * của hội thoại đang/đã từng gán cho mình hoặc đang chưa ai nhận.
   */
  async getAssignmentHistory(
    tenantId: string,
    conversationId: string,
    actor: ActorScope,
    accessibleChannelIds?: AccessibleChannelIds,
  ): Promise<AssignmentHistoryResponseDto[]> {
    const existing = await this.prisma.conversation.findFirst({
      where: { id: conversationId, tenantId },
      select: { id: true, channelId: true, assignedUserId: true },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy cuộc hội thoại');
    }

    if (accessibleChannelIds !== undefined && accessibleChannelIds !== null) {
      if (
        accessibleChannelIds.length === 0 ||
        !accessibleChannelIds.includes(existing.channelId)
      ) {
        throw new ForbiddenException(
          'Bạn không có quyền xem cuộc hội thoại thuộc kênh này',
        );
      }
    }

    if (
      actor.role === 'staff' &&
      existing.assignedUserId !== null &&
      existing.assignedUserId !== actor.id
    ) {
      throw new ForbiddenException(
        'Bạn không có quyền xem lịch sử gán việc của cuộc hội thoại này',
      );
    }

    const rows = await this.prisma.assignmentHistory.findMany({
      where: { tenantId, conversationId },
      orderBy: { createdAt: 'asc' },
    });

    const userIds = Array.from(
      new Set(
        rows
          .flatMap((r) => [r.fromUserId, r.toUserId, r.actorId])
          .filter((id): id is string => Boolean(id)),
      ),
    );

    const users =
      userIds.length > 0
        ? await this.prisma.user.findMany({
            where: { id: { in: userIds }, tenantId },
            select: { id: true, displayName: true, username: true },
          })
        : [];

    const userMap = new Map<string, string>();
    for (const u of users) {
      userMap.set(u.id, u.displayName || u.username);
    }

    return rows.map((r) => ({
      id: r.id,
      action: r.action,
      fromUserId: r.fromUserId,
      fromUserName:
        r.action === 'AI_HANDOVER'
          ? 'Trợ lý AI'
          : r.fromUserId
            ? userMap.get(r.fromUserId) ?? null
            : null,
      toUserId: r.toUserId,
      toUserName: r.toUserId ? userMap.get(r.toUserId) ?? null : null,
      actorId: r.actorId,
      actorName: r.actorId === 'AI_ASSISTANT' ? 'Trợ lý AI' : userMap.get(r.actorId) ?? null,
      reason: r.reason,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  // ── Message Actions ──────────────────────────────────────────

  /**
   * Toggle ghim tin nhắn
   */
  async togglePinMessage(tenantId: string, messageId: string): Promise<{ id: string; isPinned: boolean }> {
    const msg = await this.prisma.message.findFirst({
      where: { id: messageId, tenantId },
      select: { id: true, isPinned: true, conversationId: true },
    });
    if (!msg) throw new NotFoundException('Không tìm thấy tin nhắn');

    if (!msg.isPinned) {
      const currentPinnedCount = await this.prisma.message.count({
        where: { conversationId: msg.conversationId, isPinned: true },
      });
      if (currentPinnedCount >= 3) {
        throw new BadRequestException('Mỗi cuộc hội thoại chỉ được ghim tối đa 3 tin nhắn');
      }
    }

    const updated = await this.prisma.message.update({
      where: { id: messageId },
      data: { isPinned: !msg.isPinned },
    });

    this.inboxGateway.emitMessageUpdated(tenantId, {
      id: updated.id,
      conversationId: msg.conversationId,
      isPinned: updated.isPinned,
    });

    return { id: updated.id, isPinned: updated.isPinned };
  }

  /**
   * Thu hồi tin nhắn — cập nhật DB + gọi platform bridge nếu có remoteId
   */
  async revokeMessage(
    tenantId: string,
    messageId: string,
    actor: ActorScope,
  ): Promise<{ id: string; isRevoked: boolean }> {
    // BR-04: thu hồi/xóa tin nhắn là hành động nhạy cảm (xóa dấu vết giao tiếp với khách)
    // — chỉ OrgAdmin/Manager được phép. Trước đây ai cũng thu hồi được → có thể che giấu
    // nội dung đã gửi cho khách hàng, gây mất kiểm soát audit.
    if (actor.role !== 'orgadmin' && actor.role !== 'manager') {
      throw new ForbiddenException(
        'Chỉ Chủ doanh nghiệp / Quản lý mới thu hồi được tin nhắn',
      );
    }
    const msg = await this.prisma.message.findFirst({
      where: { id: messageId, tenantId },
      select: {
        id: true, conversationId: true, direction: true, isRevoked: true,
        remoteId: true, platform: true, content: true, mediaUrl: true,
        conversation: { select: { channelId: true, remoteId: true } },
      },
    });
    if (!msg) throw new NotFoundException('Không tìm thấy tin nhắn');
    if (msg.isRevoked) throw new BadRequestException('Tin nhắn đã được thu hồi trước đó');
    if (msg.direction !== 'outbound') throw new BadRequestException('Chỉ có thể thu hồi tin nhắn do bạn gửi');

    // Thu hồi trên nền tảng gốc (best-effort, không throw nếu fail)
    await this.revokeOnPlatform(msg).catch((err) => {
      this.logger.warn(`Không thể thu hồi trên nền tảng gốc (msgId=${messageId}): ${err?.message || err}`);
    });

    const updated = await this.prisma.message.update({
      where: { id: messageId },
      data: {
        isRevoked: true,
        content: null,
        mediaUrl: null,
      },
    });

    this.inboxGateway.emitMessageUpdated(tenantId, {
      id: updated.id,
      conversationId: msg.conversationId,
      isRevoked: true,
    });

    return { id: updated.id, isRevoked: true };
  }

  /**
   * Helper: Thu hồi tin nhắn trên Zalo/Telegram/Facebook
   */
  private async revokeOnPlatform(msg: {
    remoteId: string | null;
    platform: string;
    conversation: { channelId: string; remoteId: string };
  }): Promise<void> {
    if (!msg.remoteId) return; // Không có remoteId → tin chưa gửi platform hoặc platform không trả ID

    const channel = await this.prisma.channel.findFirst({
      where: { id: msg.conversation.channelId },
    });
    if (!channel) return;

    // Chỉ platform implement UndoCapable (hiện tại: Zalo) mới hỗ trợ unsend thật trên platform.
    // Telegram & Facebook: thu hồi trên VieChat DB only (API không hỗ trợ unsend tin nhắn bot).
    const bridge = this.bridgeRegistry.tryGet(channel.platform);
    if (bridge && isUndoCapable(bridge)) {
      try {
        const success = await bridge.revokeMessage(channel, msg.remoteId, msg.conversation.remoteId);
        if (success) {
          this.logger.log(`[${channel.platform}] Thu hồi thành công tin nhắn remoteId=${msg.remoteId}`);
        }
      } catch (err: unknown) {
        this.logger.warn(`[${channel.platform}] Thu hồi thất bại: ${err instanceof Error ? err.message : err}`);
      }
    }
  }

  /**
   * Xóa tin nhắn (hard delete từ DB)
   */
  async deleteMessage(
    tenantId: string,
    messageId: string,
    actor: ActorScope,
): Promise<{ success: boolean }> {
    // BR-04: xóa cứng tin nhắn = xóa dấu vết giao tiếp với khách → chỉ OrgAdmin/Manager.
    // Xem revokeMessage để biết lý do.
    if (actor.role !== 'orgadmin' && actor.role !== 'manager') {
      throw new ForbiddenException(
        'Chỉ Chủ doanh nghiệp / Quản lý mới xóa được tin nhắn',
      );
    }
    const msg = await this.prisma.message.findFirst({
      where: { id: messageId, tenantId },
      select: { id: true, conversationId: true },
    });
    if (!msg) throw new NotFoundException('Không tìm thấy tin nhắn');

    await this.prisma.message.delete({ where: { id: messageId } });

    this.inboxGateway.emitMessageDeleted(tenantId, {
      id: messageId,
      conversationId: msg.conversationId,
    });

    return { success: true };
  }

  /**
   * Toggle reaction (emoji) trên tin nhắn
   *
   * Validate emoji + userId/userName + max 50 reactions. Trước đây không
   * validate → user spam 1000 emoji → JSONB phình to; controller có fallback
   * 'unknown'/'User' làm audit trail lệch.
   */
  async reactToMessage(
    tenantId: string,
    messageId: string,
    emoji: string,
    userId: string,
    userName: string,
  ): Promise<{ id: string; reactions: unknown[] }> {
    // Validate emoji: 1-8 chars (đủ chứa emoji ZWJ sequence như 👨‍👩‍👧‍👦)
    if (typeof emoji !== 'string' || emoji.length === 0 || emoji.length > 8) {
      throw new BadRequestException('Emoji không hợp lệ');
    }

    // Validate userId: không chấp nhận 'unknown' fallback từ controller
    if (!userId || userId === 'unknown') {
      throw new BadRequestException('Thiếu thông tin người dùng để react');
    }

    const msg = await this.prisma.message.findFirst({
      where: { id: messageId, tenantId },
      select: { id: true, conversationId: true, reactions: true },
    });
    if (!msg) throw new NotFoundException('Không tìm thấy tin nhắn');

    const reactions: Array<{ emoji: string; userId: string; userName: string }> =
      Array.isArray(msg.reactions) ? (msg.reactions as Array<{ emoji: string; userId: string; userName: string }>) : [];

    // Giới hạn max 50 reactions per message (chống JSONB phình)
    const MAX_REACTIONS = 50;

    // Toggle: nếu user đã react cùng emoji → xóa, ngược lại → thêm
    const existingIdx = reactions.findIndex((r) => r.emoji === emoji && r.userId === userId);
    if (existingIdx >= 0) {
      reactions.splice(existingIdx, 1);
    } else {
      if (reactions.length >= MAX_REACTIONS) {
        throw new BadRequestException(
          `Tin nhắn đã đạt giới hạn ${MAX_REACTIONS} reactions. Vui lòng thu hồi reaction cũ trước.`,
        );
      }
      reactions.push({ emoji, userId, userName: (userName || 'User').substring(0, 64) });
    }

    const updated = await this.prisma.message.update({
      where: { id: messageId },
      data: { reactions: (reactions.length > 0 ? reactions : []) as any },
    });

    this.inboxGateway.emitMessageUpdated(tenantId, {
      id: updated.id,
      conversationId: msg.conversationId,
      reactions: updated.reactions,
    });

    return { id: updated.id, reactions };
  }

  /**
   * Chuyển tiếp tin nhắn sang 1 hoặc nhiều cuộc hội thoại
   * Gửi qua platform bridge của từng conversation đích
   */
  async forwardMessage(
    tenantId: string,
    messageId: string,
    targetConversationIds: string[],
  ): Promise<{ success: boolean; sentCount: number }> {
    const msg = await this.prisma.message.findFirst({
      where: { id: messageId, tenantId },
      select: { id: true, content: true, mediaUrl: true, contentType: true },
    });
    if (!msg) throw new NotFoundException('Không tìm thấy tin nhắn gốc');
    if (!msg.content && !msg.mediaUrl) throw new BadRequestException('Tin nhắn không có nội dung để chuyển tiếp');

    let sentCount = 0;

    // Batch load target conversations + channels
    const conversations = await this.prisma.conversation.findMany({
      where: { id: { in: targetConversationIds }, tenantId },
      select: { id: true, channelId: true, remoteId: true, platform: true },
    });

    for (const conv of conversations) {
      try {
        await this.sendMessage(tenantId, {
          conversationId: conv.id,
          content: msg.content || undefined,
          mediaUrl: msg.mediaUrl || undefined,
        });
        sentCount++;
      } catch (err: unknown) {
        this.logger.warn(`Forward to conv ${conv.id} failed: ${err instanceof Error ? err.message : err}`);
      }
    }

    return { success: sentCount > 0, sentCount };
  }

  /**
   * Bật/Tắt riêng Trợ lý AI cho cuộc hội thoại này (ghi đè cài đặt Kênh)
   */
  async toggleConversationAi(
    tenantId: string,
    conversationId: string,
    aiEnabled?: boolean | null,
    actor?: ActorScope,
    accessibleChannelIds?: AccessibleChannelIds,
  ): Promise<ConversationResponseDto> {
    let where: any = { id: conversationId, tenantId };
    if (actor) {
      where = applyStaffAssignmentScope(where, actor);
    }
    if (accessibleChannelIds !== undefined && accessibleChannelIds !== null) {
      where = applyChannelScope(where, accessibleChannelIds);
    }

    const conv = await this.prisma.conversation.findFirst({
      where,
      include: {
        customer: { select: { id: true, name: true, phone: true, avatarUrl: true, platform: true, remoteId: true } },
      },
    });

    if (!conv) {
      throw new NotFoundException('Không tìm thấy cuộc hội thoại');
    }

    const newAiEnabled = aiEnabled !== undefined ? aiEnabled : !(conv.aiEnabled ?? false);

    const updated = await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { aiEnabled: newAiEnabled },
      include: {
        customer: { select: { id: true, name: true, phone: true, avatarUrl: true, platform: true, remoteId: true } },
      },
    });

    this.inboxGateway.emitConversationUpdated(tenantId, {
      id: conversationId,
      aiEnabled: updated.aiEnabled,
    });

    return {
      id: updated.id,
      tenantId: updated.tenantId,
      channelId: updated.channelId,
      customerId: updated.customerId,
      platform: updated.platform,
      remoteId: updated.remoteId,
      title: updated.title,
      avatarUrl: updated.avatarUrl,
      isGroup: updated.isGroup,
      tagIds: updated.tagIds,
      lastMessageAt: updated.lastMessageAt,
      lastMessageText: updated.lastMessageText,
      unreadCount: updated.unreadCount,
      isPinned: updated.isPinned,
      isArchived: updated.isArchived,
      isMuted: updated.isMuted,
      isLocked: updated.isLocked,
      aiEnabled: updated.aiEnabled,
      customer: updated.customer,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }

  /**
   * AI Inbound Debounce Queue: Gom các tin nhắn đến liên tiếp trong 5s từ cùng 1 cuộc trò chuyện
   * để AI xử lý toàn diện như người thật thay vì trả lời từng dòng tin nhỏ lẻ.
   */
  private handleInboundAiDebounced(
    tenantId: string,
    channel: any,
    conversation: any,
    content: string,
  ): void {
    const convId = conversation.id;
    const now = Date.now();

    // 1. Buffer incoming text
    if (!this.aiDebounceBuffers.has(convId)) {
      this.aiDebounceBuffers.set(convId, []);
      this.aiDebounceFirstArrival.set(convId, now);
    }
    this.aiDebounceBuffers.get(convId)!.push(content.trim());

    const firstArrival = this.aiDebounceFirstArrival.get(convId) || now;
    const totalElapsedMs = now - firstArrival;

    // 2. Clear pending debounce timer
    const existingTimer = this.aiDebounceTimers.get(convId);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    // 3. Hard-cap: Nếu khách đã gửi dồn dập quá 15 giây liên tục, lập tức kích hoạt AI
    const MAX_DEBOUNCE_WAIT_MS = 15000;
    if (totalElapsedMs >= MAX_DEBOUNCE_WAIT_MS) {
      this.fireAiDebounceBatch(tenantId, channel, conversation);
      return;
    }

    // Đọc thời gian debounce theo cấu hình AiConfig của tenant (cache 30s, fallback 5s)
    const cachedDebounce = this.aiDebounceConfigCache.get(tenantId);
    let debounceWaitMs = cachedDebounce?.ms ?? 5000;
    if (!cachedDebounce || now - cachedDebounce.fetchedAt > 30_000) {
      this.prisma.aiConfig
        .findUnique({
          where: { tenantId },
          select: { messageDebounceSeconds: true },
        })
        .then((cfg) => {
          const sec = cfg?.messageDebounceSeconds;
          const resolvedMs =
            typeof sec === 'number' && sec >= 1 && sec <= 15 ? sec * 1000 : 5000;
          this.aiDebounceConfigCache.set(tenantId, { ms: resolvedMs, fetchedAt: Date.now() });
        })
        .catch(() => undefined);
    }

    const timer = setTimeout(() => {
      this.fireAiDebounceBatch(tenantId, channel, conversation);
    }, debounceWaitMs);

    this.aiDebounceTimers.set(convId, timer);
  }

  /**
   * Kích hoạt đợt xử lý AI cho cụm tin nhắn đã được gom
   */
  private fireAiDebounceBatch(
    tenantId: string,
    channel: any,
    conversation: any,
  ): void {
    const convId = conversation.id;
    this.aiDebounceTimers.delete(convId);
    this.aiDebounceFirstArrival.delete(convId);

    const buffer = this.aiDebounceBuffers.get(convId) || [];
    this.aiDebounceBuffers.delete(convId);

    if (buffer.length === 0) return;

    // Ghép các dòng tin nhắn lại thành 1 đoạn văn bản hoàn chỉnh
    const combinedMessage = buffer.join('\n');
    this.logger.log(`[AI-Debounce] Firing AI Assistant for conv ${convId} with ${buffer.length} batched message(s): "${combinedMessage.replace(/\n/g, ' | ')}"`);

    this.triggerAiAssistant(tenantId, channel, conversation, combinedMessage).catch((err) => {
      this.logger.error(`AI Assistant trigger error for conv ${convId}: ${err.message}`);
    });
  }

  /**
   * Khách nhắn khi hội thoại còn trong cooldown của AI: đưa lại tin vào buffer và hẹn giờ
   * xử lý ngay khi cooldown kết thúc (trước đây tin bị bỏ im lặng → khách không được trả lời).
   */
  private deferAiUntilCooldownEnds(
    tenantId: string,
    channel: any,
    conversation: any,
    content: string,
    retryAfterSeconds?: number,
  ): void {
    const convId = conversation.id;
    const buffer = this.aiDebounceBuffers.get(convId) ?? [];
    // Tin bị hoãn luôn cũ hơn các tin mới đang chờ trong buffer
    buffer.unshift(content);
    this.aiDebounceBuffers.set(convId, buffer);
    if (!this.aiDebounceFirstArrival.has(convId)) {
      this.aiDebounceFirstArrival.set(convId, Date.now());
    }

    // Đã có timer (khách vừa nhắn thêm) → timer đó sẽ xử lý cả buffer, nếu vẫn cooldown thì hoãn tiếp
    if (this.aiDebounceTimers.has(convId)) return;

    const waitMs = Math.min(Math.max(retryAfterSeconds ?? 5, 1) * 1000 + 500, 120_000);
    const timer = setTimeout(() => {
      this.fireAiDebounceBatch(tenantId, channel, conversation);
    }, waitMs);
    this.aiDebounceTimers.set(convId, timer);
  }

  /**
   * Kích hoạt Trợ lý AI (L1 Gợi ý / L2 Tự động gửi) cho tin nhắn mới đến
   */
  private async triggerAiAssistant(
    tenantId: string,
    channel: any,
    conversation: any,
    incomingContent?: string,
  ): Promise<void> {
    if (!incomingContent || !incomingContent.trim()) return;

    // 1. Kiểm tra Master Gate AI của Tenant
    const aiConfig = await this.prisma.aiConfig.findUnique({ where: { tenantId } });
    if (!aiConfig) {
      this.logger.warn(`AI Assistant skipped: Chưa có cấu hình AI cho tenant ${tenantId}`);
      return;
    }
    if (!aiConfig.masterEnabled) {
      this.logger.log(`AI Assistant skipped: Công tắc tổng Master Gate AI đang TẮT (tenant=${tenantId})`);
      return;
    }

    // 2. Kiểm tra Quyền ưu tiên AI giữa Conversation và Channel:
    // conversation.aiEnabled: true -> BẬT riêng; false -> TẮT riêng; null -> kế thừa channel.aiEnabled
    const isAiActive = conversation.aiEnabled !== null && conversation.aiEnabled !== undefined
      ? conversation.aiEnabled
      : (channel?.aiEnabled ?? false);

    if (!isAiActive) {
      this.logger.log(`AI Assistant skipped: AI đang tắt cho cuộc hội thoại này (convId=${conversation.id}, convAi=${conversation.aiEnabled}, channelAi=${channel?.aiEnabled})`);
      return;
    }

    // 3. Kiểm tra loại trừ: Hội thoại bị Mute hoặc bị Khóa VIP
    if (conversation.isMuted || conversation.isLocked) {
      this.logger.log(`AI Assistant skipped: Cuộc hội thoại bị Mute hoặc bị Khóa VIP (convId=${conversation.id})`);
      return;
    }

    // 4. Kiểm tra loại trừ theo Pipeline Stage & Tag của khách hàng
    if (conversation.customerId) {
      const customer = await this.prisma.customer.findUnique({
        where: { id: conversation.customerId },
      });
      if (customer) {
        if (aiConfig.excludedPipelineStages?.includes(customer.pipelineStage)) {
          this.logger.log(`AI Assistant skipped: Customer pipeline stage "${customer.pipelineStage}" nằm trong danh sách loại trừ.`);
          return;
        }
        if (aiConfig.excludedTags && aiConfig.excludedTags.length > 0 && customer.tagIds) {
          const hasExcludedTag = aiConfig.excludedTags.some((t: number) => customer.tagIds.includes(t));
          if (hasExcludedTag) {
            this.logger.log(`AI Assistant skipped: Customer có gắn nhãn nằm trong danh sách loại trừ.`);
            return;
          }
        }
      }
    }

    const aiLevel = (channel?.aiLevel && channel.aiLevel !== 'Tắt' && channel.aiLevel !== 'inherit')
      ? channel.aiLevel
      : (aiConfig.autoReplyLevel || 'L1');

    // Đồng bộ cache debounce theo cấu hình thực tế của tenant
    if (typeof aiConfig.messageDebounceSeconds === 'number') {
      const clampedSec = Math.min(Math.max(aiConfig.messageDebounceSeconds, 1), 15);
      this.aiDebounceConfigCache.set(tenantId, {
        ms: clampedSec * 1000,
        fetchedAt: Date.now(),
      });
    }

    // 5. Kiểm tra Anti-Spam Rate Limit trước khi gọi AI (L2 Auto-send, hỗ trợ Redis)
    if (aiLevel === 'L2') {
      const rlConfig = {
        aiCooldownSeconds: aiConfig.aiCooldownSeconds,
        aiMaxPerHourPerChannel: aiConfig.aiMaxPerHourPerChannel,
        aiMaxPerDayPerTenant: aiConfig.aiMaxPerDayPerTenant,
      };
      const rateLimitCheck =
        typeof this.aiRateLimiter.canReplyAsync === 'function'
          ? await this.aiRateLimiter.canReplyAsync(tenantId, channel?.id, conversation.id, rlConfig)
          : this.aiRateLimiter.canReply(tenantId, channel?.id, conversation.id, rlConfig);

      if (!rateLimitCheck.allowed) {
        if (rateLimitCheck.kind === 'cooldown') {
          // Cooldown chỉ là tạm thời: hoãn tin nhắn đến khi hết cooldown thay vì bỏ rơi khách
          this.logger.warn(
            `[Anti-Spam] AI Auto-Reply deferred for conv ${conversation.id}: ${rateLimitCheck.reason}`,
          );
          this.deferAiUntilCooldownEnds(
            tenantId,
            channel,
            conversation,
            incomingContent,
            rateLimitCheck.retryAfterSeconds,
          );
        } else {
          this.logger.warn(`[Anti-Spam] AI Auto-Reply blocked for conv ${conversation.id}: ${rateLimitCheck.reason}`);
        }
        return;
      }
    }

    const aiResult = await this.aiEngineService.generateReply({
      tenantId,
      conversationId: conversation.id,
      incomingMessage: incomingContent,
      channelId: channel?.id,
      customerId: conversation.customerId,
    });

    if (!aiResult || !aiResult.reply) return;

    // Ghi Audit Log (kèm ARCH-D Retrieval Telemetry) vào CSDL
    await this.prisma.aiAuditLog.create({
      data: {
        tenantId,
        conversationId: conversation.id,
        customerId: conversation.customerId,
        channelId: channel?.id,
        provider: aiResult.provider,
        model: aiResult.model,
        level: aiLevel,
        promptTokens: aiResult.promptTokens,
        completionTokens: aiResult.completionTokens,
        totalCostUsd: aiResult.totalCostUsd,
        latencyMs: aiResult.latencyMs,
        toolCalls: aiResult.toolCallsExecuted as any,
        retrievalTelemetry: (aiResult.retrievalTelemetry as any) ?? undefined,
        matchedScenarioId: aiResult.matchedScenarioId,
        generatedReply: aiResult.reply,
        status: aiResult.isHandoverTriggered ? 'handover' : aiLevel === 'L2' ? 'sent' : 'suggested',
      },
    });

    if (aiResult.isHandoverTriggered) {
      const handoverReason = aiResult.handoverReason || 'AI chuyển nhân viên phụ trách hỗ trợ trực tiếp';
      const customerName = conversation.customer?.name || conversation.title || 'Khách hàng';
      const assignedUserId: string | null = conversation.assignedUserId || null;

      // 1. Tạm tắt AI trên hội thoại này để tránh AI chen ngang khi nhân viên vào xử lý, đồng thời ghi vào Lịch sử bàn giao
      try {
        await this.prisma.conversation.update({
          where: { id: conversation.id },
          data: { aiEnabled: false },
        });
        await this.prisma.assignmentHistory.create({
          data: {
            tenantId,
            conversationId: conversation.id,
            fromUserId: null,
            toUserId: assignedUserId,
            action: 'AI_HANDOVER',
            reason: handoverReason,
            actorId: 'AI_ASSISTANT',
          },
        });
        this.inboxGateway.emitConversationUpdated(tenantId, {
          id: conversation.id,
          aiEnabled: false,
        });
      } catch (handoverDbErr: unknown) {
        const msg = handoverDbErr instanceof Error ? handoverDbErr.message : String(handoverDbErr);
        this.logger.warn(`Failed to persist AI handover state for conv ${conversation.id}: ${msg}`);
      }

      // 2. Ở chế độ L2: vẫn gửi câu thông báo đã chuyển nhân viên cho khách để khách không bị im lặng
      if (aiLevel === 'L2') {
        await this.sendMessage(tenantId, {
          conversationId: conversation.id,
          content: aiResult.reply,
          isAiGenerated: true,
        });
      }

      // 3. Phát cảnh báo realtime `ai_handover` (Chuông thông báo + Toast + Âm thanh + Banner đỏ/vàng trong Inbox)
      if (typeof this.inboxGateway.emitAiHandover === 'function') {
        this.inboxGateway.emitAiHandover(tenantId, {
          conversationId: conversation.id,
          customerName,
          assignedUserId,
          reason: handoverReason,
          customerMessage: incomingContent,
          aiReply: aiResult.reply,
          createdAt: new Date().toISOString(),
        });
      }

      // 4. Giữ tương thích ngược với banner L1 trên hội thoại đang mở
      this.inboxGateway.emitAiSuggestion(tenantId, {
        conversationId: conversation.id,
        suggestion: aiResult.reply,
        productCards: [],
        isHandover: true,
        handoverReason,
        provider: aiResult.provider,
        model: aiResult.model,
      });
      return;
    }

    if (aiLevel === 'L2' && !aiResult.isHandoverTriggered) {
      // 1. Tính toán độ trễ gõ phím theo độ dài tin nhắn (Tin nhắn càng dài thì gõ càng lâu)
      // Giới hạn chính xác trong khoảng cấu hình [typingDelayMinSeconds, typingDelayMaxSeconds]
      const minSec = Math.max(1, aiConfig.typingDelayMinSeconds ?? 2);
      const maxSec = Math.max(minSec, aiConfig.typingDelayMaxSeconds ?? 4);
      const minMs = minSec * 1000;
      const maxMs = maxSec * 1000;

      const replyLength = (aiResult.reply || '').trim().length;
      // Tốc độ gõ phím tự nhiên: Tin nhắn ngắn (< 15 ký tự) -> minMs, Tin nhắn dài (>= 100 ký tự) -> maxMs
      let delayMs: number;
      if (maxMs <= minMs) {
        delayMs = minMs;
      } else {
        const progress = Math.min(Math.max((replyLength - 15) / 85, 0), 1);
        delayMs = Math.round(minMs + progress * (maxMs - minMs));
      }

      this.logger.log(`[AI Auto-Reply] Reply length: ${replyLength} chars, calculated typing delay: ${delayMs}ms (config: ${minSec}s - ${maxSec}s)`);

      // 2. Phát sự kiện Đang soạn tin nhắn lên Web Inbox (WebSocket)
      this.inboxGateway.emitTyping(tenantId, {
        conversationId: conversation.id,
        isTyping: true,
        sender: 'ai',
      });

      // 3. Gửi hiệu ứng Đang nhập tin nhắn (Typing Indicator) trực tiếp ra Zalo / Facebook / Telegram
      const threadId = conversation.remoteId || conversation.id;
      const bridge = this.bridgeRegistry.tryGet(channel?.platform || '');
      const sendChannelTyping = () => {
        if (bridge && isTypingCapable(bridge) && channel && threadId) {
          bridge.sendTyping(channel, threadId).catch((err: any) => {
            this.logger.warn(`Failed to send real platform typing event to ${channel.platform}: ${err?.message || err}`);
          });
        }
      };

      // Gửi ngay lập tức
      sendChannelTyping();

      // Zalo / FB typing indicator hết hạn sau ~3 giây, nên duy trì gửi lại mỗi 2.2s trong suốt thời gian delayMs
      let typingInterval: NodeJS.Timeout | null = null;
      if (delayMs > 2200) {
        typingInterval = setInterval(() => {
          sendChannelTyping();
        }, 2200);
      }

      setTimeout(async () => {
        if (typingInterval) {
          clearInterval(typingInterval);
        }
        try {
          // 1. Gửi tin nhắn phản hồi / tư vấn đàm thoại của AI
          await this.sendMessage(tenantId, {
            conversationId: conversation.id,
            content: aiResult.reply,
            isAiGenerated: true,
          });

          // Ghi nhận phản hồi thành công vào Rate Limiter (Redis + fallback in-memory)
          if (typeof this.aiRateLimiter.recordReplyAsync === 'function') {
            await this.aiRateLimiter.recordReplyAsync(
              tenantId,
              channel?.id,
              conversation.id,
              aiConfig.aiCooldownSeconds ?? 30,
            );
          } else {
            this.aiRateLimiter.recordReply(tenantId, channel?.id, conversation.id);
          }

          // 2. Nếu AI có gợi ý sản phẩm cụ thể từ kho, tự động gửi ảnh + thông tin sản phẩm chuẩn (chuẩn giao diện & gửi ra Zalo/FB)
          if (aiResult.productCards && aiResult.productCards.length > 0) {
            // Send all products returned by AI/tool (already capped by maxProductResults config or LLM limit)
            for (const prod of aiResult.productCards) {
              const formattedPrice = prod.price > 0 ? `${prod.price.toLocaleString('vi-VN')}đ` : 'Liên hệ';

              // Only show original price if there's an actual discount (originalPrice > salePrice)
              const hasDiscount = prod.originalPrice && prod.originalPrice > 0 && prod.originalPrice > prod.price;
              const formattedOriginalPrice = hasDiscount
                ? `${prod.originalPrice.toLocaleString('vi-VN')}đ`
                : null;

              // Lưu ý: Tuyệt đối KHÔNG gửi description ra ngoài cho khách để giữ thẻ ngắn gọn, súc tích (mô tả chỉ dùng cho vector DB và LLM reasoning)
              let productText = `📦 [Mã SP: ${prod.code}] ${prod.name}\n💰 Giá bán: ${formattedPrice}`;
              if (formattedOriginalPrice) {
                productText += ` (Giá gốc: ${formattedOriginalPrice})`;
              }

              if (prod.unlockFeatures && prod.unlockFeatures.length > 0) {
                productText += `\n🔑 Mở khoá / Đặc điểm: ${prod.unlockFeatures.join(', ')}`;
              }

              if (prod.customAttributes && prod.customAttributes.length > 0) {
                prod.customAttributes.forEach((attr) => {
                  if (attr.name && attr.value) {
                    productText += `\n• ${attr.name}: ${attr.value}`;
                  }
                });
              }

              const mainImage =
                prod.imageUrls && prod.imageUrls.length > 0
                  ? prod.imageUrls[0]
                  : prod.imageUrl;

              // Thêm độ trễ nhẹ giữa các card để thứ tự gửi ra ngoài được mượt mà
              await new Promise((r) => setTimeout(r, 400));

              // Gửi tin nhắn sản phẩm kèm ảnh thật ra Zalo/Telegram/FB và hiển thị đẹp trên Web
              await this.sendMessage(tenantId, {
                conversationId: conversation.id,
                content: productText,
                mediaUrl: mainImage || undefined,
                contentType: mainImage ? 'image' : 'text',
                isAiGenerated: true,
              });
            }
          }
        } catch (sendErr: any) {
          this.logger.error(`Failed to auto-send AI reply: ${sendErr.message}`);
        } finally {
          // 2. Tắt hiệu ứng Đang soạn tin nhắn (Typing Indicator OFF)
          this.inboxGateway.emitTyping(tenantId, {
            conversationId: conversation.id,
            isTyping: false,
            sender: 'ai',
          });
        }
      }, delayMs);
    } else {
      // L1: Bắn gợi ý câu trả lời qua WebSocket để nhân viên duyệt nhanh 1-chạm
      this.inboxGateway.emitAiSuggestion(tenantId, {
        conversationId: conversation.id,
        suggestion: aiResult.reply,
        productCards: aiResult.productCards || [],
        isHandover: aiResult.isHandoverTriggered,
        provider: aiResult.provider,
        model: aiResult.model,
      });
    }
  }

  /**
   * Yêu cầu AI soạn sẵn câu gợi ý trả lời theo ngữ cảnh cuộc trò chuyện (L1 Co-pilot On-Demand)
   */
  async generateAiSuggestion(tenantId: string, conversationId: string) {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, tenantId },
    });

    if (!conversation) {
      throw new NotFoundException('Không tìm thấy cuộc hội thoại');
    }

    // Lấy tin nhắn gần nhất của khách hàng (inbound)
    const latestInboundMsg = await this.prisma.message.findFirst({
      where: {
        conversationId,
        tenantId,
        direction: 'inbound',
      },
      orderBy: { createdAt: 'desc' },
    });

    const incomingContent = latestInboundMsg?.content || 'Xin chào shop, tư vấn giúp tôi các mẫu sản phẩm phù hợp';

    const aiResult = await this.aiEngineService.generateReply({
      tenantId,
      conversationId: conversation.id,
      incomingMessage: incomingContent,
      channelId: conversation.channelId,
      customerId: conversation.customerId || undefined,
    });

    if (!aiResult || !aiResult.reply) {
      throw new BadRequestException('Trợ lý AI chưa thể tạo câu trả lời lúc này.');
    }

    // Ghi Audit Log
    await this.prisma.aiAuditLog.create({
      data: {
        tenantId,
        conversationId: conversation.id,
        customerId: conversation.customerId,
        channelId: conversation.channelId,
        provider: aiResult.provider,
        model: aiResult.model,
        level: 'L1',
        promptTokens: aiResult.promptTokens,
        completionTokens: aiResult.completionTokens,
        totalCostUsd: aiResult.totalCostUsd,
        latencyMs: aiResult.latencyMs,
        toolCalls: aiResult.toolCallsExecuted as any,
        retrievalTelemetry: (aiResult.retrievalTelemetry as any) ?? undefined,
        matchedScenarioId: aiResult.matchedScenarioId,
        generatedReply: aiResult.reply,
        status: 'suggested',
      },
    });

    const suggestionData = {
      conversationId: conversation.id,
      suggestion: aiResult.reply,
      productCards: aiResult.productCards || [],
      isHandover: aiResult.isHandoverTriggered,
      provider: aiResult.provider,
      model: aiResult.model,
    };

    // Bắn realtime qua WebSocket cho các nhân viên khác cùng xem
    this.inboxGateway.emitAiSuggestion(tenantId, suggestionData);

    return suggestionData;
  }

  /**
   * Đánh dấu cuộc hội thoại đã hoàn tất hỗ trợ (Resolved) hoặc Mở lại (Re-open)
   */
  async toggleResolveConversation(
    tenantId: string,
    conversationId: string,
    isResolved?: boolean,
    actor?: { id: string; role: string },
    accessibleChannelIds?: string[],
  ): Promise<{ id: string; isResolved: boolean; resolvedAt: Date | null; resolvedBy: string | null }> {
    const conversation = await this.prisma.conversation.findFirst({
      where: {
        id: conversationId,
        tenantId,
        isDeleted: false,
        ...(accessibleChannelIds ? { channelId: { in: accessibleChannelIds } } : {}),
      },
    });

    if (!conversation) {
      throw new NotFoundException('Không tìm thấy cuộc hội thoại hoặc bạn không có quyền truy cập');
    }

    const nextState = isResolved !== undefined ? isResolved : !conversation.isResolved;
    const now = new Date();

    const updated = await this.prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        isResolved: nextState,
        resolvedAt: nextState ? now : null,
        resolvedBy: nextState ? (actor?.id || null) : null,
      },
      select: {
        id: true,
        isResolved: true,
        resolvedAt: true,
        resolvedBy: true,
      },
    });

    this.logger.log(
      `Cuộc hội thoại [${conversationId}] đã được chuyển trạng thái: ${nextState ? 'ĐÃ HOÀN TẤT HỖ TRỢ' : 'MỞ LẠI'} bởi [${actor?.id || 'SYSTEM'}]`,
    );

    this.inboxGateway.emitConversationUpdated(tenantId, {
      id: updated.id,
      isResolved: updated.isResolved,
      resolvedAt: updated.resolvedAt,
      resolvedBy: updated.resolvedBy,
    });

    return updated;
  }

  // ── Auto-detect ngôn ngữ khách hàng từ tin nhắn inbound ────────────────────

  /**
   * Tự động nhận diện ngôn ngữ khách hàng từ nội dung tin nhắn inbound.
   * Gọi DeepL translate → VI (không truyền sourceLang) để lấy detectedSourceLanguage.
   * Fire-and-forget — không block flow nhận tin chính.
   *
   * Chỉ chạy khi:
   * - Customer chưa bị lock MANUAL và chưa được promote AUTO
   * - Tin nhắn đủ dài (>= 8 ký tự) và có ngữ nghĩa thực
   */
  private async autoDetectCustomerLanguage(
    tenantId: string,
    customerId: string,
    messageText: string,
  ): Promise<void> {
    const cleanText = messageText.trim();
    // Bỏ qua tin quá ngắn hoặc không có ngữ nghĩa để detect chính xác.
    // CJK (Trung/Nhật/Hàn): 1 ký tự = 1 từ có nghĩa → ngưỡng thấp hơn (>= 2 ký tự).
    // Latin/Cyrillic: cần >= 8 ký tự để detect đáng tin cậy.
    const hasCJK = /[\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/.test(cleanText);
    const minLength = hasCJK ? 2 : 8;
    if (cleanText.length < minLength) return;
    if (/^(ok|yes|no|hi|hello|alo|bye|thanks|cảm ơn|dạ|vâng)$/i.test(cleanText)) return;
    if (/^(http|https|www|\d+)/i.test(cleanText)) return;

    // Chỉ detect khi customer chưa có ngôn ngữ xác nhận (UNKNOWN hoặc AUTO_DETECTING)
    // MANUAL = nhân viên đã chốt, AUTO = đã promote đủ evidence → không ghi đè
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      select: { languageSource: true },
    });
    if (!customer) return;
    if (customer.languageSource === 'MANUAL' || customer.languageSource === 'AUTO') return;

    try {
      // Gọi DeepL translate text → VI để nhận detectedSourceLanguage (không tốn thêm)
      const result = await this.deeplProvider.translate([cleanText], 'VI');
      const detected = result.translations[0]?.detectedSourceLanguage?.toUpperCase();
      if (!detected) return;

      // Delegate cho TranslationService để tích lũy evidence + promote khi đủ 2+ tin nhất quán
      await this.translationService.updateCustomerLanguageEvidence(customerId, detected, cleanText);

      // Đọc lại customer sau update để lấy trạng thái mới nhất
      const updatedCustomer = await this.prisma.customer.findUnique({
        where: { id: customerId },
        select: {
          preferredLanguage: true,
          autoDetectedLanguage: true,
          languageSource: true,
          languageConfidence: true,
        },
      });

      if (updatedCustomer) {
        // Emit WebSocket event để frontend cập nhật nhãn ngôn ngữ realtime
        this.inboxGateway.emitCustomerLanguageUpdated(tenantId, {
          customerId,
          autoDetectedLanguage: updatedCustomer.autoDetectedLanguage || detected,
          preferredLanguage: updatedCustomer.preferredLanguage || null,
          languageSource: updatedCustomer.languageSource,
          languageConfidence: updatedCustomer.languageConfidence || null,
        });
      }

      this.logger.log(`Auto-detected language for customer ${customerId}: ${detected} (source=${updatedCustomer?.languageSource})`);
    } catch (err: any) {
      this.logger.warn(`DeepL language detection failed for customer ${customerId}: ${err.message}`);
    }
  }
}
