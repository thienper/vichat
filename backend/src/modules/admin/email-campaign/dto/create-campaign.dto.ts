import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateEmailTemplateDto {
  @IsString()
  @IsNotEmpty({ message: 'Tên mẫu email không được để trống' })
  name: string;

  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề email không được để trống' })
  subject: string;

  @IsString()
  @IsNotEmpty({ message: 'Nội dung HTML email không được để trống' })
  htmlContent: string;

  @IsString()
  @IsNotEmpty({ message: 'Danh mục mẫu email không được để trống' })
  category: string; // welcome, promotion, event, warning, congrats, weekly_digest, monthly_digest, system

  @IsOptional()
  variables?: Array<{ key: string; description: string }>;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}

export class UpdateEmailTemplateDto extends CreateEmailTemplateDto {}

export class CreateEmailCampaignDto {
  @IsString()
  @IsNotEmpty({ message: 'Tên chiến dịch email không được để trống' })
  name: string;

  @IsOptional()
  @IsString()
  templateId?: string;

  @IsString()
  @IsNotEmpty({ message: 'Tiêu đề email không được để trống' })
  subject: string;

  @IsString()
  @IsNotEmpty({ message: 'Nội dung email không được để trống' })
  htmlContent: string;

  @IsOptional()
  @IsString()
  type?: string = 'manual';

  @IsOptional()
  @IsString()
  audienceType?: string = 'all'; // all, by_package, by_status, specific_tenants, custom

  @IsOptional()
  audienceFilter?: {
    packageIds?: number[];
    statuses?: string[];
    tenantIds?: string[];
  };

  @IsOptional()
  @IsString()
  scheduledAt?: string;
}

export class SendTestEmailDto {
  @IsString()
  @IsNotEmpty({ message: 'Email nhận thử nghiệm không được để trống' })
  email: string;
}
