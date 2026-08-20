import { IsString, IsNotEmpty, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class SandboxMessageItemDto {
  @IsString()
  @IsNotEmpty()
  role: 'user' | 'assistant';

  @IsString()
  @IsNotEmpty()
  content: string;
}

export class SandboxChatDto {
  @IsString()
  @IsNotEmpty()
  message: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SandboxMessageItemDto)
  history?: SandboxMessageItemDto[];

  @IsOptional()
  @IsString()
  channelId?: string;

  @IsOptional()
  @IsString()
  overrideProvider?: 'gemini' | 'openai' | 'claude' | 'deepseek';

  @IsOptional()
  @IsString()
  overrideModel?: string;
}
