import { IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';

export class SendMessageDto {
  @IsString()
  @IsNotEmpty()
  conversationId: string;

  @IsString()
  @IsOptional()
  content?: string;

  @IsString()
  @IsOptional()
  mediaUrl?: string;

  @IsString()
  @IsOptional()
  contentType?: string; // text, image, voice, video, file, sticker

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;

  @IsOptional()
  isAiGenerated?: boolean;

  @IsString()
  @IsOptional()
  aiPersonaVersion?: string;

  /**
   * Chế độ gửi: 'original' (nguyên văn tiếng Việt) hoặc 'translated' (dịch sang ngôn ngữ của khách)
   */
  @IsString()
  @IsOptional()
  sendMode?: 'original' | 'translated';

  /**
   * Ngôn ngữ đích tùy chọn khi gửi bản dịch (nếu không có sẽ lấy theo Customer.preferredLanguage)
   */
  @IsString()
  @IsOptional()
  targetLanguage?: string;

  /**
   * ID tin nhắn cục bộ (Message.id) được trích dẫn để trả lời (reply/quote)
   */
  @IsString()
  @IsOptional()
  replyToId?: string;
}

