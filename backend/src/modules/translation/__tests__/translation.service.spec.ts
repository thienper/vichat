import { Test, TestingModule } from '@nestjs/testing';
import { TranslationService } from '../translation.service';
import { PrismaService } from '../../../infra/prisma.service';
import { DeepLTranslationProvider } from '../deepl-translation.provider';
import { getQueueToken } from '@nestjs/bull';
import { MESSAGE_TRANSLATION_QUEUE } from '../../../infra/queue/queue.constants';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { TranslationStatus } from '@prisma/client';

describe('TranslationService', () => {
  let service: TranslationService;
  let prisma: {
    conversation: { findFirst: jest.Mock };
    message: { findMany: jest.Mock };
    messageTranslation: { upsert: jest.Mock; findUnique: jest.Mock };
    customer: { findUnique: jest.Mock; update: jest.Mock };
  };
  let deeplProvider: { translate: jest.Mock };
  let queue: { add: jest.Mock; getJob: jest.Mock };

  beforeEach(async () => {
    prisma = {
      conversation: { findFirst: jest.fn() },
      message: { findMany: jest.fn() },
      messageTranslation: { upsert: jest.fn(), findUnique: jest.fn() },
      customer: { findUnique: jest.fn(), update: jest.fn() },
    };

    deeplProvider = {
      translate: jest.fn(),
    };

    queue = {
      add: jest.fn().mockResolvedValue({ id: 'job-1' }),
      getJob: jest.fn().mockResolvedValue(null),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TranslationService,
        { provide: PrismaService, useValue: prisma },
        { provide: DeepLTranslationProvider, useValue: deeplProvider },
        { provide: getQueueToken(MESSAGE_TRANSLATION_QUEUE), useValue: queue },
      ],
    }).compile();

    service = module.get<TranslationService>(TranslationService);
  });

  describe('computeContentHash', () => {
    it('should generate identical sha256 hash for trimmed content', () => {
      const hash1 = service.computeContentHash('Hello world');
      const hash2 = service.computeContentHash('  Hello world  \n');
      expect(hash1).toBe(hash2);
      expect(hash1).toHaveLength(64);
    });
  });

  describe('createTranslationJobs', () => {
    it('should throw NotFoundException if conversation not found', async () => {
      prisma.conversation.findFirst.mockResolvedValue(null);

      await expect(
        service.createTranslationJobs('t1', 'c1', {
          messageIds: ['m1'],
          targetLanguage: 'VI',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if staff is not assigned', async () => {
      prisma.conversation.findFirst.mockResolvedValue({
        id: 'c1',
        assignedUserId: 'other-staff',
        channelId: 'ch1',
      });

      await expect(
        service.createTranslationJobs(
          't1',
          'c1',
          { messageIds: ['m1'], targetLanguage: 'VI' },
          { id: 'my-staff', tenantId: 't1', role: 'staff' },
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should return COMPLETED immediately on cache hit without enqueuing job', async () => {
      prisma.conversation.findFirst.mockResolvedValue({
        id: 'c1',
        channelId: 'ch1',
        customer: { id: 'cust1', preferredLanguage: 'EN' },
      });

      const text = 'How are you?';
      const hash = service.computeContentHash(text);

      prisma.message.findMany.mockResolvedValue([
        {
          id: 'm1',
          content: text,
          direction: 'inbound',
          contentType: 'text',
          isRevoked: false,
          translations: [
            {
              id: 'trans1',
              targetLanguage: 'VI',
              detectedSourceLanguage: 'EN',
              translatedContent: 'Bạn khỏe không?',
              sourceContentHash: hash,
              status: TranslationStatus.COMPLETED,
              errorCode: null,
              createdAt: new Date(),
            },
          ],
        },
      ]);

      const res = await service.createTranslationJobs('t1', 'c1', {
        messageIds: ['m1'],
        targetLanguage: 'VI',
      });

      expect(res.results).toHaveLength(1);
      expect(res.results[0].status).toBe('COMPLETED');
      expect(res.results[0].translation?.translatedContent).toBe('Bạn khỏe không?');
      expect(queue.add).not.toHaveBeenCalled();
    });

    it('should skip translation when customer preferred language is already Vietnamese and target is VI', async () => {
      prisma.conversation.findFirst.mockResolvedValue({
        id: 'c1',
        channelId: 'ch1',
        customer: { id: 'cust1', preferredLanguage: 'VI' },
      });

      prisma.message.findMany.mockResolvedValue([
        {
          id: 'm1',
          content: 'Chào shop nhé',
          direction: 'inbound',
          contentType: 'text',
          isRevoked: false,
          translations: [],
        },
      ]);

      const res = await service.createTranslationJobs('t1', 'c1', {
        messageIds: ['m1'],
        targetLanguage: 'VI',
      });

      expect(res.results).toHaveLength(1);
      expect(res.results[0].status).toBe('SKIPPED');
      expect(queue.add).not.toHaveBeenCalled();
    });

    it('should upsert PENDING and enqueue job for untranslated message', async () => {
      prisma.conversation.findFirst.mockResolvedValue({
        id: 'c1',
        channelId: 'ch1',
        customer: { id: 'cust1', preferredLanguage: 'EN' },
      });

      prisma.message.findMany.mockResolvedValue([
        {
          id: 'm1',
          content: 'Where is my order?',
          direction: 'inbound',
          contentType: 'text',
          isRevoked: false,
          translations: [],
        },
      ]);

      prisma.messageTranslation.upsert.mockResolvedValue({
        id: 'trans-new',
        targetLanguage: 'VI',
        status: TranslationStatus.PENDING,
        sourceContentHash: 'hash',
        translationProfileVersion: 1,
        translatedContent: null,
        errorCode: null,
        createdAt: new Date(),
      });

      const res = await service.createTranslationJobs('t1', 'c1', {
        messageIds: ['m1'],
        targetLanguage: 'VI',
      });

      expect(res.results).toHaveLength(1);
      expect(res.results[0].status).toBe('PENDING');
      expect(queue.add).toHaveBeenCalledTimes(1);
    });
  });

  describe('updateCustomerLanguageEvidence', () => {
    it('should not overwrite language when languageSource is MANUAL', async () => {
      prisma.customer.findUnique.mockResolvedValue({
        id: 'cust1',
        languageSource: 'MANUAL',
        preferredLanguage: 'JA',
      });

      await service.updateCustomerLanguageEvidence('cust1', 'EN', 'Hello my friend this is a message');

      expect(prisma.customer.update).not.toHaveBeenCalled();
    });

    it('should promote to AUTO preferredLanguage when count >= 2 with consistent language', async () => {
      prisma.customer.findUnique.mockResolvedValue({
        id: 'cust1',
        languageSource: 'UNKNOWN',
        autoDetectedLanguage: 'EN',
        languageEvidenceCount: 1,
      });

      await service.updateCustomerLanguageEvidence('cust1', 'EN', 'Can I track my shipment?');

      expect(prisma.customer.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'cust1' },
          data: expect.objectContaining({
            autoDetectedLanguage: 'EN',
            languageEvidenceCount: 2,
            preferredLanguage: 'EN',
            languageSource: 'AUTO',
          }),
        }),
      );
    });

    it('should set languageSource to AUTO_DETECTING on first non-VI detection', async () => {
      prisma.customer.findUnique.mockResolvedValue({
        id: 'cust1',
        languageSource: 'UNKNOWN',
        autoDetectedLanguage: null,
        languageEvidenceCount: 0,
      });

      await service.updateCustomerLanguageEvidence('cust1', 'EN', 'What products do you have?');

      expect(prisma.customer.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'cust1' },
          data: expect.objectContaining({
            autoDetectedLanguage: 'EN',
            languageEvidenceCount: 1,
            languageSource: 'AUTO_DETECTING',
            languageConfidence: 0.5,
          }),
        }),
      );
    });

    it('should NOT set AUTO_DETECTING when detected language is VI', async () => {
      prisma.customer.findUnique.mockResolvedValue({
        id: 'cust1',
        languageSource: 'UNKNOWN',
        autoDetectedLanguage: null,
        languageEvidenceCount: 0,
      });

      await service.updateCustomerLanguageEvidence('cust1', 'VI', 'Chào shop, cho mình hỏi giá sản phẩm');

      expect(prisma.customer.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'cust1' },
          data: expect.objectContaining({
            autoDetectedLanguage: 'VI',
            languageEvidenceCount: 1,
          }),
        }),
      );

      // Verify languageSource is NOT set to AUTO_DETECTING for VI
      const updateCallData = prisma.customer.update.mock.calls[0][0].data;
      expect(updateCallData.languageSource).toBeUndefined();
    });

    it('should promote from AUTO_DETECTING to AUTO on 2nd consistent non-VI detection', async () => {
      prisma.customer.findUnique.mockResolvedValue({
        id: 'cust1',
        languageSource: 'AUTO_DETECTING',
        autoDetectedLanguage: 'EN',
        languageEvidenceCount: 1,
      });

      await service.updateCustomerLanguageEvidence('cust1', 'EN', 'I want to order this product');

      expect(prisma.customer.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'cust1' },
          data: expect.objectContaining({
            autoDetectedLanguage: 'EN',
            languageEvidenceCount: 2,
            preferredLanguage: 'EN',
            languageSource: 'AUTO',
            languageConfidence: 0.9,
          }),
        }),
      );
    });

    it('should skip when detectedLang is empty (caller already filtered short messages)', async () => {
      await service.updateCustomerLanguageEvidence('cust1', '', 'OK');

      expect(prisma.customer.findUnique).not.toHaveBeenCalled();
    });
  });
});
