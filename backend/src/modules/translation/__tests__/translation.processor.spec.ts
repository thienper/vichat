import { Test, TestingModule } from '@nestjs/testing';
import { TranslationProcessor } from '../translation.processor';
import { PrismaService } from '../../../infra/prisma.service';
import { DeepLTranslationProvider } from '../deepl-translation.provider';
import { TranslationService } from '../translation.service';
import { InboxGateway } from '../../inbox/inbox.gateway';
import { getQueueToken } from '@nestjs/bull';
import {
  OUTBOUND_SEND_QUEUE,
  OUTBOUND_JOB,
} from '../../../infra/queue/queue.constants';
import { TranslationStatus } from '@prisma/client';

describe('TranslationProcessor', () => {
  let processor: TranslationProcessor;
  let prisma: {
    messageTranslation: {
      findUnique: jest.Mock;
      updateMany: jest.Mock;
      update: jest.Mock;
    };
    message: {
      findUnique: jest.Mock;
      update: jest.Mock;
    };
  };
  let deeplProvider: { translate: jest.Mock };
  let translationService: { updateCustomerLanguageEvidence: jest.Mock };
  let inboxGateway: { emitMessageTranslationUpdated: jest.Mock };
  let outboundQueue: { add: jest.Mock };

  beforeEach(async () => {
    prisma = {
      messageTranslation: {
        findUnique: jest.fn(),
        updateMany: jest.fn(),
        update: jest.fn(),
      },
      message: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    deeplProvider = {
      translate: jest.fn(),
    };

    translationService = {
      updateCustomerLanguageEvidence: jest.fn().mockResolvedValue(undefined),
    };

    inboxGateway = {
      emitMessageTranslationUpdated: jest.fn(),
    };

    outboundQueue = {
      add: jest.fn().mockResolvedValue({ id: 'out-1' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TranslationProcessor,
        { provide: PrismaService, useValue: prisma },
        { provide: DeepLTranslationProvider, useValue: deeplProvider },
        { provide: TranslationService, useValue: translationService },
        { provide: InboxGateway, useValue: inboxGateway },
        { provide: getQueueToken(OUTBOUND_SEND_QUEUE), useValue: outboundQueue },
      ],
    }).compile();

    processor = module.get<TranslationProcessor>(TranslationProcessor);
  });

  describe('handleInboundBatch', () => {
    it('should skip provider call if translation is already COMPLETED', async () => {
      prisma.messageTranslation.findUnique.mockResolvedValue({
        status: TranslationStatus.COMPLETED,
      });

      await processor.handleInboundBatch({
        data: {
          tenantId: 't1',
          conversationId: 'c1',
          messageId: 'm1',
          targetLanguage: 'VI',
          text: 'Hello',
          sourceContentHash: 'h1',
          profileVersion: 1,
        },
      } as any);

      expect(deeplProvider.translate).not.toHaveBeenCalled();
    });

    it('should translate, update DB, emit socket, and update customer evidence', async () => {
      prisma.messageTranslation.findUnique.mockResolvedValue(null);
      deeplProvider.translate.mockResolvedValue({
        translations: [
          {
            text: 'Xin chào',
            detectedSourceLanguage: 'EN',
            billedCharacters: 5,
          },
        ],
      });

      prisma.messageTranslation.update.mockResolvedValue({
        id: 'trans-1',
        targetLanguage: 'VI',
        detectedSourceLanguage: 'EN',
        translatedContent: 'Xin chào',
        status: TranslationStatus.COMPLETED,
      });

      await processor.handleInboundBatch({
        data: {
          tenantId: 't1',
          conversationId: 'c1',
          customerId: 'cust1',
          messageId: 'm1',
          targetLanguage: 'VI',
          text: 'Hello',
          sourceContentHash: 'h1',
          profileVersion: 1,
        },
        opts: { attempts: 3 },
        attemptsMade: 0,
      } as any);

      expect(deeplProvider.translate).toHaveBeenCalledWith(['Hello'], 'VI');
      expect(prisma.messageTranslation.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            status: TranslationStatus.COMPLETED,
            translatedContent: 'Xin chào',
            detectedSourceLanguage: 'EN',
          }),
        }),
      );
      expect(inboxGateway.emitMessageTranslationUpdated).toHaveBeenCalledWith('t1', {
        conversationId: 'c1',
        messageId: 'm1',
        translation: expect.objectContaining({
          translatedContent: 'Xin chào',
          status: TranslationStatus.COMPLETED,
        }),
      });
      expect(translationService.updateCustomerLanguageEvidence).toHaveBeenCalledWith(
        'cust1',
        'EN',
        'Hello',
      );
    });
  });

  describe('handleOutboundTranslation', () => {
    it('should translate outbound message, update message content, and enqueue OUTBOUND_SEND_QUEUE', async () => {
      prisma.message.findUnique.mockResolvedValue({
        id: 'm-out-1',
        content: 'Xin chào bạn',
      });

      deeplProvider.translate.mockResolvedValue({
        translations: [
          {
            text: 'Hello my friend',
            detectedSourceLanguage: 'VI',
            billedCharacters: 12,
          },
        ],
      });

      await processor.handleOutboundTranslation({
        data: {
          tenantId: 't1',
          conversationId: 'c1',
          messageId: 'm-out-1',
          originalContent: 'Xin chào bạn',
          targetLanguage: 'EN',
        },
      } as any);

      expect(deeplProvider.translate).toHaveBeenCalledWith(['Xin chào bạn'], 'EN', 'VI');
      expect(prisma.message.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'm-out-1' },
          data: {
            content: 'Hello my friend',
            outboundTranslationStatus: 'COMPLETED',
          },
        }),
      );
      expect(outboundQueue.add).toHaveBeenCalledWith(OUTBOUND_JOB.SEND_MESSAGE, {
        messageId: 'm-out-1',
        tenantId: 't1',
      });
      expect(inboxGateway.emitMessageTranslationUpdated).toHaveBeenCalled();
    });

    it('should mark message status as failed and NOT enqueue outbound send on translation error', async () => {
      prisma.message.findUnique.mockResolvedValue({
        id: 'm-out-1',
        content: 'Xin chào',
      });

      deeplProvider.translate.mockRejectedValue(new Error('DeepL 429 quota exceeded'));

      await expect(
        processor.handleOutboundTranslation({
          data: {
            tenantId: 't1',
            conversationId: 'c1',
            messageId: 'm-out-1',
            originalContent: 'Xin chào',
            targetLanguage: 'EN',
          },
        } as any),
      ).rejects.toThrow('DeepL 429 quota exceeded');

      expect(prisma.message.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'm-out-1' },
          data: expect.objectContaining({
            outboundTranslationStatus: 'FAILED',
            status: 'failed',
          }),
        }),
      );
      expect(outboundQueue.add).not.toHaveBeenCalled();
    });
  });
});
