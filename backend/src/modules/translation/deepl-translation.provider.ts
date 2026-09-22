import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { platformFetch, throwForFetchError } from '../../infra/platform-fetch';

export interface DeepLTranslationItem {
  text: string;
  detectedSourceLanguage: string;
  billedCharacters?: number;
}

export interface DeepLTranslateResult {
  translations: DeepLTranslationItem[];
}

@Injectable()
export class DeepLTranslationProvider {
  private readonly logger = new Logger(DeepLTranslationProvider.name);
  private readonly apiKey: string | undefined;
  private readonly apiUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('DEEPL_API_KEY');
    this.apiUrl =
      this.configService.get<string>('DEEPL_API_URL') || 'https://api-free.deepl.com/v2/translate';

    if (!this.apiKey) {
      this.logger.warn('DEEPL_API_KEY is not configured in environment variables. Translation will fail if called.');
    }
  }

  /**
   * Normalizes language code for DeepL API.
   * DeepL expects target_lang to be uppercase, e.g. EN, EN-US, EN-GB, VI, JA, KO, ZH.
   */
  normalizeTargetLanguage(targetLang: string): string {
    const code = targetLang.trim().toUpperCase();
    // DeepL target_lang requires EN-US or EN-GB for English in some versions, but 'EN-US' or 'EN' is accepted.
    if (code === 'EN') return 'EN-US';
    return code;
  }

  /**
   * Translates a batch of texts using DeepL API.
   * @param texts Array of texts to translate (max 50 per request according to DeepL).
   * @param targetLang Target language code (e.g. VI, EN, JA).
   * @param sourceLang Optional source language. If omitted, DeepL auto-detects.
   */
  async translate(
    texts: string[],
    targetLang: string,
    sourceLang?: string,
  ): Promise<DeepLTranslateResult> {
    if (!this.apiKey) {
      throw new Error('DEEPL_API_KEY is missing');
    }

    if (!texts || texts.length === 0) {
      return { translations: [] };
    }

    const normalizedTarget = this.normalizeTargetLanguage(targetLang);
    const body: Record<string, unknown> = {
      text: texts,
      target_lang: normalizedTarget,
    };

    if (sourceLang && sourceLang.trim()) {
      body.source_lang = sourceLang.trim().toUpperCase();
    }

    const res = await platformFetch<{
      translations: Array<{
        detected_source_language: string;
        text: string;
        billed_characters?: number;
      }>;
    }>({
      url: this.apiUrl,
      method: 'POST',
      headers: {
        'Authorization': `DeepL-Auth-Key ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body,
      timeoutMs: 10_000,
      platform: 'deepl',
      endpoint: 'translate',
    });

    if (!res.ok) {
      throwForFetchError(res, 'DeepL Translation error');
    }

    const translations: DeepLTranslationItem[] = (res.data?.translations || []).map((t, idx) => ({
      text: t.text,
      detectedSourceLanguage: t.detected_source_language,
      billedCharacters: t.billed_characters ?? texts[idx]?.length ?? 0,
    }));

    return { translations };
  }
}
