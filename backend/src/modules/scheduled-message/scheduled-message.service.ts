import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import { PrismaService } from '../../infra/prisma.service';
import { CreateScheduledMessageDto, RepeatType } from './dto/create-scheduled-message.dto';
import { UpdateScheduledMessageDto } from './dto/update-scheduled-message.dto';
import { ScheduledMessageResponseDto } from './dto/scheduled-message-response.dto';
import { InboxService } from '../inbox/inbox.service';
import { InboxGateway } from '../inbox/inbox.gateway';
import { OUTBOUND_SEND_QUEUE, OUTBOUND_JOB } from '../../infra/queue/queue.constants';

@Injectable()
export class ScheduledMessageService {
  private readonly logger = new Logger(ScheduledMessageService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => InboxService))
    private readonly inboxService: InboxService,
    @Inject(forwardRef(() => InboxGateway))
    private readonly inboxGateway: InboxGateway,
    @InjectQueue(OUTBOUND_SEND_QUEUE)
    private readonly outboundQueue: Queue,
  ) {}

  /**
   * Tạo tin nhắn hẹn giờ mới cho một cuộc hội thoại
   */
  async createScheduledMessage(
    tenantId: string,
    userId: string,
    dto: CreateScheduledMessageDto,
  ): Promise<ScheduledMessageResponseDto> {
    if (!dto.text && !dto.mediaUrl) {
      throw new BadRequestException('Vui lòng nhập nội dung tin nhắn hoặc chọn hình ảnh đính kèm');
    }

    const scheduledDate = new Date(dto.scheduledAt);
    if (isNaN(scheduledDate.getTime())) {
      throw new BadRequestException('Thời gian hẹn giờ không hợp lệ');
    }

    if (scheduledDate.getTime() <= Date.now()) {
      throw new BadRequestException('Thời gian hẹn giờ phải ở tương lai');
    }

    // Kiểm tra xem cuộc hội thoại có tồn tại thuộc tenant hay không
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: dto.conversationId, tenantId, isDeleted: false },
    });

    if (!conversation) {
      throw new NotFoundException('Không tìm thấy cuộc hội thoại');
    }

    // Kiểm tra giới hạn tối đa 3 tin nhắn hẹn giờ đang PENDING trong 1 cuộc hội thoại
    const activeCount = await this.prisma.scheduledMessage.count({
      where: {
        tenantId,
        conversationId: dto.conversationId,
        status: 'PENDING',
      },
    });

    if (activeCount >= 3) {
      throw new BadRequestException(
        'Mỗi cuộc hội thoại chỉ được tạo tối đa 3 tin nhắn hẹn giờ đang chờ gửi.',
      );
    }

    const created = await this.prisma.scheduledMessage.create({
      data: {
        tenantId,
        conversationId: dto.conversationId,
        userId,
        text: dto.text || null,
        mediaUrl: dto.mediaUrl || null,
        scheduledAt: scheduledDate,
        repeatType: dto.repeatType || RepeatType.ONCE,
        status: 'PENDING',
      },
    });

    this.logger.log(
      `Đã tạo tin nhắn hẹn giờ [ID: ${created.id}] cho conv [${created.conversationId}] gửi vào [${created.scheduledAt}]`,
    );

    return created;
  }

  /**
   * Lấy danh sách tin nhắn hẹn giờ (PENDING) của một hội thoại
   */
  async getScheduledMessagesByConversation(
    tenantId: string,
    conversationId: string,
  ): Promise<ScheduledMessageResponseDto[]> {
    return this.prisma.scheduledMessage.findMany({
      where: {
        tenantId,
        conversationId,
        status: 'PENDING',
      },
      orderBy: {
        scheduledAt: 'asc',
      },
    });
  }

  /**
   * Cập nhật tin nhắn hẹn giờ
   */
  async updateScheduledMessage(
    tenantId: string,
    id: string,
    dto: UpdateScheduledMessageDto,
  ): Promise<ScheduledMessageResponseDto> {
    const existing = await this.prisma.scheduledMessage.findFirst({
      where: { id, tenantId },
    });

    if (!existing) {
      throw new NotFoundException('Không tìm thấy tin nhắn hẹn giờ');
    }

    if (existing.status !== 'PENDING') {
      throw new BadRequestException('Chỉ có thể chỉnh sửa tin nhắn hẹn giờ đang ở trạng thái chờ gửi (PENDING)');
    }

    const nextText = dto.text !== undefined ? dto.text : existing.text;
    const nextMediaUrl = dto.mediaUrl !== undefined ? dto.mediaUrl : existing.mediaUrl;

    if (!nextText && !nextMediaUrl) {
      throw new BadRequestException('Nội dung tin nhắn hoặc ảnh đính kèm không được để trống');
    }

    let nextScheduledAt = existing.scheduledAt;
    if (dto.scheduledAt) {
      const parsed = new Date(dto.scheduledAt);
      if (isNaN(parsed.getTime())) {
        throw new BadRequestException('Thời gian hẹn giờ không hợp lệ');
      }
      if (parsed.getTime() <= Date.now()) {
        throw new BadRequestException('Thời gian hẹn giờ phải ở tương lai');
      }
      nextScheduledAt = parsed;
    }

    const updated = await this.prisma.scheduledMessage.update({
      where: { id },
      data: {
        text: nextText || null,
        mediaUrl: nextMediaUrl || null,
        scheduledAt: nextScheduledAt,
        repeatType: dto.repeatType || existing.repeatType,
      },
    });

    this.logger.log(`Đã cập nhật tin nhắn hẹn giờ [ID: ${updated.id}]`);
    return updated;
  }

  /**
   * Xóa / Hủy tin nhắn hẹn giờ
   */
  async deleteScheduledMessage(tenantId: string, id: string): Promise<{ success: boolean }> {
    const existing = await this.prisma.scheduledMessage.findFirst({
      where: { id, tenantId },
    });

    if (!existing) {
      throw new NotFoundException('Không tìm thấy tin nhắn hẹn giờ');
    }

    await this.prisma.scheduledMessage.delete({
      where: { id },
    });

    this.logger.log(`Đã xóa tin nhắn hẹn giờ [ID: ${id}]`);
    return { success: true };
  }

  /**
   * Quét và enqueue các tin nhắn hẹn giờ đến hạn (Do CronJob gọi).
   * Phase 2B outbox pattern: chỉ enqueue, KHÔNG gửi sync. Worker xử lý async.
   *
   * Idempotency: jobId = `scheduled-${msg.id}-${msg.scheduledAt.getTime()}` ổn định
   * per run. Nếu cron tick lặp lại trước khi worker xử lý xong (vd worker chậm,
   * Redis reconnect), cùng msg với cùng scheduledAt → cùng jobId → BullMQ bỏ qua
   * (JobExistsError silent). Sau khi worker xử lý → DB update scheduledAt (next run
   * cho REPEAT). Nếu crash giữa enqueue và DB update: cron tick sau thấy cùng
   * scheduledAt — re-enqueue — JobExistsError skip (worker vẫn xử lý job cũ).
   *
   * Quan trọng KHÔNG gọi inboxService.sendMessage ở đây nữa (OutboundProcessor
   * cũng không gọi lại inboxService cho SEND_MESSAGE — handler trực tiếp dùng
   * BridgeRegistry để tránh double-enqueue). Tương tự broadcast, scheduled sẽ
   * sử dụng lại bridge.sendMessage trong worker (Phase 2B+ - reuse handleSendBroadcast).
   */
  async processDueMessages(): Promise<number> {
    const now = new Date();
    const dueMessages = await this.prisma.scheduledMessage.findMany({
      where: {
        status: 'PENDING',
        scheduledAt: {
          lte: now,
        },
      },
      take: 50,
    });

    if (dueMessages.length === 0) {
      return 0;
    }

    this.logger.log(`Tìm thấy ${dueMessages.length} tin nhắn hẹn giờ đến hạn, đang enqueue...`);

    // Chuẩn bị jobs: 1 job per scheduled message với stable jobId.
    const jobs: { name: string; data: any; opts: any }[] = dueMessages.map((msg) => ({
      name: OUTBOUND_JOB.SEND_SCHEDULED,
      data: {
        // Phân biệt scheduled qua `scheduledMessageId` + `scheduledAtEpochMs` để
        // worker tính next run cho REPEAT chính xác.
        scheduledMessageId: msg.id,
        tenantId: msg.tenantId,
        conversationId: msg.conversationId,
        scheduledAtEpochMs: msg.scheduledAt.getTime(),
      },
      opts: {
        // Stable jobId per run: scheduled-{msgId}-{scheduledAtEpochMs}.
        // Repeat: mỗi scheduledAt value (next run) tạo jobId riêng → BullMQ idempotent.
        jobId: `scheduled-${msg.id}-${msg.scheduledAt.getTime()}`,
        attempts: 5,
        backoff: { type: 'exponential' as const, delay: 2000 },
      },
    }));

    try {
      // addBulk xử lý JobExistsError internally — skip duplicate jobId silent.
      const enqueued = await this.outboundQueue.addBulk(jobs);
      this.logger.log(
        `Đã enqueue ${enqueued.length}/${jobs.length} tin hẹn giờ (một số jobId đã tồn tại - skip).`,
      );

      // Emit WS cho FE biết scheduled đã được trigger (visual update ở FE inbox).
      // Worker sau khi sendMessage OK sẽ gọi emitScheduledMessageSent - nhưng
      // ở đây vẫn emit sớm để FE refresh trạng thái.
      for (const msg of dueMessages) {
        this.inboxGateway.emitScheduledMessageSent(msg.tenantId, {
          conversationId: msg.conversationId,
          scheduledMessageId: msg.id,
        });
      }

      return enqueued.length;
    } catch (err: any) {
      this.logger.error(`Lỗi enqueue scheduled messages: ${err?.message}`);
      throw err;
    }
  }

  /**
   * Tính thời gian gửi tiếp theo cho tin nhắn lặp lại
   */
  private calculateNextRunTime(currentScheduledAt: Date, repeatType: string): Date | null {
    const next = new Date(currentScheduledAt);
    if (repeatType === RepeatType.DAILY) {
      next.setDate(next.getDate() + 1);
      return next;
    }
    if (repeatType === RepeatType.WEEKLY) {
      next.setDate(next.getDate() + 7);
      return next;
    }
    if (repeatType === RepeatType.MONTHLY) {
      next.setMonth(next.getMonth() + 1);
      return next;
    }
    return null;
  }
}
