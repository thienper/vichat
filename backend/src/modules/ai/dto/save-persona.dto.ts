import { IsString, IsNotEmpty, IsOptional, IsIn, IsBoolean } from 'class-validator';

export class SavePersonaDto {
  @IsString()
  @IsIn(['shared', 'base', 'channel'])
  scope: 'shared' | 'base' | 'channel';

  @IsOptional()
  @IsString()
  channelId?: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsString()
  rolePrompt?: string;

  @IsOptional()
  @IsString()
  tonePrompt?: string;

  @IsOptional()
  @IsString()
  policyPrompt?: string;

  @IsOptional()
  @IsString()
  rawMarkdown?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
