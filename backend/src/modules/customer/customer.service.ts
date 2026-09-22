import { Injectable, NotFoundException, ForbiddenException, Logger, Inject, forwardRef } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { QueryCustomerDto } from './dto/query-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CreateCustomerNoteDto } from './dto/create-customer-note.dto';
import { CreateCustomerGroupDto } from './dto/create-customer-group.dto';
import { ActorScope, applyStaffCustomerScope, applyChannelScope, AccessibleChannelIds } from '../staff/staff-scope';
import { TagAssignService } from '../tag/tag-assign.service';

const pipelineStageLabels: Record<string, { label: string; color: string }> = {
  new: { label: 'Mới', color: 'bg-blue-500 text-white' },
  contacted: { label: 'Đã liên hệ', color: 'bg-violet-500 text-white' },
  interested: { label: 'Quan tâm', color: 'bg-purple-500 text-white' },
  quoted: { label: 'Đã báo giá', color: 'bg-amber-500 text-white' },
  closed: { label: 'Đã chốt', color: 'bg-emerald-500 text-white' },
  lost: { label: 'Mất', color: 'bg-red-500 text-white' },
};

/**
 * Map code cũ (pipeline stage code) → display label (backward-compat cho frontend cũ).
 */
const tagCodeToLabel: Record<string, string> = {
  new: 'Khách mới',
  contacted: 'Đã liên hệ',
  interested: 'Quan tâm',
  quoted: 'Đã báo giá',
  closed: 'Đã chốt',
  lost: 'Mất',
  vip: 'VIP',
};

/** Kết quả gộp của CustomerService.getAssignedTasksOverview() — 1 nhóm theo nhân viên. */
export interface TaskGroup {
  staffId: string;
  staffName: string;
  avatar: string;
  color: string;
  viewedCount: number;
  totalCount: number;
  tasks: Array<{
    id: string;
    customerName: string;
    accountName: string;
    assignedAt: string | null;
    status: 'viewed' | 'unviewed';
    viewedAt: string | null;
  }>;
}

@Injectable()
export class CustomerService {
  private readonly logger = new Logger(CustomerService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => TagAssignService))
    private readonly tagAssignService: TagAssignService,
  ) { }

  /**
   * Lấy danh sách khách hàng (chỉ khách hàng 1-on-1) kèm bộ lọc & thống kê
   * BR-04: Staff chỉ thấy khách được gán cho mình hoặc chưa ai nhận.
   */
  async getCustomers(
    tenantId: string,
    query: QueryCustomerDto,
    actor?: ActorScope,
    accessibleChannelIds?: AccessibleChannelIds,
  ) {
    const { search, stage, platform, channelId, groupId, tagId, page = 1, limit = 50 } = query;
    const skip = (page - 1) * limit;

    let where: any = { tenantId, isDeleted: false };
    if (actor) {
      where = applyStaffCustomerScope(where, actor);
    }
    if (accessibleChannelIds !== undefined && accessibleChannelIds !== null) {
      where = applyChannelScope(where, accessibleChannelIds);
    }

    if (stage && stage !== 'all') {
      where.pipelineStage = stage;
    }

    if (platform && platform !== 'all') {
      where.platform = platform;
    }

    if (channelId && channelId !== 'all') {
      where.channelId = channelId;
    }

    if (groupId && groupId !== 'all') {
      where.groups = {
        some: {
          groupId,
        },
      };
    }

    if (tagId && tagId !== 'all') {
      // New schema: filter trực tiếp trên Customer.tagIds[] (GIN indexed).
      // tagId có thể là:
      //   - single:   "5"
      //   - comma:    "5,7,9" (mặc định ANY — khách có ít nhất 1 trong các nhãn)
      // Backward-compat: nếu tagId là label/code cũ (vd "VIP", "Đã báo giá") → lookup sang tagId.
      const ids = tagId
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const numericIds = ids.filter((s) => /^\d+$/.test(s)).map(Number);

      let resolvedIds: number[] = numericIds;
      if (numericIds.length === 0) {
        // Backward-compat path: tagId là label/code → resolve qua Tag.name
        const labelToCodes: Record<string, string[]> = {
          'Khách mới': ['Khách mới', 'new'],
          'Đã liên hệ': ['Đã liên hệ', 'contacted'],
          'Quan tâm': ['Quan tâm', 'interested'],
          'Đã báo giá': ['Đã báo giá', 'quoted'],
          'Đã chốt': ['Đã chốt', 'closed'],
          'Mất': ['Mất', 'lost'],
          'VIP': ['VIP', 'vip'],
        };
        const possibleTagNames = ids.flatMap((id) => labelToCodes[id] || [id]);
        const matched = await this.prisma.tag.findMany({
          where: { tenantId, name: { in: possibleTagNames, mode: 'insensitive' } },
          select: { id: true },
        });
        resolvedIds = matched.map((t) => t.id);
      }

      if (resolvedIds.length > 0) {
        where.tagIds = { hasSome: resolvedIds };
      }
    }

    if (search && search.trim()) {
      const q = search.trim();
      const searchOR = [
        { name: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
      ];

      if (where.OR) {
        where.AND = [
          { OR: where.OR },
          { OR: searchOR },
        ];
        delete where.OR;
      } else {
        where.OR = searchOR;
      }
    }

    // 1. Fetch total count & customers
    const [total, rawCustomers] = await Promise.all([
      this.prisma.customer.count({ where }),
      this.prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          tags: {
            // Filter tag đã archive ngay tại DB để UI list không phải post-filter.
            where: { tag: { archivedAt: null } },
            include: { tag: true },
          },
          notes: {
            orderBy: { createdAt: 'desc' },
          },
          groups: {
            include: { group: true },
          },
        },
      }),
    ]);

    // Fetch channel names and platforms for avatar & source mapping
    const channels = await this.prisma.channel.findMany({
      where: { tenantId },
      select: { id: true, name: true, platform: true },
    });

    const channelMap = new Map(channels.map((c) => [c.id, c.name]));
    const channelPlatformMap = new Map(channels.map((c) => [c.id, c.platform]));

    // Query conversations for these customers to map conversationId & tags
    const custIds = rawCustomers.map((c) => c.id);
    const remoteIds = rawCustomers.map((c) => c.remoteId).filter((id): id is string => Boolean(id));

    const conversations = await this.prisma.conversation.findMany({
      where: {
        tenantId,
        OR: [
          { customerId: { in: custIds } },
          { remoteId: { in: remoteIds } },
        ],
      },
      select: { id: true, customerId: true, remoteId: true, platform: true, tags: true },
    });

    const convMap = new Map<string, string>();
    const convPlatformMap = new Map<string, string>();
    const convTagsMap = new Map<string, string[]>();

    conversations.forEach((conv) => {
      if (conv.customerId) {
        convMap.set(conv.customerId, conv.id);
        if (conv.platform) convPlatformMap.set(conv.customerId, conv.platform);
        if (conv.tags) convTagsMap.set(conv.customerId, (conv.tags as string[]) || []);
      }
      if (conv.remoteId) {
        convMap.set(conv.remoteId, conv.id);
        if (conv.platform) convPlatformMap.set(conv.remoteId, conv.platform);
        if (conv.tags) convTagsMap.set(conv.remoteId, (conv.tags as string[]) || []);
      }
    });

    const tagCodeToLabel: Record<string, string> = {
      new: 'Khách mới',
      contacted: 'Đã liên hệ',
      interested: 'Quan tâm',
      quoted: 'Đã báo giá',
      closed: 'Đã chốt',
      lost: 'Mất',
      vip: 'VIP',
    };

    // P2 (Gộp khách hàng đa kênh) — đếm số lần đã gộp VÀO mỗi khách (chưa tách
    // lại) để FE hiển thị badge "Đã gộp" ngay trên danh sách, không cần mở
    // chi tiết mới biết khách này là 1 định danh gộp từ nhiều kênh.
    const mergeCounts = custIds.length > 0
      ? await this.prisma.customerMergeLog.groupBy({
          by: ['primaryId'],
          where: { tenantId, primaryId: { in: custIds }, undone: false },
          _count: { _all: true },
        })
      : [];
    const mergeCountMap = new Map(mergeCounts.map((m) => [m.primaryId, m._count._all]));

    const customers = rawCustomers.map((cust) => {
      const stageConfig = pipelineStageLabels[cust.pipelineStage] || pipelineStageLabels.new;
      const accountName = cust.channelId && channelMap.has(cust.channelId)
        ? channelMap.get(cust.channelId)!
        : 'Chưa gán kênh';

      const avatarLetters = cust.name
        ? cust.name
          .trim()
          .split(' ')
          .slice(-2)
          .map((w) => w.charAt(0).toUpperCase())
          .join('')
        : 'KH';

      const conversationId = convMap.get(cust.id) || (cust.remoteId ? convMap.get(cust.remoteId) : undefined) || null;

      // Suy luận chính xác Nguồn/Platform của khách hàng
      const rawPlatform = cust.platform
        || (cust.channelId ? channelPlatformMap.get(cust.channelId) : null)
        || convPlatformMap.get(cust.id)
        || (cust.remoteId ? convPlatformMap.get(cust.remoteId) : null)
        || 'zalo';

      const normalizedPlatform = (rawPlatform === 'fb_official' ? 'facebook' : rawPlatform).toLowerCase();

      // Đồng bộ nhãn từ CustomerTag và Conversation.tags
      const dbTagNames = cust.tags.map((t) => t.tag.name);
      const convTags = convTagsMap.get(cust.id) || (cust.remoteId ? convTagsMap.get(cust.remoteId) : []) || [];
      const translatedConvTags = convTags.map((t) => tagCodeToLabel[t] || t);
      const combinedTags = Array.from(new Set([...dbTagNames, ...translatedConvTags]));

      return {
        id: cust.id,
        tenantId: cust.tenantId,
        channelId: cust.channelId,
        platform: normalizedPlatform,
        remoteId: cust.remoteId,
        conversationId,
        name: cust.name || 'Khách hàng',
        phone: cust.phone || null,
        dateOfBirth: cust.dateOfBirth ? cust.dateOfBirth.toISOString() : null,
        avatar: avatarLetters,
        avatarUrl: cust.avatarUrl || null,
        color: 'bg-primary-500',
        tagBadge: combinedTags.length > 0 ? combinedTags[0] : null,
        source: normalizedPlatform,
        pipelineStage: cust.pipelineStage,
        pipelineStageLabel: stageConfig.label,
        pipelineStageColor: stageConfig.color,
        tags: combinedTags,
        tagIds: cust.tagIds || [],
        accountName,
        assignedStaff: cust.assignedUserId || 'Quản trị viên',
        createdAt: new Date(cust.createdAt).toLocaleDateString('vi-VN'),
        notesCount: cust.notes.length,
        notes: cust.notes,
        groups: cust.groups.map((g) => ({ id: g.group.id, name: g.group.name })),
        mergedCount: mergeCountMap.get(cust.id) || 0,
      };
    });

    return {
      customers,
      total,
      page,
      limit,
    };
  }

  /**
   * Lấy chi tiết thông tin 1 khách hàng
   */
  async getCustomerDetail(tenantId: string, customerId: string, viewerUserId?: string) {
    let cust = await this.prisma.customer.findFirst({
      where: { id: customerId, tenantId },
      include: {
        tags: { include: { tag: true } },
        notes: { orderBy: { createdAt: 'desc' } },
        groups: { include: { group: true } },
      },
    });

    if (!cust) {
      throw new NotFoundException('Không tìm thấy thông tin khách hàng');
    }

    // "Giao việc": người đang được gán mở khách hàng này lần đầu sau khi được
    // giao → đánh dấu đã xem. Chỉ set 1 lần (assignmentViewedAt đang null).
    if (viewerUserId && cust.assignedUserId === viewerUserId && !cust.assignmentViewedAt) {
      cust = await this.prisma.customer.update({
        where: { id: cust.id },
        data: { assignmentViewedAt: new Date() },
        include: {
          tags: { include: { tag: true } },
          notes: { orderBy: { createdAt: 'desc' } },
          groups: { include: { group: true } },
        },
      });
    }

    // Tìm cuộc hội thoại chat liên quan
    const conversation = await this.prisma.conversation.findFirst({
      where: { tenantId, customerId: cust.id },
      select: { id: true, remoteId: true },
    });

    const stageConfig = pipelineStageLabels[cust.pipelineStage] || pipelineStageLabels.new;

    // P2 (Gộp khách hàng đa kênh) — số lần đã gộp VÀO khách này (chưa tách lại).
    const mergedCount = await this.prisma.customerMergeLog.count({
      where: { tenantId, primaryId: cust.id, undone: false },
    });

    return {
      ...cust,
      dateOfBirth: cust.dateOfBirth ? cust.dateOfBirth.toISOString() : null,
      pipelineStageLabel: stageConfig.label,
      pipelineStageColor: stageConfig.color,
      conversationId: conversation?.id || null,
      tags: cust.tags.map((t) => ({ id: t.tag.id, name: t.tag.name, color: t.tag.color })),
      groups: cust.groups.map((g) => ({ id: g.group.id, name: g.group.name })),
      mergedCount,
    };
  }

  /**
   * Cập nhật thông tin khách hàng (Tên, SĐT, Pipeline stage...)
   */
  async updateCustomer(
    tenantId: string,
    customerId: string,
    dto: UpdateCustomerDto,
    actor: ActorScope,
  ) {
    const cust = await this.prisma.customer.findFirst({
      where: { id: customerId, tenantId },
    });

    if (!cust) {
      throw new NotFoundException('Không tìm thấy thông tin khách hàng');
    }

    if (dto.tagIds !== undefined || dto.tags !== undefined) {
      let tagIds: number[] = [];

      if (dto.tagIds && Array.isArray(dto.tagIds)) {
        tagIds = dto.tagIds.map((id) => Number(id)).filter((id) => !isNaN(id));
      } else if (dto.tags && Array.isArray(dto.tags)) {
        const numericIds: number[] = [];
        const stringNames: string[] = [];

        for (const item of dto.tags) {
          if (typeof item === 'number' && !isNaN(item)) {
            numericIds.push(item);
          } else if (typeof item === 'string') {
            const num = Number(item);
            if (!isNaN(num) && /^\d+$/.test(item.trim())) {
              numericIds.push(num);
            } else {
              stringNames.push(item);
            }
          }
        }

        tagIds = [...numericIds];

        if (stringNames.length > 0) {
          const tagNames = stringNames
            .map((c) => tagCodeToLabel[c] || c)
            .filter((s) => s && s.trim().length > 0);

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
            tagIds.push(...Array.from(map.values()));
          }
        }
      }

      tagIds = Array.from(new Set(tagIds));

      // Gọi TagAssignService — sync CustomerTag + tagIds cache + cascade ConversationTag.
      // Truyền actor thật từ controller; nếu thiếu sẽ fail-fast ở runtime (TypeScript compile
      // cũng đã enforce nhờ signature `actor: ActorScope` bắt buộc).
      await this.tagAssignService.assignToCustomer(
        tenantId,
        customerId,
        { tagIds },
        actor,
      );

      // Backward-compat: vẫn update Conversation.tags (JSON) cho data cũ
      const whereConv: any = { tenantId, OR: [{ customerId }] };
      if (cust.remoteId) whereConv.OR.push({ remoteId: cust.remoteId });
      await this.prisma.conversation.updateMany({
        where: whereConv,
        data: { tags: tagIds.map(String) },
      }).catch(() => { });
    }

    const updated = await this.prisma.customer.update({
      where: { id: customerId },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.phone !== undefined && { phone: dto.phone }),
        ...(dto.pipelineStage !== undefined && { pipelineStage: dto.pipelineStage }),
        ...(dto.estimatedValue !== undefined && { estimatedValue: dto.estimatedValue }),
        ...(dto.assignedUserId !== undefined && { assignedUserId: dto.assignedUserId }),
        ...(dto.gender !== undefined && { gender: dto.gender }),
        ...(dto.dateOfBirth !== undefined && {
          dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
        }),
        ...(dto.preferredLanguage !== undefined && {
          preferredLanguage: dto.preferredLanguage,
          languageSource: dto.languageSource || 'MANUAL',
        }),
        ...(dto.languageSource !== undefined && { languageSource: dto.languageSource }),
        ...(dto.countryCode !== undefined && { countryCode: dto.countryCode }),
      },
      include: {
        tags: { include: { tag: true } },
        notes: { orderBy: { createdAt: 'desc' } },
      },
    });

    return updated;
  }

  /**
   * Thêm ghi chú mới cho khách hàng
   */
  async addNote(tenantId: string, customerId: string, userId: string, dto: CreateCustomerNoteDto) {
    const cust = await this.prisma.customer.findFirst({
      where: { id: customerId, tenantId },
    });

    if (!cust) {
      throw new NotFoundException('Không tìm thấy khách hàng để thêm ghi chú');
    }

    const note = await this.prisma.customerNote.create({
      data: {
        tenantId,
        customerId,
        content: dto.content,
        createdBy: userId || 'Quản trị viên',
      },
    });

    return note;
  }

  /**
   * Xóa ghi chú của khách hàng
   */
  async deleteNote(
    tenantId: string,
    customerId: string,
    noteId: string,
    actor: ActorScope,
  ) {
    const note = await this.prisma.customerNote.findFirst({
      where: { id: noteId, customerId, tenantId },
      select: { id: true, createdBy: true },
    });

    if (!note) {
      throw new NotFoundException('Không tìm thấy ghi chú để xóa');
    }

    // BR-04: chỉ chủ note (createdBy === actor.id) hoặc OrgAdmin/Manager mới được xóa.
    // Trước đây ai cũng xóa được note của người khác → rò rỉ nội dung nội bộ.
    const isOwner = note.createdBy === actor.id;
    const isManagerOrAbove = actor.role === 'orgadmin' || actor.role === 'manager';
    if (!isOwner && !isManagerOrAbove) {
      throw new ForbiddenException('Bạn chỉ có thể xóa ghi chú do chính mình tạo');
    }

    await this.prisma.customerNote.delete({ where: { id: noteId } });
    return { success: true, message: 'Đã xóa ghi chú thành công' };
  }

  /**
   * Lấy danh sách nhóm đối tượng khách hàng (Customer Audience Groups)
   */
  async getCustomerGroups(tenantId: string) {
    const groups = await this.prisma.customerGroup.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { members: true },
        },
      },
    });

    return groups.map((g) => ({
      id: g.id,
      name: g.name,
      description: g.description,
      color: g.color,
      filterCriteria: g.filterCriteria,
      count: g._count.members,
      createdAt: g.createdAt,
    }));
  }

  /**
   * Tạo nhóm đối tượng khách hàng mới
   */
  async createCustomerGroup(tenantId: string, dto: CreateCustomerGroupDto) {
    let targetCustomerIds: string[] = dto.customerIds || [];

    // Nếu người dùng chọn lọc theo pipelineStage mà không gửi danh sách ID cụ thể
    if (targetCustomerIds.length === 0 && dto.pipelineStage) {
      const customers = await this.prisma.customer.findMany({
        where: { tenantId, pipelineStage: dto.pipelineStage },
        select: { id: true },
      });
      targetCustomerIds = (customers || []).map((c) => c.id);
    }

    // Nếu không truyền ID và không truyền stage -> lấy tất cả KH
    if (targetCustomerIds.length === 0 && !dto.pipelineStage) {
      const customers = await this.prisma.customer.findMany({
        where: { tenantId },
        select: { id: true },
      });
      targetCustomerIds = (customers || []).map((c) => c.id);
    }

    const group = await this.prisma.customerGroup.create({
      data: {
        tenantId,
        name: dto.name,
        description: dto.description || null,
        color: dto.color || '#086AD8',
        filterCriteria: dto.pipelineStage ? { pipelineStage: dto.pipelineStage } : undefined,
        members: {
          create: targetCustomerIds.map((cid) => ({
            customerId: cid,
          })),
        },
      },
    });

    const memberCount = targetCustomerIds.length;
    this.logger.log(`Đã tạo nhóm đối tượng "${group.name}" gồm ${memberCount} khách hàng`);

    return {
      id: group.id,
      name: group.name,
      description: group.description,
      color: group.color,
      filterCriteria: group.filterCriteria,
      count: memberCount,
      createdAt: group.createdAt,
    };
  }

  /**
   * Xóa nhóm đối tượng khách hàng
   */
  async deleteCustomerGroup(tenantId: string, groupId: string) {
    const result = await this.prisma.customerGroup.deleteMany({
      where: { id: groupId, tenantId },
    });

    if (result.count === 0) {
      throw new NotFoundException('Không tìm thấy nhóm đối tượng để xóa');
    }

    return { success: true, message: 'Đã xóa nhóm đối tượng thành công' };
  }

  // ─── Assignment (BR-04) ──────────────────────────────────────

  /**
   * Gán / bỏ gán khách hàng CRM cho 1 staff.
   * Chỉ OrgAdmin / Manager được phép.
   */
  async assignCustomer(
    tenantId: string,
    customerId: string,
    actor: ActorScope,
    assigneeUserId: string | null,
    accessibleChannelIds?: AccessibleChannelIds,
  ): Promise<{ id: string; assignedUserId: string | null }> {
    if (actor.role !== 'orgadmin' && actor.role !== 'manager') {
      throw new ForbiddenException(
        'Chỉ quản lý mới có quyền gán khách hàng',
      );
    }
    if (assigneeUserId) {
      const assignee = await this.prisma.user.findFirst({
        where: { id: assigneeUserId, tenantId, isActive: true },
        select: {
          id: true,
          role: { select: { name: true } },
        },
      });
      if (!assignee) {
        throw new NotFoundException(
          'Nhân viên được gán không tồn tại hoặc đã bị vô hiệu',
        );
      }
    }

    const existing = await this.prisma.customer.findFirst({
      where: { id: customerId, tenantId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy khách hàng');
    }

    // Assignee phải có quyền truy cập channel của khách (nếu customer có channel).
    // OrgAdmin bỏ qua; Manager/Staff phải có row StaffChannelAccess.
    if (assigneeUserId && existing.channelId) {
      const assigneeAccess = await this.prisma.staffChannelAccess.findFirst({
        where: {
          userId: assigneeUserId,
          channelId: existing.channelId,
        },
        select: { id: true },
      });
      const assigneeRow = await this.prisma.user.findFirst({
        where: { id: assigneeUserId },
        select: { role: { select: { name: true } } },
      });
      if (
        assigneeRow &&
        assigneeRow.role.name !== 'orgadmin' &&
        !assigneeAccess
      ) {
        throw new ForbiddenException(
          'Nhân viên được gán không có quyền truy cập kênh của khách hàng này',
        );
      }
    }

    // Check quyền channel: Manager chỉ assign được khách thuộc kênh mình có quyền.
    if (accessibleChannelIds !== undefined && accessibleChannelIds !== null) {
      if (
        accessibleChannelIds.length === 0 ||
        !existing.channelId ||
        !accessibleChannelIds.includes(existing.channelId)
      ) {
        throw new ForbiddenException(
          'Bạn không có quyền thao tác trên khách hàng thuộc kênh này',
        );
      }
    }

    // "Giao việc": mỗi lần đổi người phụ trách (kể cả bỏ gán) coi như 1 lượt giao
    // mới — reset assignmentViewedAt về null để màn theo dõi hiện lại "Chưa xem".
    // Gán lại cho đúng người đang giữ (no-op) thì không cần reset.
    const isNewAssignment = assigneeUserId !== existing.assignedUserId;
    const updated = await this.prisma.customer.update({
      where: { id: customerId },
      data: {
        assignedUserId: assigneeUserId,
        ...(isNewAssignment
          ? {
              assignedAt: assigneeUserId ? new Date() : null,
              assignmentViewedAt: null,
            }
          : {}),
      },
      select: { id: true, assignedUserId: true },
    });

    this.logger.log(
      `Customer ${customerId} assigned → ${assigneeUserId ?? '(unassigned)'} by ${actor.id}`,
    );

    return updated;
  }

  /**
   * "Giao việc" — tổng quan khách hàng đã giao cho từng nhân viên, nhóm theo
   * người phụ trách, kèm trạng thái đã xem/chưa xem. Chỉ orgadmin/manager xem
   * được (staff không cần thấy toàn bộ phân công của người khác).
   */
  async getAssignedTasksOverview(tenantId: string, actor: ActorScope) {
    if (actor.role !== 'orgadmin' && actor.role !== 'manager') {
      throw new ForbiddenException('Chỉ quản lý mới xem được tổng quan giao việc');
    }

    const customers = await this.prisma.customer.findMany({
      where: { tenantId, isDeleted: false, assignedUserId: { not: null } },
      select: {
        id: true,
        name: true,
        channelId: true,
        assignedUserId: true,
        assignedAt: true,
        assignmentViewedAt: true,
      },
      orderBy: { assignedAt: 'desc' },
    });

    if (customers.length === 0) {
      return { totalAssigned: 0, unviewedCount: 0, activeStaffCount: 0, groups: [] };
    }

    const staffIds = Array.from(new Set(customers.map((c) => c.assignedUserId as string)));
    const channelIds = Array.from(
      new Set(customers.filter((c) => c.channelId).map((c) => c.channelId as string)),
    );

    const [staffUsers, channels] = await Promise.all([
      this.prisma.user.findMany({
        where: { id: { in: staffIds } },
        select: { id: true, displayName: true, username: true },
      }),
      channelIds.length > 0
        ? this.prisma.channel.findMany({
            where: { id: { in: channelIds } },
            select: { id: true, name: true },
          })
        : Promise.resolve([] as Array<{ id: string; name: string }>),
    ]);

    const staffMap = new Map(staffUsers.map((u) => [u.id, u.displayName || u.username]));
    const channelMap = new Map(channels.map((c) => [c.id, c.name]));
    const palette = ['bg-blue-500', 'bg-emerald-500', 'bg-violet-500', 'bg-amber-500', 'bg-rose-500', 'bg-cyan-500'];

    const groupsMap = new Map<string, TaskGroup>();
    let colorIdx = 0;
    for (const c of customers) {
      const staffId = c.assignedUserId as string;
      let group = groupsMap.get(staffId);
      if (!group) {
        const staffName = staffMap.get(staffId) || 'Nhân viên';
        group = {
          staffId,
          staffName,
          avatar: staffName.charAt(0).toUpperCase(),
          color: palette[colorIdx % palette.length],
          viewedCount: 0,
          totalCount: 0,
          tasks: [],
        };
        groupsMap.set(staffId, group);
        colorIdx += 1;
      }

      const isViewed = !!c.assignmentViewedAt;
      group.totalCount += 1;
      if (isViewed) group.viewedCount += 1;
      group.tasks.push({
        id: c.id,
        customerName: c.name || 'Khách hàng',
        accountName: c.channelId ? channelMap.get(c.channelId) || 'Không rõ' : 'Không rõ',
        assignedAt: c.assignedAt ? c.assignedAt.toISOString() : null,
        status: isViewed ? 'viewed' : 'unviewed',
        viewedAt: c.assignmentViewedAt ? c.assignmentViewedAt.toISOString() : null,
      });
    }

    // Nhóm có nhiều việc CHƯA xem nhất lên đầu — đúng trọng tâm của màn theo dõi.
    const groups = Array.from(groupsMap.values()).sort(
      (a, b) => (b.totalCount - b.viewedCount) - (a.totalCount - a.viewedCount),
    );

    return {
      totalAssigned: customers.length,
      unviewedCount: customers.filter((c) => !c.assignmentViewedAt).length,
      activeStaffCount: groups.length,
      groups,
    };
  }

  /**
   * P2 (Gộp khách hàng đa kênh) — tìm các khách hàng khác trong tenant có
   * CÙNG số điện thoại nhưng khác id (khả năng cao là cùng 1 người nhắn qua
   * nhiều kênh, vd Zalo rồi Facebook). Không tự động gộp — chỉ gợi ý, quản lý
   * xem xét rồi mới bấm gộp.
   */
  async findDuplicateCandidates(tenantId: string, customerId: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id: customerId, tenantId, isDeleted: false },
      select: { id: true, phone: true },
    });
    if (!customer) {
      throw new NotFoundException('Không tìm thấy khách hàng');
    }
    if (!customer.phone || !customer.phone.trim()) {
      return [];
    }

    return this.prisma.customer.findMany({
      where: {
        tenantId,
        isDeleted: false,
        phone: customer.phone,
        id: { not: customerId },
      },
      select: {
        id: true,
        name: true,
        phone: true,
        avatarUrl: true,
        platform: true,
        channelId: true,
        createdAt: true,
      },
    });
  }

  /**
   * P2 (Gộp khách hàng đa kênh) — gộp `secondaryId` vào `primaryId`: chuyển hết
   * hội thoại/ghi chú/nhãn/nhóm sang khách chính, xóa mềm khách phụ. Chỉ
   * orgadmin/manager gộp được — thao tác thủ công, không có gì tự động chạy
   * ngầm gộp dữ liệu khách hàng thật.
   */
  async mergeCustomers(
    tenantId: string,
    actor: ActorScope,
    primaryId: string,
    secondaryId: string,
  ): Promise<{ id: string }> {
    if (actor.role !== 'orgadmin' && actor.role !== 'manager') {
      throw new ForbiddenException('Chỉ Quản lý/Chủ doanh nghiệp mới gộp được khách hàng');
    }
    if (primaryId === secondaryId) {
      throw new ForbiddenException('Không thể gộp 1 khách hàng với chính nó');
    }

    const [primary, secondary] = await Promise.all([
      this.prisma.customer.findFirst({ where: { id: primaryId, tenantId, isDeleted: false } }),
      this.prisma.customer.findFirst({ where: { id: secondaryId, tenantId, isDeleted: false } }),
    ]);
    if (!primary || !secondary) {
      throw new NotFoundException('Không tìm thấy 1 trong 2 khách hàng cần gộp');
    }

    await this.prisma.$transaction(async (tx) => {
      // 1) Hội thoại — không có ràng buộc unique nào liên quan customerId nên
      // chuyển thẳng, an toàn.
      const movedConversations = await tx.conversation.findMany({
        where: { customerId: secondaryId },
        select: { id: true },
      });
      await tx.conversation.updateMany({
        where: { customerId: secondaryId },
        data: { customerId: primaryId },
      });

      // 2) Ghi chú — không có ràng buộc unique, chuyển thẳng.
      const movedNotes = await tx.customerNote.findMany({
        where: { customerId: secondaryId },
        select: { id: true },
      });
      await tx.customerNote.updateMany({
        where: { customerId: secondaryId },
        data: { customerId: primaryId },
      });

      // 3) Nhãn — unique(tenantId, customerId, tagId): nhãn nào primary đã có
      // thì bỏ (xóa bản của secondary), còn lại mới chuyển sang.
      const [primaryTags, secondaryTags] = await Promise.all([
        tx.customerTag.findMany({ where: { customerId: primaryId }, select: { tagId: true } }),
        tx.customerTag.findMany({ where: { customerId: secondaryId } }),
      ]);
      const primaryTagIds = new Set(primaryTags.map((t) => t.tagId));
      const tagsToMove = secondaryTags.filter((t) => !primaryTagIds.has(t.tagId));
      const tagsToDrop = secondaryTags.filter((t) => primaryTagIds.has(t.tagId));
      if (tagsToMove.length > 0) {
        await tx.customerTag.updateMany({
          where: { id: { in: tagsToMove.map((t) => t.id) } },
          data: { customerId: primaryId },
        });
      }
      if (tagsToDrop.length > 0) {
        await tx.customerTag.deleteMany({ where: { id: { in: tagsToDrop.map((t) => t.id) } } });
      }
      const mergedTagIds = Array.from(new Set([...(primary.tagIds || []), ...(secondary.tagIds || [])]));

      // 4) Nhóm khách hàng — unique(groupId, customerId): tương tự.
      const [primaryGroups, secondaryGroups] = await Promise.all([
        tx.customerGroupMember.findMany({ where: { customerId: primaryId }, select: { groupId: true } }),
        tx.customerGroupMember.findMany({ where: { customerId: secondaryId } }),
      ]);
      const primaryGroupIds = new Set(primaryGroups.map((g) => g.groupId));
      const groupsToMove = secondaryGroups.filter((g) => !primaryGroupIds.has(g.groupId));
      const groupsToDrop = secondaryGroups.filter((g) => primaryGroupIds.has(g.groupId));
      if (groupsToMove.length > 0) {
        await tx.customerGroupMember.updateMany({
          where: { id: { in: groupsToMove.map((g) => g.id) } },
          data: { customerId: primaryId },
        });
      }
      if (groupsToDrop.length > 0) {
        await tx.customerGroupMember.deleteMany({ where: { id: { in: groupsToDrop.map((g) => g.id) } } });
      }

      // 5) Cập nhật cache tagIds[] trên primary, xóa mềm secondary.
      await tx.customer.update({
        where: { id: primaryId },
        data: { tagIds: mergedTagIds },
      });
      await tx.customer.update({
        where: { id: secondaryId },
        data: { isDeleted: true, deletedAt: new Date() },
      });

      // 6) Ghi log — nguồn dữ liệu duy nhất để hiển thị "Lịch sử gộp" và cho
      // phép "Tách ra" hoàn tác đúng lần gộp này sau đó.
      await tx.customerMergeLog.create({
        data: {
          tenantId,
          primaryId,
          primaryName: primary.name,
          primaryPlatform: primary.platform,
          secondaryId,
          secondaryName: secondary.name,
          secondaryPlatform: secondary.platform,
          phone: secondary.phone || primary.phone,
          movedConversationIds: movedConversations.map((c) => c.id),
          movedNoteIds: movedNotes.map((n) => n.id),
          movedTagIds: tagsToMove.map((t) => t.id),
          droppedTagIds: tagsToDrop.map((t) => t.tagId),
          movedGroupMemberIds: groupsToMove.map((g) => g.id),
          droppedGroupIds: groupsToDrop.map((g) => g.groupId),
          mergedBy: actor.id,
        },
      });
    });

    this.logger.log(
      `Customer ${secondaryId} merged into ${primaryId} by ${actor.id} (${actor.role})`,
    );

    return { id: primaryId };
  }

  /**
   * P2 (Gộp khách hàng đa kênh) — lịch sử gộp liên quan tới 1 khách hàng, dù
   * khách đó là bên "gộp vào" (primary) hay bên "bị gộp" (secondary) trong
   * quá khứ. Dùng để hiển thị banner "Lịch sử gộp" + nút "Tách ra".
   */
  async getMergeHistory(tenantId: string, customerId: string) {
    return this.prisma.customerMergeLog.findMany({
      where: {
        tenantId,
        OR: [{ primaryId: customerId }, { secondaryId: customerId }],
      },
      orderBy: { mergedAt: 'desc' },
    });
  }

  /**
   * P2 (Gộp khách hàng đa kênh) — "Tách ra": hoàn tác đúng 1 lần gộp cụ thể,
   * trả lại hội thoại/ghi chú/nhãn/nhóm đã chuyển, khôi phục khách hàng phụ
   * (secondary) đã bị xóa mềm. Chỉ orgadmin/manager, và chỉ tách được nếu
   * chưa từng tách trước đó và dữ liệu 2 bên còn nguyên trạng kể từ lúc gộp.
   */
  async undoMerge(tenantId: string, actor: ActorScope, logId: string): Promise<{ id: string }> {
    if (actor.role !== 'orgadmin' && actor.role !== 'manager') {
      throw new ForbiddenException('Chỉ Quản lý/Chủ doanh nghiệp mới tách gộp được');
    }

    const log = await this.prisma.customerMergeLog.findFirst({ where: { id: logId, tenantId } });
    if (!log) {
      throw new NotFoundException('Không tìm thấy lịch sử gộp này');
    }
    if (log.undone) {
      throw new ForbiddenException('Lần gộp này đã được tách trước đó');
    }

    const [primary, secondary] = await Promise.all([
      this.prisma.customer.findFirst({ where: { id: log.primaryId, tenantId } }),
      this.prisma.customer.findFirst({ where: { id: log.secondaryId, tenantId } }),
    ]);
    if (!primary || primary.isDeleted) {
      throw new ForbiddenException('Khách hàng chính đã bị gộp vào khách khác sau đó, không thể tự tách');
    }
    if (!secondary || !secondary.isDeleted) {
      throw new ForbiddenException('Khách hàng phụ không còn ở trạng thái đã gộp, không thể tách');
    }

    await this.prisma.$transaction(async (tx) => {
      if (log.movedConversationIds.length > 0) {
        await tx.conversation.updateMany({
          where: { id: { in: log.movedConversationIds } },
          data: { customerId: log.secondaryId },
        });
      }
      if (log.movedNoteIds.length > 0) {
        await tx.customerNote.updateMany({
          where: { id: { in: log.movedNoteIds } },
          data: { customerId: log.secondaryId },
        });
      }
      if (log.movedTagIds.length > 0) {
        await tx.customerTag.updateMany({
          where: { id: { in: log.movedTagIds } },
          data: { customerId: log.secondaryId },
        });
      }
      for (const tagId of log.droppedTagIds) {
        await tx.customerTag.upsert({
          where: { tenantId_customerId_tagId: { tenantId, customerId: log.secondaryId, tagId } },
          update: {},
          create: { tenantId, customerId: log.secondaryId, tagId, source: 'restored', addedBy: actor.id },
        });
      }
      if (log.movedGroupMemberIds.length > 0) {
        await tx.customerGroupMember.updateMany({
          where: { id: { in: log.movedGroupMemberIds } },
          data: { customerId: log.secondaryId },
        });
      }
      for (const groupId of log.droppedGroupIds) {
        await tx.customerGroupMember.upsert({
          where: { groupId_customerId: { groupId, customerId: log.secondaryId } },
          update: {},
          create: { groupId, customerId: log.secondaryId },
        });
      }

      await tx.customer.update({
        where: { id: log.secondaryId },
        data: { isDeleted: false, deletedAt: null },
      });

      // Tính lại cache tagIds[] từ dữ liệu CustomerTag hiện tại thay vì suy
      // ngược từ snapshot cũ — tránh sai lệch nếu có nhãn khác được thêm/xóa
      // cho primary sau lúc gộp.
      const [primaryTagRows, secondaryTagRows] = await Promise.all([
        tx.customerTag.findMany({ where: { customerId: log.primaryId }, select: { tagId: true } }),
        tx.customerTag.findMany({ where: { customerId: log.secondaryId }, select: { tagId: true } }),
      ]);
      await tx.customer.update({
        where: { id: log.primaryId },
        data: { tagIds: Array.from(new Set(primaryTagRows.map((t) => t.tagId))) },
      });
      await tx.customer.update({
        where: { id: log.secondaryId },
        data: { tagIds: Array.from(new Set(secondaryTagRows.map((t) => t.tagId))) },
      });

      await tx.customerMergeLog.update({
        where: { id: log.id },
        data: { undone: true, undoneBy: actor.id, undoneAt: new Date() },
      });
    });

    this.logger.log(
      `Merge log ${log.id} undone: customer ${log.secondaryId} split back from ${log.primaryId} by ${actor.id} (${actor.role})`,
    );

    return { id: log.secondaryId };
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
}
