import { IsString, IsNotEmpty, IsIn, IsOptional } from 'class-validator';

export class TestApiKeyDto {
  @IsString()
  @IsIn(['gemini', 'openai', 'claude'])
  provider: 'gemini' | 'openai' | 'claude';

  @IsOptional()
  @IsString()
  apiKey?: string; // If omitted, uses the saved encrypted key

  @IsOptional()
  @IsString()
  model?: string;
}
