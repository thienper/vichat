import { IsBoolean, IsNotEmpty } from 'class-validator';

export class ToggleKnowledgeDto {
  @IsBoolean()
  @IsNotEmpty()
  isActive: boolean;
}
