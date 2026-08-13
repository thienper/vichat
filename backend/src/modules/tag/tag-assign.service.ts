import { Injectable, Logger, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { AssignTagDto } from './dto/assign-tag.dto';
import { TagPolicy } from './tag.policy';

/**
 * Service dùng chung để gán/hủy gán tag cho Conversation và Customer.
 *
 * Design:
 *   - Idempotent: set trực tiếp (tagIds) hoặc dùng add/remove đều OK.
 *   - Denormalize cache: Conversation.tagIds[] + Customer.tagIds[] được sync ngay trong transaction.
 *   - CustomerTag cascade: khi apply tag vào conversation, tự sync CustomerTag của customer trong conversation
 *     nếu chưa có → giúp segment khách hàng từ conversation.
 *   - Tất cả query đều scope theo tenantId.
 *   - Permission 'apply' được check qua TagPolicy.
 */
@Injectable()
export class TagAssignService {
  private readonly logger = new Logger(TagAssignService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: TagPolicy,
  ) {}

  /**
   * Gán/hủy gán tag cho Conversation.
   * Trả về danh sách tagId cuối cùng + thông tin tags.
   */
  async assignToConversation(
    tenantId: string,
    conversationId: string,
    dto: AssignTagDto,
    actor: { id: string; tenantId: string; role: string },
  ) {
    if (!this.policy.can(actor, 'apply')) {
      throw new ForbiddenException('Bạn không có quyền gán nhãn');
    }

    const conv = await this.prisma.conversation.findFirst({
      where: { id: conversationId, tenantId },
      // Phase 3: cần channelId để validate tag scope
      select: { id: true, tagIds: true, customerId: true, channelId: true },
    });
    if (!conv) throw new NotFoundException('Cuộc hội thoại không tồn tại');

    // Resolve final target set
    const finalTagIds = await this.resolveTargetSet(
      tenantId,
      conv.tagIds ?? [],
      dto,
    );

    // Validate tất cả tagIds đều thuộc tenant + không archived
    if (finalTagIds.length > 0) {
      const valid = await this.prisma.tag.findMany({
        where: {
          id: { in: finalTagIds },
          tenantId,
          archivedAt: null,
        },
        select: { id: true, channelIds: true },
      });
      if (valid.length !== finalTagIds.length) {
        throw new BadRequestException(
          'Một hoặc nhiều nhãn không tồn tại hoặc đã bị archive',
        );
      }
      // Phase 3: kiểm tra channel scope match conversation.channelId
      this.assertChannelScopeFromTags(valid, conv.channelId);
    }

    // Diff để biết add/remove
    const currentSet = new Set(conv.tagIds ?? []);
    const finalSet = new Set(finalTagIds);
    const toAdd = [...finalSet].filter((x) => !currentSet.has(x));
    const toRemove = [...currentSet].filter((x) => !finalSet.has(x));

    // Apply trong transaction
    await this.prisma.$transaction(async (tx) => {
      // Upsert ConversationTag rows
      if (toAdd.length > 0) {
        await tx.conversationTag.createMany({
          data: toAdd.map((tagId) => ({
            tenantId,
            conversationId,
            tagId,
            assignedBy: actor.id,
            source: 'manual',
          })),
          skipDuplicates: true,
        });
      }
      if (toRemove.length > 0) {
        await tx.conversationTag.deleteMany({
          where: {
            conversationId,
            tagId: { in: toRemove },
          },
        });
      }

      // Update denormalized cache
      await tx.conversation.update({
        where: { id: conversationId },
        data: { tagIds: finalTagIds },
      });

      // Cascade: sync CustomerTag nếu conversation có customer
      if (conv.customerId) {
        await this.syncCustomerTags(tx, tenantId, conv.customerId, finalTagIds, actor.id);
      }
    });

    this.logger.log(
      `Conversation ${conversationId} tags: +${toAdd.length}/-${toRemove.length} by user=${actor.id}`,
    );

    // Trả về trạng thái cuối cùng + tags info
    return this.getConversationTags(tenantId, conversationId);
  }

  /**
   * Gán/hủy gán tag cho Customer (manual, không qua conversation).
   */
  async assignToCustomer(
    tenantId: string,
    customerId: string,
    dto: AssignTagDto,
    actor: { id: string; tenantId: string; role: string },
  ) {
    if (!this.policy.can(actor, 'apply')) {
      throw new ForbiddenException('Bạn không có quyền gán nhãn');
    }

    const customer = await this.prisma.customer.findFirst({
      where: { id: customerId, tenantId },
      // Phase 3: cần channelId để validate tag scope (null = cross-channel customer)
      select: { id: true, tagIds: true, channelId: true },
    });
    if (!customer) throw new NotFoundException('Khách hàng không tồn tại');

    const finalTagIds = await this.resolveTargetSet(
      tenantId,
      customer.tagIds ?? [],
      dto,
    );

    if (finalTagIds.length > 0) {
      const valid = await this.prisma.tag.findMany({
        where: {
          id: { in: finalTagIds },
          tenantId,
          archivedAt: null,
        },
        select: { id: true, channelIds: true },
      });
      if (valid.length !== finalTagIds.length) {
        throw new BadRequestException(
          'Một hoặc nhiều nhãn không tồn tại hoặc đã bị archive',
        );
      }
      // Phase 3: validate scope match customer.channelId (null = chỉ nhận global tag)
      this.assertChannelScopeFromTags(valid, customer.channelId);
    }

    const currentSet = new Set(customer.tagIds ?? []);
    const finalSet = new Set(finalTagIds);
    const toAdd = [...finalSet].filter((x) => !currentSet.has(x));
    const toRemove = [...currentSet].filter((x) => !finalSet.has(x));

    await this.prisma.$transaction(async (tx) => {
      if (toAdd.length > 0) {
        await tx.customerTag.createMany({
          data: toAdd.map((tagId) => ({
            tenantId,
            customerId,
            tagId,
            addedBy: actor.id,
          })),
          skipDuplicates: true,
        });
      }
      if (toRemove.length > 0) {
        await tx.customerTag.deleteMany({
          where: {
            customerId,
            tagId: { in: toRemove },
          },
        });
      }

      await tx.customer.update({
        where: { id: customerId },
        data: { tagIds: finalTagIds },
      });
    });

    this.logger.log(
      `Customer ${customerId} tags: +${toAdd.length}/-${toRemove.length} by user=${actor.id}`,
    );

    return this.getCustomerTags(tenantId, customerId);
  }

  /**
   * Lấy danh sách tag của 1 conversation (full info).
   * Filter `archivedAt: null` để UI không hiển thị tag đã archive (giữ tagIds
   * cache để caller tự quyết định xử lý khi cần reconcile).
   */
  async getConversationTags(tenantId: string, conversationId: string) {
    const conv = await this.prisma.conversation.findFirst({
      where: { id: conversationId, tenantId },
      select: { id: true, tagIds: true },
    });
    if (!conv) throw new NotFoundException('Cuộc hội thoại không tồn tại');

    const tags = conv.tagIds && conv.tagIds.length > 0
      ? await this.prisma.tag.findMany({
          where: {
            id: { in: conv.tagIds },
            tenantId,
            archivedAt: null,
          },
          select: {
            id: true,
            name: true,
            color: true,
            slug: true,
            group: { select: { id: true, name: true, color: true } },
          },
        })
      : [];

    return { conversationId, tagIds: conv.tagIds ?? [], tags };
  }

  /**
   * Lấy danh sách tag của 1 customer (full info).
   * Filter `archivedAt: null` để UI không hiển thị tag đã archive.
   */
  async getCustomerTags(tenantId: string, customerId: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id: customerId, tenantId },
      select: { id: true, tagIds: true },
    });
    if (!customer) throw new NotFoundException('Khách hàng không tồn tại');

    const tags = customer.tagIds && customer.tagIds.length > 0
      ? await this.prisma.tag.findMany({
          where: {
            id: { in: customer.tagIds },
            tenantId,
            archivedAt: null,
          },
          select: {
            id: true,
            name: true,
            color: true,
            slug: true,
            group: { select: { id: true, name: true, color: true } },
          },
        })
      : [];

    return { customerId, tagIds: customer.tagIds ?? [], tags };
  }

  // ── Private helpers ─────────────────────────────────────

  /**
   * Tính target set cuối cùng:
   *   - Nếu dto.tagIds truyền → dùng luôn (override)
   *   - Nếu không → start từ current, áp add/remove
   */
  private async resolveTargetSet(
    tenantId: string,
    currentTagIds: number[],
    dto: AssignTagDto,
  ): Promise<number[]> {
    if (dto.tagIds !== undefined) {
      // Deduplicate + cast về number
      return Array.from(new Set(dto.tagIds.map(Number)));
    }

    const current = new Set(currentTagIds);
    if (dto.add) {
      for (const id of dto.add) current.add(Number(id));
    }
    if (dto.remove) {
      for (const id of dto.remove) current.delete(Number(id));
    }
    return Array.from(current);
  }

  /**
   * Sync CustomerTag dựa trên union của tags từ tất cả conversations của customer.
   * Logic:
   *   - Lấy union tagIds từ conversations
   *   - Union với current customer.tagIds (giữ tags manual đã gán trước đó)
   *   - Diff và apply
   *
   * Lưu ý: Logic này sẽ GIỮ customer.tagIds manual — không tự xóa.
   * Nếu muốn strict sync, đổi thành "set = union(conversations)".
   */
  private async syncCustomerTags(
    tx: any,
    tenantId: string,
    customerId: string,
    conversationTagIds: number[],
    userId: string,
  ): Promise<void> {
    // Lấy tất cả conversations của customer để tính union
    const convs = await tx.conversation.findMany({
      where: { customerId },
      select: { tagIds: true },
    });

    const unionFromConvs = new Set<number>();
    for (const c of convs) {
      const ids = (c.tagIds ?? []) as number[];
      for (const id of ids) unionFromConvs.add(id);
    }
    // Đảm bảo tag vừa gán vào conversation có trong customer
    for (const id of conversationTagIds) unionFromConvs.add(id);

    // Giữ tags manual cũ của customer (không bị mất khi conversation bỏ tag)
    const customer = await tx.customer.findFirst({
      where: { id: customerId, tenantId },
      select: { tagIds: true },
    });
    const currentCustomerTags = new Set<number>(
      (customer?.tagIds ?? []) as number[],
    );

    // Merge: union từ conversations + current
    const finalSet = new Set<number>([...unionFromConvs, ...currentCustomerTags]);

    const toAdd = [...finalSet].filter((x) => !currentCustomerTags.has(x));
    const toRemove = [...currentCustomerTags].filter((x) => !finalSet.has(x));

    if (toAdd.length > 0) {
      await tx.customerTag.createMany({
        data: toAdd.map((tagId) => ({
          tenantId,
          customerId,
          tagId,
          addedBy: userId,
        })),
        skipDuplicates: true,
      });
    }
    if (toRemove.length > 0) {
      await tx.customerTag.deleteMany({
        where: { customerId, tagId: { in: toRemove } },
      });
    }

    await tx.customer.update({
      where: { id: customerId },
      data: { tagIds: Array.from(finalSet) },
    });
  }

  /**
   * Phase 3: Validate mọi tag trong set phải match channel scope của target.
   *
   * Rules:
   *   - Tag global (channelIds = []) → match mọi channel + match null (cross-channel customer).
   *   - Tag scoped (channelIds != []) → match nếu channelId ∈ channelIds.
   *   - Target.channelId = null (cross-channel customer) → chỉ chấp nhận tag global.
   *
   * Throw 400 nếu có tag không match.
   *
   * @param tags Danh sách tag đã query (đã chứa channelIds).
   * @param channelId channelId của target (conversation hoặc customer). Null = cross-channel.
   */
  private assertChannelScopeFromTags(
    tags: Array<{ id: number; channelIds: string[] }>,
    channelId: string | null,
  ): void {
    const violations: number[] = [];
    for (const t of tags) {
      if (t.channelIds.length === 0) continue; // global OK
      if (channelId == null) {
        violations.push(t.id);
        continue;
      }
      if (!t.channelIds.includes(channelId)) {
        violations.push(t.id);
      }
    }
    if (violations.length > 0) {
      throw new BadRequestException(
        `Nhãn ${violations.join(', ')} không áp dụng cho ${
          channelId == null ? 'khách hàng chưa gắn kênh' : 'kênh này'
        }`,
      );
    }
  }
}