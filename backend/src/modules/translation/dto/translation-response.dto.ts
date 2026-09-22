export class MessageTranslationDto {
  id: string;
  messageId: string;
  targetLanguage: string;
  detectedSourceLanguage?: string | null;
  translatedContent?: string | null;
  status: string;
  errorCode?: string | null;
  createdAt: Date | string;
}

export class TranslationJobItemResultDto {
  messageId: string;
  status: 'COMPLETED' | 'PENDING' | 'SKIPPED' | 'FAILED';
  translation?: MessageTranslationDto | null;
}

export class CreateTranslationJobsResponseDto {
  results: TranslationJobItemResultDto[];
}
