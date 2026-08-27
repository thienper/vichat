import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateAiCategoryDto {
  @IsString()
  @IsNotEmpty({ message: 'Tên danh mục không được để trống' })
  name: string;

  @IsString()
  @IsNotEmpty({ message: 'Slug không được để trống' })
  slug: string;

  @IsOptional()
  @IsString()
  icon?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number = 0;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class UpdateAiCategoryDto extends CreateAiCategoryDto {}

export class CreateAiIndustryTemplateDto {
  @IsString()
  @IsNotEmpty({ message: 'Mã danh mục categoryId không được để trống' })
  categoryId: string;

  @IsString()
  @IsNotEmpty({ message: 'Tên mẫu kịch bản không được để trống' })
  title: string;

  @IsOptional()
  @IsString()
  icon?: string;

  @IsString()
  @IsNotEmpty({ message: 'Mô tả tóm tắt không được để trống' })
  description: string;

  @IsString()
  @IsNotEmpty({ message: 'System Prompt không được để trống' })
  systemPrompt: string;

  @IsOptional()
  sampleFAQs?: Array<{ question: string; answer: string }>;

  @IsOptional()
  sampleDialogues?: Array<{ user: string; assistant: string }>;

  @IsOptional()
  @IsString()
  suggestedTone?: string = 'professional';

  @IsOptional()
  @IsInt()
  sortOrder?: number = 0;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class UpdateAiIndustryTemplateDto extends CreateAiIndustryTemplateDto {}
