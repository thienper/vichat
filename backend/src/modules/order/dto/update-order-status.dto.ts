import { IsString, IsNotEmpty, IsOptional, IsIn } from 'class-validator';

export class UpdateOrderStatusDto {
  @IsString()
  @IsNotEmpty()
  @IsIn(['PENDING', 'PROCESSING', 'SHIPPING', 'COMPLETED', 'CANCELLED'], {
    message: 'Trạng thái đơn hàng không hợp lệ',
  })
  status: string;

  @IsOptional()
  @IsString()
  @IsIn(['UNPAID', 'PAID', 'REFUNDED'], {
    message: 'Trạng thái thanh toán không hợp lệ',
  })
  paymentStatus?: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  assignedStaffId?: string;
}