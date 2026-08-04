import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class ToggleAiDto {
  @IsOptional()
  @IsBoolean()
  aiEnabled?: boolean;

  @IsOptional()
  @IsString()
  aiLevel?: string;
}
