import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { DeepLTranslationProvider } from '../deepl-translation.provider';
import * as platformFetchModule from '../../../infra/platform-fetch';

describe('DeepLTranslationProvider', () => {
  let provider: DeepLTranslationProvider;
  let configService: { get: jest.Mock };

  beforeEach(async () => {
    configService = {
      get: jest.fn((key: string) => {
        if (key === 'DEEPL_API_KEY') return 'test-key:fx';
        if (key === 'DEEPL_API_URL') return 'https://api-free.deepl.com/v2/translate';
        return null;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeepLTranslationProvider,
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    provider = module.get<DeepLTranslationProvider>(DeepLTranslationProvider);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('normalizeTargetLanguage', () => {
    it('should convert EN to EN-US for DeepL target compatibility', () => {
      expect(provider.normalizeTargetLanguage('en')).toBe('EN-US');
      expect(provider.normalizeTargetLanguage('EN')).toBe('EN-US');
      expect(provider.normalizeTargetLanguage('vi')).toBe('VI');
      expect(provider.normalizeTargetLanguage('ja')).toBe('JA');
    });
  });

  describe('translate', () => {
    it('should return empty translations array when texts is empty', async () => {
      const res = await provider.translate([], 'VI');
      expect(res.translations).toEqual([]);
    });

    it('should call platformFetch with correct headers and body', async () => {
      const mockPlatformFetch = jest.spyOn(platformFetchModule, 'platformFetch').mockResolvedValue({
        ok: true,
        status: 200,
        latencyMs: 120,
        data: {
          translations: [
            {
              detected_source_language: 'EN',
              text: 'Xin chào thế giới',
              billed_characters: 11,
            },
          ],
        },
      });

      const res = await provider.translate(['Hello world'], 'VI');

      expect(mockPlatformFetch).toHaveBeenCalledTimes(1);
      expect(mockPlatformFetch).toHaveBeenCalledWith(
        expect.objectContaining({
          url: 'https://api-free.deepl.com/v2/translate',
          method: 'POST',
          headers: expect.objectContaining({
            Authorization: 'DeepL-Auth-Key test-key:fx',
          }),
          body: {
            text: ['Hello world'],
            target_lang: 'VI',
          },
        }),
      );

      expect(res.translations).toHaveLength(1);
      expect(res.translations[0].text).toBe('Xin chào thế giới');
      expect(res.translations[0].detectedSourceLanguage).toBe('EN');
      expect(res.translations[0].billedCharacters).toBe(11);
    });

    it('should throw error when DEEPL_API_KEY is missing', async () => {
      const moduleWithoutKey: TestingModule = await Test.createTestingModule({
        providers: [
          DeepLTranslationProvider,
          {
            provide: ConfigService,
            useValue: { get: jest.fn(() => null) },
          },
        ],
      }).compile();

      const providerWithoutKey = moduleWithoutKey.get<DeepLTranslationProvider>(DeepLTranslationProvider);

      await expect(providerWithoutKey.translate(['Hello'], 'VI')).rejects.toThrow('DEEPL_API_KEY is missing');
    });
  });
});
