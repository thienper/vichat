import { IsArray, IsString, ArrayUnique } from 'class-validator';

export class SetPermissionsDto {
  /**
   * Danh sách các key quyền hạn muốn cấp cho nhân viên.
   * Truyền mảng rỗng [] nếu muốn đặt lại về quyền mặc định của vai trò.
   */
  @IsArray({ message: 'Danh sách quyền phải là một mảng chuỗi' })
  @IsString({ each: true, message: 'Mỗi quyền phải là một chuỗi ký tự' })
  @ArrayUnique({ message: 'Danh sách quyền không được chứa phần tử trùng lặp' })
  permissions!: string[];
}
