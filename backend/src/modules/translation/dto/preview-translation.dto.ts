import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class PreviewTranslationDto {
  @IsString()
  @IsNotEmpty({ message: 'Nội dung dịch không được để trống' })
  @MaxLength(5000, { message: 'Độ dài tối đa 5000 ký tự' })
  text: string;

  @IsString()
  @IsNotEmpty({ message: 'Ngôn ngữ đích không được để trống' })
  targetLanguage: string;

  @IsString()
  @IsOptional()
  sourceLanguage?: string;
}
