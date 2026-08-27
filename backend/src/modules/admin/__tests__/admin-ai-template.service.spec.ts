import { Test, TestingModule } from '@nestjs/testing';
import { AdminAiTemplateService } from '../ai-template/admin-ai-template.service';
import { PrismaService } from '../../../infra/prisma.service';
import { AdminAuditLogService } from '../audit-log/admin-audit-log.service';

describe('AdminAiTemplateService', () => {
  let service: AdminAiTemplateService;

  const mockPrisma = {
    aiIndustryCategory: {
      findMany: jest.fn().mockResolvedValue([
        { id: 'cat-1', name: 'Làm đẹp', slug: 'lam-dep', icon: 'Sparkles', sortOrder: 1, _count: { templates: 2 } },
      ]),
      findUnique: jest.fn().mockResolvedValue({ id: 'cat-1', name: 'Làm đẹp' }),
      create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'cat-new', ...data })),
      update: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'cat-1', ...data })),
      delete: jest.fn().mockResolvedValue({ id: 'cat-1' }),
    },
    aiIndustryTemplate: {
      findMany: jest.fn().mockResolvedValue([
        { id: 'tpl-1', title: 'Spa & Thẩm mỹ', description: 'Tư vấn liệu trình' },
      ]),
      findUnique: jest.fn().mockResolvedValue({ id: 'tpl-1', title: 'Spa & Thẩm mỹ' }),
      create: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'tpl-new', ...data })),
      update: jest.fn().mockImplementation(({ data }) => Promise.resolve({ id: 'tpl-1', ...data })),
      delete: jest.fn().mockResolvedValue({ id: 'tpl-1' }),
    },
  };

  const mockAudit = {
    log: jest.fn().mockResolvedValue({ id: 'audit-1' }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminAiTemplateService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AdminAuditLogService, useValue: mockAudit },
      ],
    }).compile();

    service = module.get<AdminAiTemplateService>(AdminAiTemplateService);
  });

  it('should list categories with counts', async () => {
    const categories = await service.listCategories();
    expect(categories).toHaveLength(1);
    expect(categories[0].name).toBe('Làm đẹp');
  });

  it('should create template successfully', async () => {
    const result = await service.createTemplate(
      {
        categoryId: 'cat-1',
        title: 'Nha khoa',
        description: 'Tư vấn bọc sứ',
        systemPrompt: 'Bạn là chuyên viên nha khoa...',
      },
      'admin-1',
      'superadmin@vichat.vn',
    );

    expect(result).toBeDefined();
    expect(mockAudit.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'CREATE_AI_TEMPLATE' }),
    );
  });
});
