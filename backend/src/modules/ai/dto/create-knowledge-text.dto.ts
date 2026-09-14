import { IsString, IsNotEmpty, IsOptional, MaxLength } from 'class-validator';

export class CreateKnowledgeTextDto {
  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề tài liệu không được để trống' })
  @MaxLength(255)
  title: string;

  @IsString()
  @IsNotEmpty({ message: 'Nội dung tài liệu không được để trống' })
  content: string;

  @IsOptional()
  @IsString()
  sourceType?: string; // 'custom' | 'policy' | 'faq' | 'company_info'

  @IsOptional()
  metadata?: Record<string, unknown>;
}
