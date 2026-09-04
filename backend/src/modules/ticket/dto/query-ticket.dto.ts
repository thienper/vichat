import { IsOptional, IsString, IsIn } from 'class-validator';

export class QueryTicketDto {
  @IsOptional()
  @IsString()
  page?: string;

  @IsOptional()
  @IsString()
  limit?: string;

  @IsOptional()
  @IsString()
  @IsIn(['all', 'open', 'in_progress', 'resolved', 'closed'], {
    message: 'Trạng thái lọc không hợp lệ',
  })
  status?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  priority?: string;

  @IsOptional()
  @IsString()
  search?: string;
}
