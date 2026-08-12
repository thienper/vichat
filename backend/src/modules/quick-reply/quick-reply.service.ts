import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { CreateQuickReplyDto } from './dto/create-quick-reply.dto';
import { UpdateQuickReplyDto } from './dto/update-quick-reply.dto';

/** 3 mẫu mặc định được seed ngay khi tenant đăng ký thành công */
const DEFAULT_QUICK_REPLIES = [
  {
    shortcut: '/chao',
    title: 'Chào khách',
    content: 'Em chào A/C {ten} ạ 😃 Em có thể hỗ trợ gì cho mình ạ?',
  },
  {
    shortcut: '/camon',
    title: 'Cảm ơn',
    content:
      'Cảm ơn A/C đã quan tâm shop ạ ❤️ Có gì cần hỗ trợ A/C cứ nhắn em nhé...',
  },
  {
    shortcut: '/diachi1',
    title: 'Xin địa chỉ',
    content:
      'A/C cho em xin Tên + SĐT + Địa chỉ nhận hàng để em lên đơn giúp mình ạ.',
  },
];

@Injectable()
export class QuickReplyService {
  private readonly logger = new Logger(QuickReplyService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Lấy tất cả quick replies của một tenant (tự động seed nếu tenant chưa có) */
  async findAll(tenantId: string, userId?: string) {
    let list = await this.prisma.quickReply.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        shortcut: true,
        title: true,
        content: true,
        scope: true,
        channelIds: true,
        isDefault: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (list.length === 0 && userId) {
      await this.seedDefaults(tenantId, userId);
      list = await this.prisma.quickReply.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          shortcut: true,
          title: true,
          content: true,
          scope: true,
          channelIds: true,
          isDefault: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    }

    return list;
  }

  /** Tạo quick reply mới */
  async create(tenantId: string, userId: string, dto: CreateQuickReplyDto) {
    const shortcut = this.normalizeShortcut(dto.shortcut);

    // Kiểm tra trùng shortcut trong cùng tenant
    const existing = await this.prisma.quickReply.findUnique({
      where: { tenantId_shortcut: { tenantId, shortcut } },
    });

    if (existing) {
      throw new ConflictException(
        `Shortcut "${shortcut}" đã tồn tại trong danh sách của bạn.`,
      );
    }

    const record = await this.prisma.quickReply.create({
      data: {
        tenantId,
        shortcut,
        title: dto.title,
        content: dto.content,
        scope: dto.scope ?? 'shop',
        channelIds: dto.channelIds ?? [],
        isDefault: false,
        createdBy: userId,
      },
    });

    this.logger.log(`QuickReply created: ${record.id} (${shortcut}) for tenant ${tenantId}`);
    return record;
  }

  /** Cập nhật quick reply (chỉ trong cùng tenant) */
  async update(tenantId: string, id: string, dto: UpdateQuickReplyDto) {
    await this.findOneOrThrow(tenantId, id);

    let normalizedShortcut: string | undefined;
    if (dto.shortcut !== undefined) {
      normalizedShortcut = this.normalizeShortcut(dto.shortcut);
      const conflict = await this.prisma.quickReply.findUnique({
        where: { tenantId_shortcut: { tenantId, shortcut: normalizedShortcut } },
      });
      if (conflict && conflict.id !== id) {
        throw new ConflictException(
          `Shortcut "${normalizedShortcut}" đã tồn tại trong danh sách của bạn.`,
        );
      }
    }

    const updated = await this.prisma.quickReply.update({
      where: { id },
      data: {
        ...(normalizedShortcut !== undefined && { shortcut: normalizedShortcut }),
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.content !== undefined && { content: dto.content }),
        ...(dto.scope !== undefined && { scope: dto.scope }),
        ...(dto.channelIds !== undefined && { channelIds: dto.channelIds }),
      },
    });

    this.logger.log(`QuickReply updated: ${id} for tenant ${tenantId}`);
    return updated;
  }

  /** Xóa quick reply (chỉ trong cùng tenant) */
  async remove(tenantId: string, id: string): Promise<void> {
    await this.findOneOrThrow(tenantId, id);
    await this.prisma.quickReply.delete({ where: { id } });
    this.logger.log(`QuickReply deleted: ${id} for tenant ${tenantId}`);
  }

  /**
   * Seed 3 mẫu mặc định khi tenant đăng ký mới.
   * Dùng createMany với skipDuplicates để an toàn nếu gọi nhiều lần.
   */
  async seedDefaults(tenantId: string, userId: string): Promise<void> {
    const data = DEFAULT_QUICK_REPLIES.map((tpl) => ({
      tenantId,
      shortcut: tpl.shortcut,
      title: tpl.title,
      content: tpl.content,
      scope: 'shop',
      channelIds: [] as string[],
      isDefault: true,
      createdBy: userId,
    }));

    await this.prisma.quickReply.createMany({ data, skipDuplicates: true });
    this.logger.log(`Seeded ${data.length} default QuickReplies for tenant ${tenantId}`);
  }

  // ── Private helpers ───────────────────────────────────────

  private async findOneOrThrow(tenantId: string, id: string) {
    const record = await this.prisma.quickReply.findFirst({
      where: { id, tenantId },
    });
    if (!record) {
      throw new NotFoundException(`Quick reply không tồn tại hoặc không thuộc tenant này.`);
    }
    return record;
  }

  private normalizeShortcut(shortcut: string): string {
    const trimmed = shortcut.trim().toLowerCase();
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  }
}
