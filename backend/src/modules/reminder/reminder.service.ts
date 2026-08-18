import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infra/prisma.service';
import { ActorScope } from '../staff/staff-scope';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

/**
 * P2 (Task CRM độc lập — "Nhắc việc") — khác Conversation.assignedUserId (phân
 * công hội thoại): đây là việc cần làm độc lập, không nhất thiết gắn với 1
 * hội thoại (vd "gọi lại khách sau 3 ngày"). Ai cũng tạo được cho chính mình;
 * chỉ Manager/OrgAdmin giao được cho người khác.
 */
@Injectable()
export class ReminderService {
  private readonly logger = new Logger(ReminderService.name);

  constructor(private readonly prisma: PrismaService) {}

  private canManage(actor: ActorScope, task: { assignedUserId: string; createdBy: string }): boolean {
    if (actor.role === 'orgadmin' || actor.role === 'manager') return true;
    return actor.id === task.assignedUserId || actor.id === task.createdBy;
  }

  async create(tenantId: string, actor: ActorScope, dto: CreateTaskDto) {
    const assignedUserId = dto.assignedUserId || actor.id;

    if (assignedUserId !== actor.id && actor.role === 'staff') {
      throw new ForbiddenException('Nhân viên chỉ tạo được việc cho chính mình');
    }

    if (assignedUserId !== actor.id) {
      const assignee = await this.prisma.user.findFirst({
        where: { id: assignedUserId, tenantId, isActive: true },
        select: { id: true },
      });
      if (!assignee) {
        throw new NotFoundException('Người được giao việc không tồn tại hoặc đã bị vô hiệu');
      }
    }

    if (dto.relatedCustomerId) {
      const customer = await this.prisma.customer.findFirst({
        where: { id: dto.relatedCustomerId, tenantId, isDeleted: false },
        select: { id: true },
      });
      if (!customer) {
        throw new NotFoundException('Không tìm thấy khách hàng liên quan');
      }
    }

    const task = await this.prisma.task.create({
      data: {
        tenantId,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        dueAt: dto.dueAt ? new Date(dto.dueAt) : null,
        priority: dto.priority || 'normal',
        assignedUserId,
        relatedCustomerId: dto.relatedCustomerId || null,
        createdBy: actor.id,
      },
    });

    this.logger.log(`Task ${task.id} created by ${actor.id} → assigned to ${assignedUserId}`);
    return task;
  }

  /**
   * Giao 1 việc cho TOÀN BỘ nhân viên (role staff) đang active trong tenant —
   * mỗi người có 1 bản Task RIÊNG, tự đánh dấu xong độc lập, không ảnh hưởng
   * người khác. Chỉ Manager/OrgAdmin dùng được.
   */
  async createForAll(
    tenantId: string,
    actor: ActorScope,
    dto: Omit<CreateTaskDto, 'assignedUserId'>,
  ): Promise<{ count: number }> {
    if (actor.role !== 'orgadmin' && actor.role !== 'manager') {
      throw new ForbiddenException('Chỉ Quản lý/Chủ doanh nghiệp mới giao việc cho toàn bộ nhân viên');
    }

    const staffUsers = await this.prisma.user.findMany({
      where: { tenantId, isActive: true, role: { name: 'staff' } },
      select: { id: true },
    });
    if (staffUsers.length === 0) {
      throw new NotFoundException('Chưa có nhân viên nào đang hoạt động để giao việc');
    }

    if (dto.relatedCustomerId) {
      const customer = await this.prisma.customer.findFirst({
        where: { id: dto.relatedCustomerId, tenantId, isDeleted: false },
        select: { id: true },
      });
      if (!customer) {
        throw new NotFoundException('Không tìm thấy khách hàng liên quan');
      }
    }

    const result = await this.prisma.task.createMany({
      data: staffUsers.map((u) => ({
        tenantId,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        dueAt: dto.dueAt ? new Date(dto.dueAt) : null,
        priority: dto.priority || 'normal',
        assignedUserId: u.id,
        relatedCustomerId: dto.relatedCustomerId || null,
        createdBy: actor.id,
      })),
    });

    this.logger.log(`Task broadcast created by ${actor.id} → ${result.count} nhân viên`);
    return { count: result.count };
  }

  async list(
    tenantId: string,
    actor: ActorScope,
    query: { status?: string; scope?: 'mine' | 'all'; assignedUserId?: string },
  ) {
    const where: any = { tenantId };

    // Staff luôn chỉ thấy việc của chính mình, bất kể query — đây là nhắc việc
    // cá nhân, không phải công cụ giám sát cho staff xem việc của đồng nghiệp.
    if (actor.role === 'staff') {
      where.assignedUserId = actor.id;
    } else if (query.assignedUserId) {
      where.assignedUserId = query.assignedUserId;
    } else if (query.scope !== 'all') {
      where.assignedUserId = actor.id;
    }

    if (query.status) {
      where.status = query.status;
    }

    return this.prisma.task.findMany({
      where,
      orderBy: [{ status: 'asc' }, { dueAt: 'asc' }, { createdAt: 'desc' }],
      include: {
        assignedUser: { select: { id: true, displayName: true, username: true, avatarUrl: true } },
        relatedCustomer: { select: { id: true, name: true } },
      },
    });
  }

  async update(tenantId: string, actor: ActorScope, taskId: string, dto: UpdateTaskDto) {
    const existing = await this.prisma.task.findFirst({ where: { id: taskId, tenantId } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy việc cần làm');
    }
    if (!this.canManage(actor, existing)) {
      throw new ForbiddenException('Bạn không có quyền sửa việc này');
    }
    if (
      dto.assignedUserId &&
      dto.assignedUserId !== existing.assignedUserId &&
      actor.role === 'staff'
    ) {
      throw new ForbiddenException('Nhân viên không được chuyển việc cho người khác');
    }
    if (dto.assignedUserId && dto.assignedUserId !== existing.assignedUserId) {
      const assignee = await this.prisma.user.findFirst({
        where: { id: dto.assignedUserId, tenantId, isActive: true },
        select: { id: true },
      });
      if (!assignee) {
        throw new NotFoundException('Người được giao việc không tồn tại hoặc đã bị vô hiệu');
      }
    }

    const movingToDone = dto.status === 'done' && existing.status !== 'done';
    const movingAwayFromDone = dto.status && dto.status !== 'done' && existing.status === 'done';

    return this.prisma.task.update({
      where: { id: taskId },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
        ...(dto.dueAt !== undefined ? { dueAt: dto.dueAt ? new Date(dto.dueAt) : null } : {}),
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.assignedUserId !== undefined ? { assignedUserId: dto.assignedUserId } : {}),
        ...(dto.relatedCustomerId !== undefined ? { relatedCustomerId: dto.relatedCustomerId || null } : {}),
        ...(movingToDone ? { completedAt: new Date() } : {}),
        ...(movingAwayFromDone ? { completedAt: null } : {}),
      },
    });
  }

  async complete(tenantId: string, actor: ActorScope, taskId: string) {
    return this.update(tenantId, actor, taskId, { status: 'done' });
  }

  async remove(tenantId: string, actor: ActorScope, taskId: string): Promise<void> {
    const existing = await this.prisma.task.findFirst({ where: { id: taskId, tenantId } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy việc cần làm');
    }
    if (!this.canManage(actor, existing)) {
      throw new ForbiddenException('Bạn không có quyền xóa việc này');
    }
    await this.prisma.task.delete({ where: { id: taskId } });
  }
}
