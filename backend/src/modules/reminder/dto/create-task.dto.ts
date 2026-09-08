import { IsArray, IsDateString, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateTaskDto {
  @IsString()
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsDateString()
  dueAt?: string;

  @IsOptional()
  @IsIn(['low', 'normal', 'high'])
  priority?: string;

  /** Bỏ trống = giao cho chính mình. Chỉ manager/orgadmin giao được cho người khác. */
  @IsOptional()
  @IsString()
  assignedUserId?: string;

  /** Danh sách nhiều nhân viên được giao việc (multi-assignee) */
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  assignedUserIds?: string[];

  @IsOptional()
  @IsString()
  relatedCustomerId?: string;
}
