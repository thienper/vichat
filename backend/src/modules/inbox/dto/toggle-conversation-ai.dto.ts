import { IsBoolean, IsOptional } from 'class-validator';

export class ToggleConversationAiDto {
  @IsOptional()
  @IsBoolean()
  aiEnabled?: boolean | null;
}
