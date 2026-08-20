import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SendTestBirthdayDto {
  @IsString()
  @IsNotEmpty()
  conversationId: string;

  @IsString()
  @IsOptional()
  template?: string;
}
