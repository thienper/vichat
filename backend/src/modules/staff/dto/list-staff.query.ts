import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

/**
 * Query string cho GET /staff
 */
export class ListStaffQuery {
  @IsOptional()
  @IsIn(['orgadmin', 'manager', 'staff'])
  role?: 'orgadmin' | 'manager' | 'staff';

  @IsOptional()
  @IsIn(['active', 'inactive'])
  status?: 'active' | 'inactive';

  /** Search theo username / email / displayName / phone (ILIKE) */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  includeDeleted?: 'true' | 'false';

  /**
   * Lọc theo channel — chỉ trả về user có StaffChannelAccess chứa channelId này.
   * Dùng cho ReassignModal: chỉ chuyển conversation cho người có quyền trên channel đó.
   * OrgAdmin (không có StaffChannelAccess row) sẽ bị loại — đúng spec vì họ dùng flow riêng.
   */
  @IsOptional()
  @IsUUID()
  channelId?: string;
}
