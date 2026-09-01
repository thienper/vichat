import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SuperAdminGuard } from '../../../shared/guards/super-admin.guard';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator';
import { AdminAccountService, CreateAdminUserDto, UpdateAdminUserDto } from './admin-account.service';
import { resolvePage, resolveLimit } from '../../../shared/utils/pagination.util';

@Controller('admin/accounts')
@UseGuards(SuperAdminGuard)
export class AdminAccountController {
  constructor(private readonly accountService: AdminAccountService) {}

  @Get()
  async listUsers(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('search') search?: string,
    @Query('role') role?: string,
    @Query('isActive') isActive?: string,
  ) {
    const activeBool = isActive !== undefined ? isActive === 'true' : undefined;
    return this.accountService.listUsers(
      resolvePage(page),
      resolveLimit(limit),
      search,
      role,
      activeBool,
    );
  }

  @Get(':id')
  async getUserDetail(@Param('id') id: string) {
    return this.accountService.getUserDetail(id);
  }

  @Post()
  async createUser(
    @Body() dto: CreateAdminUserDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.accountService.createUser(dto, adminId, adminEmail);
  }

  @Patch(':id')
  async updateUser(
    @Param('id') id: string,
    @Body() dto: UpdateAdminUserDto,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.accountService.updateUser(id, dto, adminId, adminEmail);
  }

  @Patch(':id/toggle-active')
  async toggleActive(
    @Param('id') id: string,
    @Body('isActive') isActive: boolean,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.accountService.toggleActive(id, isActive, adminId, adminEmail);
  }

  @Post(':id/reset-password')
  async resetPassword(
    @Param('id') id: string,
    @Body('newPassword') newPass: string,
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.accountService.resetPassword(id, newPass, adminId, adminEmail);
  }
}
