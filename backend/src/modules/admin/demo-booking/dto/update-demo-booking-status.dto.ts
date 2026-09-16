import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export const DEMO_BOOKING_STATUSES = [
  'pending',
  'processing',
  'completed',
  'cancelled',
] as const;

export type DemoBookingStatusType = (typeof DEMO_BOOKING_STATUSES)[number];

export class UpdateDemoBookingStatusDto {
  @IsString()
  @IsNotEmpty({ message: 'Trạng thái không được để trống' })
  @IsIn(DEMO_BOOKING_STATUSES, {
    message: 'Trạng thái phải là một trong các giá trị: pending, processing, completed, cancelled',
  })
  status: DemoBookingStatusType;

  @IsOptional()
  @IsString()
  adminNotes?: string;
}
