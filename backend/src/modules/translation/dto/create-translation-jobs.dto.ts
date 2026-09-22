import { IsArray, IsIn, IsNotEmpty, IsOptional, IsString, ArrayMaxSize } from 'class-validator';

export class CreateTranslationJobsDto {
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(20, { message: 'Mỗi đợt chỉ được gửi tối đa 20 tin nhắn để dịch' })
  @IsNotEmpty({ message: 'Danh sách messageIds không được rỗng' })
  messageIds: string[];

  @IsString()
  @IsNotEmpty({ message: 'targetLanguage không được để trống' })
  targetLanguage: string;

  @IsString()
  @IsOptional()
  @IsIn(['viewport', 'manual', 'preload'])
  priority?: 'viewport' | 'manual' | 'preload';
}
