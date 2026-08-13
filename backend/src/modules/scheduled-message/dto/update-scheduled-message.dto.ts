import { IsOptional, IsString, IsEnum, IsDateString } from 'class-validator';
import { RepeatType } from './create-scheduled-message.dto';

export class UpdateScheduledMessageDto {
  @IsString()
  @IsOptional()
  text?: string;

  @IsString()
  @IsOptional()
  mediaUrl?: string;

  @IsDateString()
  @IsOptional()
  scheduledAt?: string;

  @IsEnum(RepeatType)
  @IsOptional()
  repeatType?: RepeatType;
}
