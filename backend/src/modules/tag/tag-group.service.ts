import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { CreateTagGroupDto } from './dto/create-tag-group.dto';
import { UpdateTagGroupDto } from './dto/update-tag-group.dto';
import { TagPolicy } from './tag.policy';

@Injectable()
export class TagGroupService {
  private readonly logger = new Logger(TagGroupService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: TagPolicy,
  ) {}

  /**
   * List groups của tenant, có sắp xếp theo position.
   */
  async findAll(
    tenantId: string,
    actor: { id: string; tenantId: string; role: string },
  ) {
    if (!this.policy.can(actor, 'view')) {
      throw new ForbiddenException('Bạn không có quyền xem nhãn');
    }

    const items = await this.prisma.tagGroup.findMany({
      where: { tenantId },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      include: {
        _count: { select: { tags: true } },
      },
    });

    return items.map((g) => ({
      id: g.id,
      tenantId: g.tenantId,
      name: g.name,
      color: g.color,
      position: g.position,
      createdAt: g.createdAt,
      updatedAt: g.updatedAt,
      tagCount: g._count.tags,
    }));
  }

  /**
   * Tạo group mới.
   */
  async create(
    tenantId: string,
    userId: string,
    dto: CreateTagGroupDto,
    actor: { id: string; tenantId: string; role: string },
  ) {
    if (!this.policy.can(actor, 'create')) {
      throw new ForbiddenException('Chỉ quản lý mới có quyền tạo nhóm nhãn');
    }

    try {
      const group = await this.prisma.tagGroup.create({
        data: {
          tenantId,
          name: dto.name.trim(),
          color: dto.color ?? '#086AD8',
          position: dto.position ?? 0,
          createdBy: userId,
        },
      });
      this.logger.log(`TagGroup created: id=${group.id} name="${group.name}" tenant=${tenantId}`);
      return this.findOne(tenantId, group.id, actor);
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException(`Nhóm nhãn "${dto.name}" đã tồn tại`);
      }
      throw e;
    }
  }

  /**
   * Lấy chi tiết 1 group + tag count.
   */
  async findOne(
    tenantId: string,
    id: number,
    actor: { id: string; tenantId: string; role: string },
  ) {
    if (!this.policy.can(actor, 'view')) {
      throw new ForbiddenException('Bạn không có quyền xem nhãn');
    }

    const group = await this.prisma.tagGroup.findFirst({
      where: { id, tenantId },
      include: {
        _count: { select: { tags: true } },
      },
    });
    if (!group) throw new NotFoundException('Nhóm nhãn không tồn tại');

    return {
      id: group.id,
      tenantId: group.tenantId,
      name: group.name,
      color: group.color,
      position: group.position,
      createdAt: group.createdAt,
      updatedAt: group.updatedAt,
      tagCount: group._count.tags,
    };
  }

  /**
   * Cập nhật group.
   */
  async update(
    tenantId: string,
    id: number,
    dto: UpdateTagGroupDto,
    actor: { id: string; tenantId: string; role: string },
  ) {
    if (!this.policy.can(actor, 'edit')) {
      throw new ForbiddenException('Chỉ quản lý mới có quyền sửa nhóm nhãn');
    }

    const existing = await this.prisma.tagGroup.findFirst({
      where: { id, tenantId },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Nhóm nhãn không tồn tại');

    const data: any = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.color !== undefined) data.color = dto.color;
    if (dto.position !== undefined) data.position = dto.position;

    if (Object.keys(data).length === 0) {
      return this.findOne(tenantId, id, actor);
    }

    try {
      await this.prisma.tagGroup.update({ where: { id }, data });
      this.logger.log(`TagGroup updated: id=${id} tenant=${tenantId}`);
      return this.findOne(tenantId, id, actor);
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException(`Tên nhóm nhãn đã tồn tại`);
      }
      throw e;
    }
  }

  /**
   * Xóa group. FK onDelete: SetNull → tags trong group sẽ được set groupId = null.
   */
  async remove(
    tenantId: string,
    id: number,
    actor: { id: string; tenantId: string; role: string },
  ) {
    if (!this.policy.can(actor, 'delete')) {
      throw new ForbiddenException('Chỉ quản lý mới có quyền xóa nhóm nhãn');
    }

    const group = await this.prisma.tagGroup.findFirst({
      where: { id, tenantId },
      include: { _count: { select: { tags: true } } },
    });
    if (!group) throw new NotFoundException('Nhóm nhãn không tồn tại');

    if (group._count.tags > 0) {
      throw new BadRequestException(
        `Không thể xóa nhóm đang chứa ${group._count.tags} nhãn. Hãy di chuyển hoặc xóa các nhãn trước.`,
      );
    }

    await this.prisma.tagGroup.delete({ where: { id } });
    this.logger.log(`TagGroup deleted: id=${id} tenant=${tenantId}`);
    return { success: true };
  }
}