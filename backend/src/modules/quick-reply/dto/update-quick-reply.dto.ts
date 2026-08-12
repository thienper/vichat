import {
  IsString,
  IsIn,
  IsOptional,
  IsArray,
  MinLength,
  MaxLength,
} from 'class-validator';

export class UpdateQuickReplyDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  shortcut?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  title?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  content?: string;

  @IsOptional()
  @IsIn(['shop', 'personal'])
  scope?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  channelIds?: string[];
}
