import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import { QueryTagDto } from './dto/query-tag.dto';
import { TagPolicy } from './tag.policy';

/**
 * Bảng 24 màu production-safe (đã kiểm tra WCAG AA contrast).
 * Dùng để auto-assign khi user tạo tag mới mà không chọn color.
 */
const DEFAULT_COLOR_PALETTE = [
  '#EF4444', '#F97316', '#F59E0B', '#EAB308', '#84CC16',
  '#22C55E', '#10B981', '#14B8A6', '#06B6D4', '#0EA5E9',
  '#3B82F6', '#6366F1', '#8B5CF6', '#A855F7', '#D946EF',
  '#EC4899', '#F43F5E', '#6B7280', '#71717A', '#78716C',
  '#57534E', '#44403C', '#52525B', '#1E40AF',
];

/**
 * Seed mặc định cho tenant mới — Industry starter pack (Vietnamese SME).
 *
 * Lưu ý: cố tình KHÔNG set isSystem=true. Đây là tenant-specific templates
 * mà user được quyền xoá/archive/edit tuỳ ý — nếu user không muốn dùng
 * hết 7 tag thì chỉ giữ lại cái cần, xoá phần còn lại (giống starter
 * content trong Notion / Linear). Flag `isSystem` được reserved cho
 * platform-wide tags thực sự cần bảo vệ (hiện chưa có case nào).
 */
const DEFAULT_TAGS: Array<{ name: string; color: string }> = [
  { name: 'Khách mới', color: '#3B82F6' },
  { name: 'Đã liên hệ', color: '#06B6D4' },
  { name: 'Quan tâm', color: '#A855F7' },
  { name: 'Đã báo giá', color: '#F59E0B' },
  { name: 'Đã chốt', color: '#22C55E' },
  { name: 'Mất', color: '#EF4444' },
  { name: 'VIP', color: '#EC4899' },
];

@Injectable()
export class TagService {
  private readonly logger = new Logger(TagService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: TagPolicy,
  ) {}

  // ── Public API ──────────────────────────────────────────

  /**
   * List tất cả tag của tenant, có search + filter + pagination.
   * Mặc định KHÔNG trả về archived (UI admin có toggle riêng).
   */
  async findAll(
    tenantId: string,
    query: QueryTagDto,
    actor: { id: string; tenantId: string; role: string },
  ) {
    if (!this.policy.can(actor, 'view')) {
      throw new ForbiddenException('Bạn không có quyền xem nhãn');
    }

    const { q, groupId, archived = 'false', page = 1, limit = 100, channelId } = query;
    const skip = (page - 1) * limit;

    const where: any = { tenantId };
    if (q && q.trim()) {
      where.name = { contains: q.trim(), mode: 'insensitive' };
    }
    if (groupId) {
      where.groupId = groupId;
    }
    if (archived === 'false') {
      where.archivedAt = null;
    } else if (archived === 'only') {
      where.archivedAt = { not: null };
    }
    // archived === 'true' → trả cả 2

    // Phase 3: filter theo channel scope.
    // channelId truyền vào → chỉ trả global tags (channelIds = []) HOẶC tags có channelId trong channelIds.
    // Dùng AND (không ghi đè OR) để future-proof khi thêm search OR ở top level.
    if (channelId && channelId.trim()) {
      const trimmedChannelId = channelId.trim();
      where.AND = [
        ...(where.AND ?? []),
        {
          OR: [
            { channelIds: { equals: [] } },
            { channelIds: { has: trimmedChannelId } },
          ],
        },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.tag.count({ where }),
      this.prisma.tag.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ isSystem: 'desc' }, { createdAt: 'asc' }],
        include: {
          _count: {
            select: {
              conversationTags: true,
              customers: true,
            },
          },
          group: { select: { id: true, name: true, color: true } },
        },
      }),
    ]);

    return {
      items: items.map((t) => this.toResponseDto(t)),
      total,
      page,
      limit,
    };
  }

  /**
   * Chi tiết 1 tag + usage count.
   */
  async findOne(
    tenantId: string,
    id: number,
    actor: { id: string; tenantId: string; role: string },
  ) {
    if (!this.policy.can(actor, 'view')) {
      throw new ForbiddenException('Bạn không có quyền xem nhãn');
    }

    const tag = await this.prisma.tag.findFirst({
      where: { id, tenantId },
      include: {
        _count: { select: { conversationTags: true, customers: true } },
        group: { select: { id: true, name: true, color: true } },
      },
    });
    if (!tag) throw new NotFoundException('Nhãn không tồn tại');
    return this.toResponseDto(tag);
  }

  /**
   * Tạo tag mới.
   * Auto-seed mặc định nếu tenant chưa có tag nào (kickoff cho tenant mới).
   */
  async create(
    tenantId: string,
    userId: string,
    dto: CreateTagDto,
    actor: { id: string; tenantId: string; role: string },
  ) {
    if (!this.policy.can(actor, 'create')) {
      throw new ForbiddenException('Chỉ quản lý mới có quyền tạo nhãn');
    }

    const name = dto.name.trim();
    const slug = await this.generateUniqueSlug(tenantId, name);

    // Auto-assign color nếu không truyền
    let color = dto.color;
    if (!color) {
      const count = await this.prisma.tag.count({ where: { tenantId, archivedAt: null } });
      color = DEFAULT_COLOR_PALETTE[count % DEFAULT_COLOR_PALETTE.length];
    }

    // Validate groupId tồn tại trong cùng tenant
    if (dto.groupId) {
      const group = await this.prisma.tagGroup.findFirst({
        where: { id: dto.groupId, tenantId },
        select: { id: true },
      });
      if (!group) {
        throw new BadRequestException('Nhóm nhãn không tồn tại trong tenant');
      }
    }

    // Phase 3: validate channelIds tồn tại trong tenant
    let channelIds: string[] = [];
    if (dto.channelIds !== undefined && dto.channelIds.length > 0) {
      const normalized = Array.from(
        new Set(dto.channelIds.map((s) => String(s).trim()).filter(Boolean)),
      );
      const found = await this.prisma.channel.findMany({
        where: { id: { in: normalized }, tenantId },
        select: { id: true },
      });
      const foundIds = new Set(found.map((c) => c.id));
      const missing = normalized.filter((id) => !foundIds.has(id));
      if (missing.length > 0) {
        throw new BadRequestException(
          `Channel không tồn tại trong tenant: ${missing.join(', ')}`,
        );
      }
      channelIds = normalized;
    }

    try {
      const tag = await this.prisma.tag.create({
        data: {
          tenantId,
          name,
          slug,
          color,
          icon: dto.icon ?? null,
          description: dto.description ?? null,
          groupId: dto.groupId ?? null,
          channelIds,
          createdBy: userId,
        },
      });
      this.logger.log(`Tag created: id=${tag.id} name="${name}" tenant=${tenantId}`);
      return this.toResponseDto(tag);
    } catch (e: any) {
      if (e?.code === 'P2002') {
        // Unique constraint violation — name hoặc slug đã tồn tại
        throw new ConflictException(`Nhãn "${name}" đã tồn tại trong tenant`);
      }
      throw e;
    }
  }

  /**
   * Cập nhật tag.
   * - Tự động sinh lại slug nếu đổi name (giữ URL-friendly).
   * - Cascade đổi name → cập nhật ConversationTag.tagId mapping vẫn ổn (FK không đổi).
   */
  async update(
    tenantId: string,
    id: number,
    dto: UpdateTagDto,
    actor: { id: string; tenantId: string; role: string },
  ) {
    const existing = await this.prisma.tag.findFirst({
      where: { id, tenantId },
      select: { id: true, name: true, isSystem: true },
    });
    if (!existing) throw new NotFoundException('Nhãn không tồn tại');

    if (!this.policy.can(actor, 'edit', { isSystem: existing.isSystem })) {
      throw new ForbiddenException(
        existing.isSystem
          ? 'Không thể sửa nhãn hệ thống — chỉ SuperAdmin mới có quyền'
          : 'Chỉ quản lý mới có quyền sửa nhãn',
      );
    }

    const data: any = {};

    if (dto.name !== undefined && dto.name.trim() !== existing.name) {
      const newName = dto.name.trim();
      data.name = newName;
      data.slug = await this.generateUniqueSlug(tenantId, newName, id);
    }

    if (dto.color !== undefined) data.color = dto.color;
    if (dto.icon !== undefined) data.icon = dto.icon;
    if (dto.description !== undefined) data.description = dto.description;

    if (dto.groupId !== undefined) {
      if (dto.groupId === null) {
        data.groupId = null;
      } else {
        const group = await this.prisma.tagGroup.findFirst({
          where: { id: dto.groupId, tenantId },
          select: { id: true },
        });
        if (!group) {
          throw new BadRequestException('Nhóm nhãn không tồn tại trong tenant');
        }
        data.groupId = dto.groupId;
      }
    }

    // Phase 3: cập nhật channelIds — validate + cascade nếu scope thu hẹp
    let cascadeRemoved = 0;
    if (dto.channelIds !== undefined) {
      const normalized = Array.from(
        new Set(
          dto.channelIds
            .map((s) => String(s).trim())
            .filter(Boolean),
        ),
      );
      if (normalized.length > 0) {
        const found = await this.prisma.channel.findMany({
          where: { id: { in: normalized }, tenantId },
          select: { id: true },
        });
        const foundIds = new Set(found.map((c) => c.id));
        const missing = normalized.filter((id) => !foundIds.has(id));
        if (missing.length > 0) {
          throw new BadRequestException(
            `Channel không tồn tại trong tenant: ${missing.join(', ')}`,
          );
        }
      }
      data.channelIds = normalized;
    }

    if (Object.keys(data).length === 0) {
      // Không có gì thay đổi → trả về record hiện tại
      return this.findOne(tenantId, id, actor);
    }

    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        // Phase 3: cascade gỡ violating assignments nếu scope thu hẹp
        if (
          data.channelIds !== undefined &&
          Array.isArray(data.channelIds) &&
          data.channelIds.length > 0
        ) {
          const removed = await this.cascadeInvalidateScope(
            tx,
            tenantId,
            id,
            data.channelIds as string[],
          );
          cascadeRemoved = removed;
          if (removed > 0) {
            this.logger.warn(
              `Cascade-removed ${removed} assignments for tag=${id} after scope shrink`,
            );
          }
        }

        return tx.tag.update({
          where: { id },
          data,
          include: {
            _count: { select: { conversationTags: true, customers: true } },
            group: { select: { id: true, name: true, color: true } },
          },
        });
      });

      this.logger.log(`Tag updated: id=${id} tenant=${tenantId}`);
      return {
        ...this.toResponseDto(updated),
        cascadeRemoved,
      };
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException(`Tên nhãn đã tồn tại trong tenant`);
      }
      throw e;
    }
  }

  /**
   * Soft archive — set archivedAt. Tag vẫn còn trong DB để giữ assignment history.
   * Không cho archive tag.isSystem.
   */
  async archive(
    tenantId: string,
    id: number,
    actor: { id: string; tenantId: string; role: string },
  ) {
    if (!this.policy.can(actor, 'archive')) {
      throw new ForbiddenException('Chỉ quản lý mới có quyền archive nhãn');
    }

    const tag = await this.prisma.tag.findFirst({
      where: { id, tenantId },
      select: { id: true, isSystem: true, archivedAt: true },
    });
    if (!tag) throw new NotFoundException('Nhãn không tồn tại');
    if (tag.isSystem) {
      throw new BadRequestException('Không thể archive nhãn hệ thống');
    }
    if (tag.archivedAt) {
      return this.findOne(tenantId, id, actor); // đã archive rồi → idempotent
    }

    await this.prisma.tag.update({
      where: { id },
      data: { archivedAt: new Date() },
    });
    this.logger.log(`Tag archived: id=${id} tenant=${tenantId}`);
    return this.findOne(tenantId, id, actor);
  }

  /**
   * Khôi phục từ archive.
   */
  async restore(
    tenantId: string,
    id: number,
    actor: { id: string; tenantId: string; role: string },
  ) {
    if (!this.policy.can(actor, 'archive')) {
      throw new ForbiddenException('Chỉ quản lý mới có quyền khôi phục nhãn');
    }

    const tag = await this.prisma.tag.findFirst({
      where: { id, tenantId },
      select: { id: true, archivedAt: true },
    });
    if (!tag) throw new NotFoundException('Nhãn không tồn tại');
    if (!tag.archivedAt) {
      return this.findOne(tenantId, id, actor); // chưa archive → idempotent
    }

    await this.prisma.tag.update({
      where: { id },
      data: { archivedAt: null },
    });
    this.logger.log(`Tag restored: id=${id} tenant=${tenantId}`);
    return this.findOne(tenantId, id, actor);
  }

  /**
   * Hard delete — chỉ cho phép khi tag KHÔNG có assignment và KHÔNG phải isSystem.
   * Cascade sẽ xóa ConversationTag + CustomerTag qua FK ON DELETE CASCADE.
   */
  async remove(
    tenantId: string,
    id: number,
    actor: { id: string; tenantId: string; role: string },
  ) {
    const tag = await this.prisma.tag.findFirst({
      where: { id, tenantId },
      include: {
        _count: {
          select: { conversationTags: true, customers: true },
        },
      },
    });
    if (!tag) throw new NotFoundException('Nhãn không tồn tại');

    const totalAssignments =
      tag._count.conversationTags + tag._count.customers;
    if (!this.policy.can(actor, 'delete', { isSystem: tag.isSystem })) {
      throw new ForbiddenException(
        tag.isSystem
          ? 'Không thể xóa nhãn hệ thống'
          : 'Chỉ quản lý mới có quyền xóa nhãn',
      );
    }
    if (totalAssignments > 0) {
      throw new BadRequestException(
        `Không thể xóa nhãn đang được sử dụng (${totalAssignments} lượt gán). Hãy archive hoặc merge trước.`,
      );
    }

    await this.prisma.tag.delete({ where: { id } });
    this.logger.log(`Tag hard-deleted: id=${id} tenant=${tenantId}`);
    return { success: true };
  }

  // ── Helpers ─────────────────────────────────────────────

  /**
   * Sinh slug URL-friendly từ name, đảm bảo unique trong tenant.
   * - Lowercase, strip diacritics, replace spaces → '-', strip special chars.
   * - Nếu trùng → suffix -1, -2, ... (không skip -1).
   */
  private async generateUniqueSlug(
    tenantId: string,
    name: string,
    excludeId?: number,
  ): Promise<string> {
    let baseSlug = this.slugify(name);
    if (!baseSlug) baseSlug = 'tag';

    // Common scope để tránh duplicate logic
    const findExisting = (slug: string) =>
      this.prisma.tag.findFirst({
        where: {
          tenantId,
          slug,
          ...(excludeId ? { NOT: { id: excludeId } } : {}),
        },
        select: { id: true },
      });

    // Thử baseSlug trước
    if (!(await findExisting(baseSlug))) return baseSlug;

    // Nếu trùng → thử -1, -2, ...
    for (let suffix = 1; suffix < 100; suffix++) {
      const candidate = `${baseSlug}-${suffix}`;
      if (!(await findExisting(candidate))) return candidate;
    }
    throw new BadRequestException('Không thể sinh slug duy nhất, vui lòng đổi tên');
  }

  /**
   * Strip diacritics, lowercase, replace spaces → '-', strip non-alphanumeric/dash.
   *
   * Lưu ý quan trọng: ký tự 'Đ' (U+0110) / 'đ' (U+0111) là precomposed, không
   * nằm trong range U+0300-U+036F (combining diacritical marks). Nếu chỉ dùng
   * NFD + strip combining, hai ký tự này sẽ bị `[^a-z0-9\s-]` nuốt mất → slug sai
   * (vd: 'Đã liên hệ' → 'a-lien-he' thay vì 'da-lien-he'). Phải map thẳng trước
   * khi normalize.
   */
  private slugify(input: string): string {
    return input
      // Map các ký tự Tiếng Việt precomposed (không decompose được) → ASCII.
      // Thứ tự: thay trước rồi mới toLowerCase để giữ 'Đ' → 'd' (uppercase D).
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '') // strip combining diacritics (U+0300-U+036F)
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '') // strip non-alphanumeric
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  /**
   * Seed 7 tag mặc định cho tenant mới. Idempotent (skipDuplicates).
   * Được gọi khi tenant onboard hoặc khi tạo tag đầu tiên mà tenant rỗng.
   *
   * Slugify có fallback 'tag' — tránh trường hợp edge case (name toàn ký tự
   * đặc biệt) sinh slug rỗng, vừa vi phạm unique constraint vừa khó debug.
   *
   * Wrap trong transaction để nếu DB giữa chừng thì cả batch fail, tránh
   * partial seed state.
   *
   * KHÔNG set isSystem=true — user có quyền xoá/archive/edit các tag seed
   * nếu không muốn dùng hết 7 cái. isSystem reserved cho platform-wide tags.
   */
  async seedDefaults(tenantId: string, userId: string): Promise<number> {
    const data = DEFAULT_TAGS.map((tpl) => ({
      tenantId,
      name: tpl.name,
      slug: this.slugify(tpl.name) || 'tag',
      color: tpl.color,
      // isSystem: false explicit (mặc dù Prisma default cũng false) để intent
      // rõ ràng: 7 tag seed KHÔNG phải platform-wide protected tags. User có
      // toàn quyền quản lý (delete/archive/edit) như tag thường.
      isSystem: false,
      channelIds: [], // Phase 3: default = global, dùng mọi kênh
      createdBy: userId,
    }));

    const result = await this.prisma.$transaction(async (tx) => {
      return tx.tag.createMany({
        data,
        skipDuplicates: true,
      });
    });
    if (result.count > 0) {
      this.logger.log(`Seeded ${result.count} default tags for tenant=${tenantId}`);
    }
    return result.count;
  }

  /**
   * Phase 3: Cascade gỡ assignment khi admin thu hẹp scope của tag.
   *
   * Khi tag chuyển từ global / broader scope → narrower set channels, các
   * ConversationTag + CustomerTag của những channel NGOÀI scope mới sẽ bị xóa.
   *
   * Customer có channelId=null (cross-channel customer) chỉ giữ assignment
   * nếu tag global — vì khi scope != global thì customer đó không còn hợp lệ.
   *
   * Sau khi xóa join rows, đồng bộ lại denormalized cache arrays
   * (Conversation.tagIds, Customer.tagIds).
   *
   * @returns Tổng số assignment đã gỡ (ConversationTag + CustomerTag).
   */
  private async cascadeInvalidateScope(
    tx: any,
    tenantId: string,
    tagId: number,
    newChannelIds: string[],
  ): Promise<number> {
    let removed = 0;

    // ── Conversation: tìm convs có tagId nhưng channelId không thuộc scope mới
    const violatingConvs = await tx.conversation.findMany({
      where: {
        tenantId,
        channelId: { notIn: newChannelIds },
        conversationTags: { some: { tagId } },
      },
      select: { id: true },
    });

    if (violatingConvs.length > 0) {
      const convIds = violatingConvs.map((c) => c.id);
      const del = await tx.conversationTag.deleteMany({
        where: { tagId, conversationId: { in: convIds } },
      });
      removed += del.count;

      // Đồng bộ lại Conversation.tagIds (remove tagId khỏi cache array).
      // Dùng template literal với Prisma tagged template — vẫn parameterized,
      // type-safe hơn $executeRawUnsafe. tagId ép ::int, convIds ép ::text[].
      await tx.$executeRaw`
        UPDATE "Conversation"
           SET "tagIds" = array_remove("tagIds", ${tagId}::int)
         WHERE "id" = ANY(${convIds}::text[])
           AND "tenantId" = ${tenantId}
      `;
    }

    // ── Customer: tương tự, NHƯNG channelId=null chỉ giữ khi tag global
    // Khi tag không còn global, customer có channelId=null cũng bị gỡ
    // (assertChannelScopeFromTags ở assign path cũng enforce rule tương tự).
    const violatingCusts = await tx.customer.findMany({
      where: {
        tenantId,
        // channelId không thuộc scope mới HOẶC channelId=null (cross-channel) với tag không global
        OR: [
          { channelId: { notIn: newChannelIds } },
          { channelId: null },
        ],
        tags: { some: { tagId } },
      },
      select: { id: true },
    });

    if (violatingCusts.length > 0) {
      const custIds = violatingCusts.map((c) => c.id);
      const del = await tx.customerTag.deleteMany({
        where: { tagId, customerId: { in: custIds } },
      });
      removed += del.count;

      await tx.$executeRaw`
        UPDATE "Customer"
           SET "tagIds" = array_remove("tagIds", ${tagId}::int)
         WHERE "id" = ANY(${custIds}::text[])
           AND "tenantId" = ${tenantId}
      `;
    }

    return removed;
  }

  /**
   * Map Prisma record → response DTO.
   */
  private toResponseDto(tag: any) {
    return {
      id: tag.id,
      tenantId: tag.tenantId,
      groupId: tag.groupId ?? null,
      group: tag.group ?? null,
      name: tag.name,
      slug: tag.slug,
      color: tag.color,
      icon: tag.icon ?? null,
      description: tag.description ?? null,
      isSystem: tag.isSystem,
      archivedAt: tag.archivedAt,
      // Phase 3: emit channel scope cho FE hiển thị badge + filter
      channelIds: tag.channelIds ?? [],
      createdBy: tag.createdBy,
      createdAt: tag.createdAt,
      updatedAt: tag.updatedAt,
      usageCount: (tag._count?.conversationTags ?? 0) + (tag._count?.customers ?? 0),
      conversationCount: tag._count?.conversationTags ?? 0,
      customerCount: tag._count?.customers ?? 0,
    };
  }
}