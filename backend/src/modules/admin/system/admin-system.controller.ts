import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { SuperAdminGuard } from '../../../shared/guards/super-admin.guard';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator';
import { AdminSystemService } from './admin-system.service';

@Controller('admin/system')
@UseGuards(SuperAdminGuard)
export class AdminSystemController {
  constructor(private readonly systemService: AdminSystemService) {}

  @Get('configs')
  async listConfigs(@Query('category') category?: string) {
    return this.systemService.listConfigs(category);
  }

  @Post('configs')
  async setConfig(
    @Body()
    body: {
      key: string;
      value: string;
      category?: string;
      label?: string;
      isSecret?: boolean;
    },
    @CurrentUser('userId') adminId: string,
    @CurrentUser('email') adminEmail: string,
  ) {
    return this.systemService.setConfig(
      body.key,
      body.value,
      body.category,
      body.label,
      body.isSecret,
      adminId,
      adminEmail,
    );
  }

  @Get('health')
  async getHealth() {
    return this.systemService.getHealth();
  }
}
