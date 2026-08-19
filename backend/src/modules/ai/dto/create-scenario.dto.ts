import {
  IsString,
  IsNotEmpty,
  IsArray,
  IsOptional,
  IsNumber,
  IsBoolean,
  IsIn,
} from 'class-validator';

export class CreateScenarioDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsString()
  @IsIn(['keyword', 'semantic'])
  matchType?: 'keyword' | 'semantic';

  @IsArray()
  @IsString({ each: true })
  keywords: string[];

  @IsString()
  @IsNotEmpty()
  answer: string;

  @IsOptional()
  @IsString()
  channelId?: string;

  @IsOptional()
  @IsNumber()
  priority?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
