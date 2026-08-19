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
}

