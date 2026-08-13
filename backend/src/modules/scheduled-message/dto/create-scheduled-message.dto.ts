import { IsNotEmpty, IsOptional, IsString, IsEnum, IsDateString } from 'class-validator';

export enum RepeatType {
  ONCE = 'ONCE',
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
}

export class CreateScheduledMessageDto {
  @IsString()
  @IsNotEmpty()
  conversationId: string;

  @IsString()
  @IsOptional()
  text?: string;

  @IsString()
  @IsOptional()
  mediaUrl?: string;

  @IsDateString()
  @IsNotEmpty()
  scheduledAt: string;

  @IsEnum(RepeatType)
  @IsOptional()
  repeatType?: RepeatType = RepeatType.ONCE;
}
