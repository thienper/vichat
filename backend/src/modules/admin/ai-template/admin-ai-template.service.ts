import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';
import { MAX_PAGE_SIZE, DEFAULT_PAGE_SIZE, paginated } from '../../../shared/utils/pagination.util';
import {
  CreateAiCategoryDto,
  UpdateAiCategoryDto,
  CreateAiIndustryTemplateDto,
  UpdateAiIndustryTemplateDto,
} from './dto/create-ai-template.dto';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';

@Injectable()
export class AdminAiTemplateService {
  private readonly logger = new Logger(AdminAiTemplateService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: AdminAuditLogService,
  ) {}

  // ── CATEGORIES ──────────────────────────────────────────────

  async listCategories(includeInactive = true) {
    const where = includeInactive ? {} : { isActive: true };
    return this.prisma.aiIndustryCategory.findMany({
      where,
      include: {
        _count: { select: { templates: true } },
      },
      orderBy: { sortOrder: 'asc' },
      // Danh mục ngành là dữ liệu tham chiếu, dùng làm filter chip/dropdown nên
      // không phân trang. Vẫn chặn trần để tránh query không giới hạn.
      take: MAX_PAGE_SIZE,
    });
  }

  async createCategory(dto: CreateAiCategoryDto, adminId: string, adminEmail?: string) {
    const category = await this.prisma.aiIndustryCategory.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        icon: dto.icon ?? 'Sparkles',
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'CREATE_AI_CATEGORY',
      entityType: 'ai_category',
      entityId: category.id,
      newValue: category as unknown as Record<string, unknown>,
    });

    return category;
  }

  async updateCategory(id: string, dto: UpdateAiCategoryDto, adminId: string, adminEmail?: string) {
    const existing = await this.prisma.aiIndustryCategory.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy danh mục AI với ID: ${id}`);
    }

    const updated = await this.prisma.aiIndustryCategory.update({
      where: { id },
      data: {
        name: dto.name,
        slug: dto.slug,
        icon: dto.icon !== undefined ? dto.icon : existing.icon,
        sortOrder: dto.sortOrder !== undefined ? dto.sortOrder : existing.sortOrder,
        isActive: dto.isActive !== undefined ? dto.isActive : existing.isActive,
      },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'UPDATE_AI_CATEGORY',
      entityType: 'ai_category',
      entityId: id,
      oldValue: existing as unknown as Record<string, unknown>,
      newValue: updated as unknown as Record<string, unknown>,
    });

    return updated;
  }

  async deleteCategory(id: string, adminId: string, adminEmail?: string) {
    const existing = await this.prisma.aiIndustryCategory.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy danh mục AI với ID: ${id}`);
    }

    await this.prisma.aiIndustryCategory.delete({ where: { id } });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'DELETE_AI_CATEGORY',
      entityType: 'ai_category',
      entityId: id,
      oldValue: existing as unknown as Record<string, unknown>,
    });

    return { success: true, message: 'Đã xóa danh mục AI thành công' };
  }

  // ── PROMPT TEMPLATES ────────────────────────────────────────

  async listTemplates(
    categoryId?: string,
    search?: string,
    includeInactive = true,
    page = 1,
    limit = DEFAULT_PAGE_SIZE,
  ) {
    const where: Record<string, unknown> = {};

    if (!includeInactive) {
      where.isActive = true;
    }

    if (categoryId && categoryId !== 'all') {
      where.categoryId = categoryId;
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { systemPrompt: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.aiIndustryTemplate.findMany({
        where,
        // Không trả systemPrompt / sampleFAQs / sampleDialogues ở list: đây là các
        // cột text & JSON lớn, nhân với mọi dòng là nguyên nhân over-fetch chính.
        // Client cần nội dung đầy đủ thì gọi GET /admin/ai-templates/templates/:id.
        select: {
          id: true,
          categoryId: true,
          title: true,
          icon: true,
          description: true,
          suggestedTone: true,
          sortOrder: true,
          isActive: true,
          category: { select: { id: true, name: true, slug: true, icon: true } },
        },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.aiIndustryTemplate.count({ where }),
    ]);

    return paginated(items, total, page, limit);
  }

  /**
   * Bản dùng cho endpoint công khai `GET /ai/industry-templates`.
   *
   * Giữ nguyên contract cũ (mảng thuần + đủ systemPrompt/sampleFAQs/sampleDialogues)
   * vì client cần nội dung đầy đủ để áp mẫu; chỉ thêm trần `take` để query không
   * còn không giới hạn. Danh sách admin dùng `listTemplates` (phân trang, cắt cột).
   */
  async listTemplatesForClient(categoryId?: string, search?: string) {
    const where: Record<string, unknown> = { isActive: true };

    if (categoryId && categoryId !== 'all') {
      where.categoryId = categoryId;
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    return this.prisma.aiIndustryTemplate.findMany({
      where,
      include: {
        category: { select: { id: true, name: true, slug: true, icon: true } },
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      take: MAX_PAGE_SIZE,
    });
  }

  async getTemplate(id: string) {
    const template = await this.prisma.aiIndustryTemplate.findUnique({
      where: { id },
      include: { category: true },
    });

    if (!template) {
      throw new NotFoundException(`Không tìm thấy mẫu kịch bản AI với ID: ${id}`);
    }

    return template;
  }

  async createTemplate(dto: CreateAiIndustryTemplateDto, adminId: string, adminEmail?: string) {
    const template = await this.prisma.aiIndustryTemplate.create({
      data: {
        categoryId: dto.categoryId,
        title: dto.title,
        icon: dto.icon ?? 'Sparkles',
        description: dto.description,
        systemPrompt: dto.systemPrompt,
        sampleFAQs: dto.sampleFAQs ? (dto.sampleFAQs as object) : undefined,
        sampleDialogues: dto.sampleDialogues ? (dto.sampleDialogues as object) : undefined,
        suggestedTone: dto.suggestedTone ?? 'professional',
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
      },
      include: { category: true },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'CREATE_AI_TEMPLATE',
      entityType: 'ai_template',
      entityId: template.id,
      newValue: template as unknown as Record<string, unknown>,
    });

    return template;
  }

  async updateTemplate(id: string, dto: UpdateAiIndustryTemplateDto, adminId: string, adminEmail?: string) {
    const existing = await this.prisma.aiIndustryTemplate.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy mẫu kịch bản AI với ID: ${id}`);
    }

    const updated = await this.prisma.aiIndustryTemplate.update({
      where: { id },
      data: {
        categoryId: dto.categoryId !== undefined ? dto.categoryId : existing.categoryId,
        title: dto.title !== undefined ? dto.title : existing.title,
        icon: dto.icon !== undefined ? dto.icon : existing.icon,
        description: dto.description !== undefined ? dto.description : existing.description,
        systemPrompt: dto.systemPrompt !== undefined ? dto.systemPrompt : existing.systemPrompt,
        sampleFAQs: dto.sampleFAQs ? (dto.sampleFAQs as object) : existing.sampleFAQs as object,
        sampleDialogues: dto.sampleDialogues ? (dto.sampleDialogues as object) : existing.sampleDialogues as object,
        suggestedTone: dto.suggestedTone !== undefined ? dto.suggestedTone : existing.suggestedTone,
        sortOrder: dto.sortOrder !== undefined ? dto.sortOrder : existing.sortOrder,
        isActive: dto.isActive !== undefined ? dto.isActive : existing.isActive,
      },
      include: { category: true },
    });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'UPDATE_AI_TEMPLATE',
      entityType: 'ai_template',
      entityId: id,
      oldValue: existing as unknown as Record<string, unknown>,
      newValue: updated as unknown as Record<string, unknown>,
    });

    return updated;
  }

  async deleteTemplate(id: string, adminId: string, adminEmail?: string) {
    const existing = await this.prisma.aiIndustryTemplate.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Không tìm thấy mẫu kịch bản AI với ID: ${id}`);
    }

    await this.prisma.aiIndustryTemplate.delete({ where: { id } });

    await this.auditLogService.log({
      adminId,
      adminEmail,
      action: 'DELETE_AI_TEMPLATE',
      entityType: 'ai_template',
      entityId: id,
      oldValue: existing as unknown as Record<string, unknown>,
    });

    return { success: true, message: 'Đã xóa kịch bản mẫu AI thành công' };
  }
}
