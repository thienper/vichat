import {
  IsString,
  IsOptional,
  IsIn,
  IsBoolean,
  IsArray,
} from 'class-validator';

export class UpdateBlogDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  slug?: string;

  @IsString()
  @IsOptional()
  summary?: string;

  @IsString()
  @IsOptional()
  content?: string;

  @IsString()
  @IsOptional()
  thumbnail?: string;

  @IsString()
  @IsOptional()
  thumbnailKey?: string;

  @IsString()
  @IsOptional()
  category?: string;

  @IsString()
  @IsOptional()
  categoryLabel?: string;

  @IsString()
  @IsOptional()
  categoryColor?: string;

  @IsString()
  @IsOptional()
  authorName?: string;

  @IsString()
  @IsOptional()
  authorAvatar?: string;

  @IsString()
  @IsOptional()
  @IsIn(['DRAFT', 'PUBLISHED', 'ARCHIVED'], {
    message: 'Trạng thái phải là DRAFT, PUBLISHED hoặc ARCHIVED',
  })
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

  @IsString()
  @IsOptional()
  readTime?: string;

  @IsBoolean()
  @IsOptional()
  isFeatured?: boolean;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];
}

export class UpdateBlogStatusDto {
  @IsIn(['DRAFT', 'PUBLISHED', 'ARCHIVED'], {
    message: 'Trạng thái phải là DRAFT, PUBLISHED hoặc ARCHIVED',
  })
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}
