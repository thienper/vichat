import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const ORDER_STATUSES = [
  'pending',
  'paid',
  'expired',
  'cancelled',
  'expired_transfer',
  'refund_requested',
] as const;

export const ORDER_METHODS = ['sepay_vietqr', 'bank_transfer', 'momo'] as const;

/**
 * Convert chuỗi rỗng / whitespace-only → undefined để DTO không coi `""` là
 * giá trị hợp lệ (vd. ?status= từ dropdown "Tất cả trạng thái" sẽ tự rỗng).
 * Áp dụng cho mọi string field optional.
 */
const emptyToUndefined = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

export class ListOrdersDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number;

  @Transform(emptyToUndefined)
  @IsString()
  @IsOptional()
  @IsIn([...ORDER_STATUSES])
  status?: string;

  @Transform(emptyToUndefined)
  @IsString()
  @IsOptional()
  @IsIn([...ORDER_METHODS])
  method?: string;

  @Transform(emptyToUndefined)
  @IsString()
  @IsOptional()
  @MaxLength(40)
  orderCode?: string;

  /**
   * Hook `usePaginatedList` luôn gửi key `search`. Chấp nhận alias này như
   * tên generic — service sẽ resolve nó giống `q` (tìm theo shop + email).
   */
  @Transform(emptyToUndefined)
  @IsString()
  @IsOptional()
  @MaxLength(120)
  search?: string;

  /**
   * Tìm theo tên shop HOẶC email user tạo đơn. Service sẽ join sang Tenant/User.
   * (FE không gửi field này trực tiếp — nó được service set từ `search`.)
   */
  @IsString()
  @IsOptional()
  @MaxLength(120)
  q?: string;

  @Transform(emptyToUndefined)
  @IsDateString()
  @IsOptional()
  from?: string;

  @Transform(emptyToUndefined)
  @IsDateString()
  @IsOptional()
  to?: string;
}

export class CancelOrderDto {
  @Transform(emptyToUndefined)
  @IsString()
  @IsOptional()
  @MaxLength(500)
  reason?: string;
}
