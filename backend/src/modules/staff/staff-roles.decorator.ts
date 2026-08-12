import { SetMetadata } from '@nestjs/common';

export const STAFF_ROLES_KEY = 'staff.roles';

/**
 * Đánh dấu endpoint / controller chỉ cho phép các role trong danh sách.
 *
 * @example
 *   @Roles('orgadmin', 'manager')
 *   @UseGuards(StaffRolesGuard)
 *   @Get()
 */
export const Roles = (...roles: Array<'orgadmin' | 'manager' | 'staff'>) =>
  SetMetadata(STAFF_ROLES_KEY, roles);
