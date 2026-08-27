import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { MailerService } from '../../../infra/mailer.service';
import {
  CreateEmailTemplateDto,
  UpdateEmailTemplateDto,
  CreateEmailCampaignDto,
  SendTestEmailDto,
} from './dto/create-campaign.dto';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';

export interface EmailLogsFilterParams {
  page?: number;
  limit?: number;
  status?: string;
  campaignId?: string;
  search?: string;
}

export interface CampaignJob {
  jobId: string;
  campaignId: string;
  campaignName: string;
  status: 'running' | 'completed' | 'stopped' | 'failed';
  total: number;
  processed: number;
  sent: number;
  failed: number;
  skipped: number;
  currentTenant?: string;
  currentEmail?: string;
  startedAt?: string;
  finishedAt?: string | null;
  stopped?: boolean;
}

@Injectable()
export class AdminEmailService {
  private readonly logger = new Logger(AdminEmailService.name);
  private isProcessingQueue = false;
  private activeJob: CampaignJob | null = null;
  private stopRequested = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailer: MailerService,
    private readonly auditLogService: AdminAuditLogService,
  ) {}

  // ── CAMPAIGN JOB TRACKING ───────────────────────────

  getActiveJob(): { success: boolean; data: CampaignJob | null } {
    return { success: true, data: this.activeJob };
  }

  stopActiveJob(campaignId?: string): { success: boolean; message: string; data: CampaignJob | null } {
    this.stopRequested = true;
    if (this.activeJob) {
      this.activeJob.status = 'stopped';
      this.activeJob.stopped = true;
      this.activeJob.finishedAt = new Date().toISOString();
    }
    return {
      success: true,
      message: 'Đã yêu cầu dừng tiến trình gửi mail',
      data: this.activeJob,
    };
  }

  dismissActiveJob(campaignId?: string): { success: boolean; message: string } {
    if (this.activeJob && this.activeJob.status !== 'running') {
      this.activeJob = null;
    }
    return { success: true, message: 'Đã đóng thông báo tiến trình' };
  }

  // ── TEMPLATES ───────────────────────────────────────

  async listTemplates(category?: string) {
    const where = category ? { category } : {};
    return this.prisma.emailTemplate.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async getTemplate(id: string) {
    const template = await this.prisma.emailTemplate.findUnique({ where: { id } });
    if (!template) {
      throw new NotFoundException(`Không tìm thấy mẫu email với ID: ${id}`);
    }
    return template;
  }

  async createTemplate(dto: CreateEmailTemplateDto, adminId: string, adminEmail?: string) {
    const template = await this.prisma.emailTemplate.create({
      data: {
        name: dto.name,
        subject: dto.subject,
        htmlContent: dto.htmlContent,
        category: dto.category,
        variables: dto.variables ? (dto.variables as object) : undefined,
        isActive: dto.isActive ?? true,
        createdBy: adminId,
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'CREATE_EMAIL_TEMPLATE',
      entityType: 'email_template',
      entityId: template.id,
      newValue: template as unknown as Record<string, unknown>,
    });

    return template;
  }

  async updateTemplate(id: string, dto: UpdateEmailTemplateDto, adminId: string, adminEmail?: string) {
    const existing = await this.prisma.emailTemplate.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy mẫu email với ID: ${id}`);
    }

    const updated = await this.prisma.emailTemplate.update({
      where: { id },
      data: {
        name: dto.name,
        subject: dto.subject,
        htmlContent: dto.htmlContent,
        category: dto.category,
        variables: dto.variables ? (dto.variables as object) : undefined,
        isActive: dto.isActive !== undefined ? dto.isActive : existing.isActive,
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'UPDATE_EMAIL_TEMPLATE',
      entityType: 'email_template',
      entityId: id,
      oldValue: existing as unknown as Record<string, unknown>,
      newValue: updated as unknown as Record<string, unknown>,
    });

    return updated;
  }

  async deleteTemplate(id: string, adminId: string, adminEmail?: string) {
    const existing = await this.prisma.emailTemplate.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy mẫu email với ID: ${id}`);
    }

    await this.prisma.emailTemplate.delete({ where: { id } });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'DELETE_EMAIL_TEMPLATE',
      entityType: 'email_template',
      entityId: id,
      oldValue: existing as unknown as Record<string, unknown>,
    });

    return { success: true, message: 'Đã xóa mẫu email thành công' };
  }

  // ── CAMPAIGNS ───────────────────────────────────────

  async listCampaigns(page = 1, limit = 50, status?: string) {
    const skip = (page - 1) * limit;
    const where = status && status !== 'all' ? { status } : {};

    const [items, total] = await Promise.all([
      this.prisma.emailCampaign.findMany({
        where,
        include: {
          template: { select: { name: true, category: true } },
          _count: { select: { recipients: true, logs: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.emailCampaign.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getCampaign(id: string) {
    const campaign = await this.prisma.emailCampaign.findUnique({
      where: { id },
      include: {
        template: true,
        recipients: { take: 50, orderBy: { createdAt: 'desc' } },
        _count: { select: { recipients: true, logs: true } },
      },
    });

    if (!campaign) {
      throw new NotFoundException(`Không tìm thấy chiến dịch email với ID: ${id}`);
    }

    return campaign;
  }

  async createCampaign(
    dto: CreateEmailCampaignDto & {
      targetAudience?: string;
      specificTenantIds?: string[];
      recurrence?: string;
      campaignType?: string;
      nextRunAt?: string;
    },
    adminId: string,
    adminEmail?: string,
  ) {
    const campaign = await this.prisma.emailCampaign.create({
      data: {
        name: dto.name,
        templateId: dto.templateId ?? null,
        subject: dto.subject,
        htmlContent: dto.htmlContent,
        type: dto.type ?? 'manual',
        audienceType: dto.audienceType ?? 'all',
        targetAudience: dto.targetAudience ?? dto.audienceType ?? 'all',
        specificTenantIds: dto.specificTenantIds ?? [],
        recurrence: dto.recurrence ?? 'none',
        campaignType: dto.campaignType ?? 'scheduled',
        nextRunAt: dto.nextRunAt ? new Date(dto.nextRunAt) : null,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
        status: 'active',
        createdBy: adminId,
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'CREATE_EMAIL_CAMPAIGN',
      entityType: 'email_campaign',
      entityId: campaign.id,
      newValue: campaign as unknown as Record<string, unknown>,
    });

    return campaign;
  }

  async updateCampaign(
    id: string,
    dto: Partial<CreateEmailCampaignDto & {
      targetAudience?: string;
      specificTenantIds?: string[];
      recurrence?: string;
      campaignType?: string;
      nextRunAt?: string;
      status?: string;
    }>,
    adminId: string,
    adminEmail?: string,
  ) {
    const existing = await this.prisma.emailCampaign.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy chiến dịch với ID: ${id}`);
    }

    const updated = await this.prisma.emailCampaign.update({
      where: { id },
      data: {
        name: dto.name !== undefined ? dto.name : existing.name,
        subject: dto.subject !== undefined ? dto.subject : existing.subject,
        htmlContent: dto.htmlContent !== undefined ? dto.htmlContent : existing.htmlContent,
        targetAudience: dto.targetAudience !== undefined ? dto.targetAudience : existing.targetAudience,
        specificTenantIds: dto.specificTenantIds !== undefined ? dto.specificTenantIds : existing.specificTenantIds,
        recurrence: dto.recurrence !== undefined ? dto.recurrence : existing.recurrence,
        campaignType: dto.campaignType !== undefined ? dto.campaignType : existing.campaignType,
        nextRunAt: dto.nextRunAt ? new Date(dto.nextRunAt) : existing.nextRunAt,
        status: dto.status !== undefined ? dto.status : existing.status,
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'UPDATE_EMAIL_CAMPAIGN',
      entityType: 'email_campaign',
      entityId: id,
      oldValue: existing as unknown as Record<string, unknown>,
      newValue: updated as unknown as Record<string, unknown>,
    });

    return updated;
  }

  async toggleCampaignStatus(id: string, adminId: string, adminEmail?: string) {
    const existing = await this.prisma.emailCampaign.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy chiến dịch với ID: ${id}`);
    }

    const nextStatus = existing.status === 'active' ? 'paused' : 'active';
    const updated = await this.prisma.emailCampaign.update({
      where: { id },
      data: { status: nextStatus },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'TOGGLE_EMAIL_CAMPAIGN_STATUS',
      entityType: 'email_campaign',
      entityId: id,
      oldValue: { status: existing.status },
      newValue: { status: nextStatus },
    });

    return updated;
  }

  async deleteCampaign(id: string, adminId: string, adminEmail?: string) {
    const existing = await this.prisma.emailCampaign.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy chiến dịch với ID: ${id}`);
    }

    await this.prisma.emailCampaign.delete({ where: { id } });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'DELETE_EMAIL_CAMPAIGN',
      entityType: 'email_campaign',
      entityId: id,
      oldValue: existing as unknown as Record<string, unknown>,
    });

    return { success: true, message: 'Đã xóa chiến dịch thành công' };
  }

  async sendTestEmail(campaignId: string, dto: SendTestEmailDto) {
    const campaign = await this.prisma.emailCampaign.findUnique({ where: { id: campaignId } });
    if (!campaign) {
      throw new NotFoundException(`Không tìm thấy chiến dịch email với ID: ${campaignId}`);
    }

    const testVars = {
      userName: 'Quản trị viên Thử nghiệm',
      tenantName: 'Công ty Test SaaS',
      packageName: 'Gói Pro',
      expiryDate: new Date(Date.now() + 30 * 86400000).toLocaleDateString('vi-VN'),
    };

    const renderedHtml = this.interpolate(campaign.htmlContent, testVars);
    const renderedSubject = this.interpolate(campaign.subject, testVars);

    const sent = await this.mailer.sendCustomEmail(
      dto.email,
      `[TEST] ${renderedSubject}`,
      renderedHtml,
      'ViChat Team',
    );

    // Record test log
    await this.prisma.emailLog.create({
      data: {
        campaignId,
        campaignName: `[TEST] ${campaign.name}`,
        recipientEmail: dto.email,
        subject: `[TEST] ${renderedSubject}`,
        content: renderedHtml,
        status: sent ? 'sent' : 'failed',
        error: sent ? null : 'SMTP Connection error during test send',
        triggerReason: 'test_send',
      },
    });

    if (!sent) {
      throw new BadRequestException('Không thể gửi email thử nghiệm. Vui lòng kiểm tra cấu hình SMTP.');
    }

    return { success: true, message: `Đã gửi email thử nghiệm thành công tới ${dto.email}` };
  }

  async startCampaign(id: string, adminId: string, adminEmail?: string) {
    const campaign = await this.prisma.emailCampaign.findUnique({ where: { id } });
    if (!campaign) {
      throw new NotFoundException(`Không tìm thấy chiến dịch email với ID: ${id}`);
    }

    const audience = campaign.targetAudience || campaign.audienceType || 'all';
    const targetUsers = await this.resolveAudience(audience, campaign.specificTenantIds);

    if (targetUsers.length === 0) {
      throw new BadRequestException('Không tìm thấy người nhận nào phù hợp với bộ lọc đối tượng.');
    }

    // Create recipient records
    await this.prisma.emailRecipient.deleteMany({ where: { campaignId: id } });
    await this.prisma.emailRecipient.createMany({
      data: targetUsers.map((u) => ({
        campaignId: id,
        email: u.email,
        tenantId: u.tenantId,
        userId: u.id,
        status: 'pending',
      })),
      skipDuplicates: true,
    });

    await this.prisma.emailCampaign.update({
      where: { id },
      data: {
        status: 'active',
        totalRecipients: targetUsers.length,
        startedAt: new Date(),
        lastRunAt: new Date(),
      },
    });

    // Init active job tracker
    this.stopRequested = false;
    this.activeJob = {
      jobId: `job_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      campaignId: id,
      campaignName: campaign.name,
      status: 'running',
      total: targetUsers.length,
      processed: 0,
      sent: 0,
      failed: 0,
      skipped: 0,
      startedAt: new Date().toISOString(),
      finishedAt: null,
      stopped: false,
    };

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'START_EMAIL_CAMPAIGN',
      entityType: 'email_campaign',
      entityId: id,
      newValue: { totalRecipients: targetUsers.length },
    });

    // Run queue in background
    this.processSendingQueue(id).catch((err) => {
      this.logger.error(`Error in campaign sending queue ${id}:`, err);
    });

    return {
      success: true,
      message: `Đã bắt đầu gửi chiến dịch "${campaign.name}" trong tiến trình nền`,
      data: this.activeJob,
    };
  }

  // ── AUDIENCE RESOLUTION ─────────────────────────────

  private async resolveAudience(audienceType: string, specificTenantIds: string[] = []) {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);
    const inSevenDays = new Date(now.getTime() + 7 * 86400000);

    const baseWhere: Record<string, unknown> = {
      isActive: true,
      email: { contains: '@' },
    };

    switch (audienceType) {
      case 'new_users':
        baseWhere.tenant = { createdAt: { gte: sevenDaysAgo } };
        break;
      case 'long_time_free':
        baseWhere.tenant = {
          createdAt: { lt: sevenDaysAgo },
          OR: [{ packageId: 1 }, { packageId: null }],
        };
        break;
      case 'pro_users':
        baseWhere.tenant = { packageId: 2 };
        break;
      case 'enterprise_users':
        baseWhere.tenant = { packageId: 3 };
        break;
      case 'just_subscribed':
        baseWhere.tenant = {
          paidUntil: { gte: now },
          updatedAt: { gte: sevenDaysAgo },
        };
        break;
      case 'near_expiration':
        baseWhere.tenant = {
          paidUntil: { gte: now, lte: inSevenDays },
        };
        break;
      case 'custom_tenants':
        if (specificTenantIds.length > 0) {
          baseWhere.tenantId = { in: specificTenantIds };
        }
        break;
      case 'all':
      default:
        break;
    }

    return this.prisma.user.findMany({
      where: baseWhere,
      select: {
        id: true,
        email: true,
        displayName: true,
        tenantId: true,
        tenant: {
          select: {
            name: true,
            paidUntil: true,
            package: { select: { name: true } },
          },
        },
      },
      take: 500,
    });
  }

  private async processSendingQueue(campaignId: string) {
    if (this.isProcessingQueue) return;
    this.isProcessingQueue = true;

    try {
      const campaign = await this.prisma.emailCampaign.findUnique({ where: { id: campaignId } });
      if (!campaign) {
        this.isProcessingQueue = false;
        return;
      }

      const pendingRecipients = await this.prisma.emailRecipient.findMany({
        where: { campaignId, status: 'pending' },
        take: 100,
      });

      if (pendingRecipients.length === 0) {
        await this.prisma.emailCampaign.update({
          where: { id: campaignId },
          data: { status: 'completed', completedAt: new Date() },
        });
        if (this.activeJob) {
          this.activeJob.status = 'completed';
          this.activeJob.finishedAt = new Date().toISOString();
        }
        this.isProcessingQueue = false;
        return;
      }

      for (const recipient of pendingRecipients) {
        if (this.stopRequested) {
          this.logger.warn(`Campaign ${campaignId} queue was stopped by superadmin`);
          if (this.activeJob) {
            this.activeJob.status = 'stopped';
            this.activeJob.stopped = true;
            this.activeJob.finishedAt = new Date().toISOString();
          }
          this.isProcessingQueue = false;
          return;
        }

        const user = await this.prisma.user.findUnique({
          where: { id: recipient.userId ?? undefined },
          include: { tenant: { include: { package: true } } },
        });

        const tenantName = user?.tenant?.name || 'Doanh nghiệp';
        if (this.activeJob) {
          this.activeJob.currentTenant = tenantName;
          this.activeJob.currentEmail = recipient.email;
        }

        const vars = {
          userName: user?.displayName || recipient.email.split('@')[0],
          tenantName,
          packageName: user?.tenant?.package?.name || 'Gói dùng thử',
          expiryDate: user?.tenant?.paidUntil
            ? new Date(user.tenant.paidUntil).toLocaleDateString('vi-VN')
            : 'Chưa kích hoạt',
        };

        const subject = this.interpolate(campaign.subject, vars);
        const html = this.interpolate(campaign.htmlContent, vars);

        const success = await this.mailer.sendCustomEmail(
          recipient.email,
          subject,
          html,
          'ViChat Platform',
        );

        // Update recipient record
        await this.prisma.emailRecipient.update({
          where: { id: recipient.id },
          data: {
            status: success ? 'sent' : 'failed',
            sentAt: success ? new Date() : undefined,
            errorMessage: success ? null : 'SMTP Delivery Failed',
          },
        });

        // Write permanent EmailLog record
        await this.prisma.emailLog.create({
          data: {
            campaignId,
            campaignName: campaign.name,
            recipientEmail: recipient.email,
            tenantId: recipient.tenantId,
            tenantName: user?.tenant?.name,
            subject,
            content: html,
            status: success ? 'sent' : 'failed',
            error: success ? null : 'SMTP Delivery Failed',
            targetAudience: campaign.targetAudience,
            triggerReason: campaign.campaignType,
          },
        });

        await this.prisma.emailCampaign.update({
          where: { id: campaignId },
          data: {
            sentCount: { increment: success ? 1 : 0 },
            failedCount: { increment: success ? 0 : 1 },
          },
        });

        if (this.activeJob) {
          this.activeJob.processed += 1;
          if (success) this.activeJob.sent += 1;
          else this.activeJob.failed += 1;
        }

        // Throttle 1.5s
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }

      const remaining = await this.prisma.emailRecipient.count({
        where: { campaignId, status: 'pending' },
      });

      if (remaining > 0 && !this.stopRequested) {
        setTimeout(() => this.processSendingQueue(campaignId), 2000);
      } else {
        await this.prisma.emailCampaign.update({
          where: { id: campaignId },
          data: { status: 'completed', completedAt: new Date() },
        });
        if (this.activeJob) {
          this.activeJob.status = 'completed';
          this.activeJob.finishedAt = new Date().toISOString();
        }
      }
    } catch (err) {
      this.logger.error(`Queue error for campaign ${campaignId}:`, err);
      if (this.activeJob) {
        this.activeJob.status = 'failed';
        this.activeJob.finishedAt = new Date().toISOString();
      }
    } finally {
      this.isProcessingQueue = false;
    }
  }

  // ── EMAIL LOGS ──────────────────────────────────────

  async getEmailLogs(params?: EmailLogsFilterParams) {
    const page = params?.page || 1;
    const limit = params?.limit || 15;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (params?.status && params.status !== 'all') {
      where.status = params.status;
    }

    if (params?.campaignId && params.campaignId !== 'all') {
      where.campaignId = params.campaignId;
    }

    if (params?.search) {
      where.OR = [
        { recipientEmail: { contains: params.search, mode: 'insensitive' } },
        { subject: { contains: params.search, mode: 'insensitive' } },
        { tenantName: { contains: params.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.emailLog.findMany({
        where,
        orderBy: { sentAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.emailLog.count({ where }),
    ]);

    return {
      data: items,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
    };
  }

  async getEmailLogStats() {
    const now = new Date();
    const last24hDate = new Date(now.getTime() - 24 * 3600000);

    const [total, sent, failed, skipped, last24h] = await Promise.all([
      this.prisma.emailLog.count(),
      this.prisma.emailLog.count({ where: { status: 'sent' } }),
      this.prisma.emailLog.count({ where: { status: 'failed' } }),
      this.prisma.emailLog.count({ where: { status: 'skipped' } }),
      this.prisma.emailLog.count({ where: { sentAt: { gte: last24hDate } } }),
    ]);

    const successRate = total > 0 ? Number(((sent / total) * 100).toFixed(1)) : 100;

    return {
      total,
      sent,
      failed,
      skipped,
      last24h,
      successRate,
    };
  }

  async getEmailLogById(id: string) {
    const log = await this.prisma.emailLog.findUnique({ where: { id } });
    if (!log) {
      throw new NotFoundException(`Không tìm thấy log email với ID: ${id}`);
    }
    return log;
  }

  async deleteEmailLog(id: string) {
    await this.prisma.emailLog.delete({ where: { id } });
    return { success: true, message: 'Đã xóa bản ghi log email thành công' };
  }

  async resendEmail(logId: string) {
    const log = await this.prisma.emailLog.findUnique({ where: { id: logId } });
    if (!log) {
      throw new NotFoundException(`Không tìm thấy log email với ID: ${logId}`);
    }

    const success = await this.mailer.sendCustomEmail(
      log.recipientEmail,
      log.subject,
      log.content || '',
      'ViChat Platform',
    );

    const updated = await this.prisma.emailLog.update({
      where: { id: logId },
      data: {
        status: success ? 'sent' : 'failed',
        error: success ? null : 'SMTP Resend Failed',
        sentAt: new Date(),
      },
    });

    return updated;
  }

  private interpolate(content: string, vars: Record<string, string>): string {
    let result = content;
    for (const [key, value] of Object.entries(vars)) {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      result = result.replace(regex, value);
    }
    return result;
  }
}
