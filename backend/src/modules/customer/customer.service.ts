import { Injectable, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { QueryCustomerDto } from './dto/query-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { CreateCustomerNoteDto } from './dto/create-customer-note.dto';
import { CreateCustomerGroupDto } from './dto/create-customer-group.dto';
import { ActorScope, applyStaffCustomerScope, applyChannelScope, AccessibleChannelIds } from '../staff/staff-scope';

const pipelineStageLabels: Record<string, { label: string; color: string }> = {
  new: { label: 'Mới', color: 'bg-blue-500 text-white' },
  contacted: { label: 'Đã liên hệ', color: 'bg-violet-500 text-white' },
  interested: { label: 'Quan tâm', color: 'bg-purple-500 text-white' },
  quoted: { label: 'Đã báo giá', color: 'bg-amber-500 text-white' },
  closed: { label: 'Đã chốt', color: 'bg-emerald-500 text-white' },
  lost: { label: 'Mất', color: 'bg-red-500 text-white' },
};

@Injectable()
export class CustomerService {
  private readonly logger = new Logger(CustomerService.name);

  constructor(private readonly prisma: PrismaService) { }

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
      const labelToCodes: Record<string, string[]> = {
        'Khách mới': ['Khách mới', 'new'],
        'Đã liên hệ': ['Đã liên hệ', 'contacted'],
        'Quan tâm': ['Quan tâm', 'interested'],
        'Đã báo giá': ['Đã báo giá', 'quoted'],
        'Đã chốt': ['Đã chốt', 'closed'],
        'Mất': ['Mất', 'lost'],
        'VIP': ['VIP', 'vip'],
      };

      const possibleTagNames = labelToCodes[tagId] || [tagId];

      // 1. Tìm các customerId từ bảng CustomerTag
      const matchedCustomerTags = await this.prisma.customerTag.findMany({
        where: {
          tag: {
            name: { in: possibleTagNames, mode: 'insensitive' },
          },
        },
        select: { customerId: true },
      });
      const tagCustIds = matchedCustomerTags.map((ct) => ct.customerId);

      // 2. Tìm các customerId & remoteId từ Conversation.tags
      const conversationsWithTags = await this.prisma.conversation.findMany({
        where: { tenantId },
        select: { customerId: true, remoteId: true, tags: true },
      });

      const convMatchedCustIds = new Set<string>();
      const convMatchedRemoteIds = new Set<string>();

      conversationsWithTags.forEach((conv) => {
        const tagsArr = Array.isArray(conv.tags) ? (conv.tags as string[]) : [];
        const hasMatch = tagsArr.some((t) =>
          possibleTagNames.some((p) => p.toLowerCase() === String(t).toLowerCase()),
        );
        if (hasMatch) {
          if (conv.customerId) convMatchedCustIds.add(conv.customerId);
          if (conv.remoteId) convMatchedRemoteIds.add(conv.remoteId);
        }
      });

      const finalCustIds = Array.from(new Set([...tagCustIds, ...Array.from(convMatchedCustIds)]));
      const finalRemoteIds = Array.from(convMatchedRemoteIds);

      where.OR = [
        { id: { in: finalCustIds } },
        { remoteId: { in: finalRemoteIds } },
      ];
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
        avatar: avatarLetters,
        avatarUrl: cust.avatarUrl || null,
        color: 'bg-primary-500',
        tagBadge: combinedTags.length > 0 ? combinedTags[0] : null,
        source: normalizedPlatform,
        pipelineStage: cust.pipelineStage,
        pipelineStageLabel: stageConfig.label,
        pipelineStageColor: stageConfig.color,
        tags: combinedTags,
        accountName,
        assignedStaff: cust.assignedUserId || 'Quản trị viên',
        createdAt: new Date(cust.createdAt).toLocaleDateString('vi-VN'),
        notesCount: cust.notes.length,
        notes: cust.notes,
        groups: cust.groups.map((g) => ({ id: g.group.id, name: g.group.name })),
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
  async getCustomerDetail(tenantId: string, customerId: string) {
    const cust = await this.prisma.customer.findFirst({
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

    // Tìm cuộc hội thoại chat liên quan
    const conversation = await this.prisma.conversation.findFirst({
      where: { tenantId, customerId: cust.id },
      select: { id: true, remoteId: true },
    });

    const stageConfig = pipelineStageLabels[cust.pipelineStage] || pipelineStageLabels.new;

    return {
      ...cust,
      pipelineStageLabel: stageConfig.label,
      pipelineStageColor: stageConfig.color,
      conversationId: conversation?.id || null,
      tags: cust.tags.map((t) => ({ id: t.tag.id, name: t.tag.name, color: t.tag.color })),
      groups: cust.groups.map((g) => ({ id: g.group.id, name: g.group.name })),
    };
  }

  /**
   * Cập nhật thông tin khách hàng (Tên, SĐT, Pipeline stage...)
   */
  async updateCustomer(tenantId: string, customerId: string, dto: UpdateCustomerDto) {
    const cust = await this.prisma.customer.findFirst({
      where: { id: customerId, tenantId },
    });

    if (!cust) {
      throw new NotFoundException('Không tìm thấy thông tin khách hàng');
    }

    if (dto.tags !== undefined) {
      await this.prisma.customerTag.deleteMany({
        where: { customerId },
      });

      for (const tagName of dto.tags) {
        if (!tagName.trim()) continue;
        const cleanName = tagName.trim();
        const tag = await this.prisma.tag.upsert({
          where: { tenantId_name: { tenantId, name: cleanName } },
          update: {},
          create: { tenantId, name: cleanName, color: '#086AD8' },
        });

        await this.prisma.customerTag.create({
          data: {
            customerId,
            tagId: tag.id,
          },
        }).catch(() => { });
      }

      // Đồng bộ tags sang Conversation của khách hàng này
      const whereConv: any = { tenantId, OR: [{ customerId }] };
      if (cust.remoteId) whereConv.OR.push({ remoteId: cust.remoteId });
      await this.prisma.conversation.updateMany({
        where: whereConv,
        data: { tags: dto.tags },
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
  async deleteNote(tenantId: string, customerId: string, noteId: string) {
    const result = await this.prisma.customerNote.deleteMany({
      where: {
        id: noteId,
        customerId,
        tenantId,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Không tìm thấy ghi chú để xóa');
    }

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

    const updated = await this.prisma.customer.update({
      where: { id: customerId },
      data: { assignedUserId: assigneeUserId },
      select: { id: true, assignedUserId: true },
    });

    this.logger.log(
      `Customer ${customerId} assigned → ${assigneeUserId ?? '(unassigned)'} by ${actor.id}`,
    );

    return updated;
  }
}
