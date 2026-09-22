export type TranslationStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'SKIPPED'
  | 'RETRYABLE_FAILED'
  | 'FINAL_FAILED'
  | 'UNKNOWN';

export interface MessageTranslationItem {
  id?: string;
  targetLanguage: string;
  detectedSourceLanguage?: string | null;
  translatedContent?: string | null;
  status: TranslationStatus | string;
  errorCode?: string | null;
}

export type OutboundTranslationMode = 'ORIGINAL' | 'TRANSLATED';
export type OutboundTranslationStatus = 'PENDING' | 'COMPLETED' | 'FAILED';

export interface CustomerLanguageProfile {
  preferredLanguage?: string | null;
  autoDetectedLanguage?: string | null;
  languageSource?: 'UNKNOWN' | 'AUTO' | 'MANUAL' | string;
  languageEvidenceCount?: number;
  countryCode?: string | null;
}

export interface TranslationJobItemResult {
  messageId: string;
  status: 'COMPLETED' | 'PENDING' | 'SKIPPED' | 'FAILED';
  translation?: MessageTranslationItem | null;
}

export interface CreateTranslationJobsResponse {
  results: TranslationJobItemResult[];
}

export interface PreviewTranslationResponse {
  translatedText: string;
  detectedSourceLanguage?: string;
}

export const SUPPORTED_LANGUAGES: Array<{ code: string; label: string; flag: string }> = [
  { code: 'VI', label: 'Tiếng Việt', flag: '🇻🇳' },
  { code: 'EN', label: 'English (Tiếng Anh)', flag: '🇺🇸' },
  { code: 'JA', label: '日本語 (Tiếng Nhật)', flag: '🇯🇵' },
  { code: 'KO', label: '한국어 (Tiếng Hàn)', flag: '🇰🇷' },
  { code: 'ZH', label: '中文 (Tiếng Trung)', flag: '🇨🇳' },
  { code: 'FR', label: 'Français (Tiếng Pháp)', flag: '🇫🇷' },
  { code: 'DE', label: 'Deutsch (Tiếng Đức)', flag: '🇩🇪' },
  { code: 'TH', label: 'ไทย (Tiếng Thái)', flag: '🇹🇭' },
  { code: 'RU', label: 'Русский (Tiếng Nga)', flag: '🇷🇺' },
  { code: 'ES', label: 'Español (Tiếng Tây Ban Nha)', flag: '🇪🇸' },
];

export function getLanguageName(code?: string | null): string {
  if (!code) return 'Không xác định';
  const found = SUPPORTED_LANGUAGES.find((l) => l.code.toUpperCase() === code.toUpperCase());
  return found ? found.label : code.toUpperCase();
}
