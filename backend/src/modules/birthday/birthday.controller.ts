import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
} from '@nestjs/common';
import { BirthdayService, TodayBirthdayStats } from './birthday.service';
import { SaveBirthdayConfigDto } from './dto/save-birthday-config.dto';
import { SendTestBirthdayDto } from './dto/send-test-birthday.dto';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { BirthdayConfig } from '@prisma/client';
import { RequireFeature } from '../package-features/decorators/require-feature.decorator';

@Controller('birthday')
@RequireFeature('automation')
export class BirthdayController {
  constructor(private readonly birthdayService: BirthdayService) {}

  /**
   * Lấy cấu hình gửi tin sinh nhật của tenant
   */
  @Get('config')
  getConfig(@CurrentUser('tenantId') tenantId: string): Promise<BirthdayConfig> {
    return this.birthdayService.getConfig(tenantId);
  }

  /**
   * Cập nhật / lưu cấu hình gửi tin sinh nhật
   */
  @Post('config')
  @HttpCode(HttpStatus.OK)
  saveConfigPost(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
    @Body() dto: SaveBirthdayConfigDto,
  ): Promise<BirthdayConfig> {
    return this.birthdayService.saveConfig(tenantId, userId, dto);
  }

  @Put('config')
  saveConfigPut(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
    @Body() dto: SaveBirthdayConfigDto,
  ): Promise<BirthdayConfig> {
    return this.birthdayService.saveConfig(tenantId, userId, dto);
  }

  /**
   * Lấy thống kê số lượng khách hàng sinh nhật hôm nay
   */
  @Get('today-stats')
  getTodayStats(@CurrentUser('tenantId') tenantId: string): Promise<TodayBirthdayStats> {
    return this.birthdayService.getTodayBirthdayStats(tenantId);
  }

  /**
   * Kích hoạt quét và gửi tin chúc mừng sinh nhật ngay lập tức
   */
  @Post('run-now')
  @HttpCode(HttpStatus.OK)
  runNow(@CurrentUser('tenantId') tenantId: string) {
    return this.birthdayService.processTodayBirthdays(tenantId);
  }

  /**
   * Gửi tin nhắn thử nghiệm
   */
  @Post('send-test')
  @HttpCode(HttpStatus.OK)
  sendTest(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: SendTestBirthdayDto,
  ) {
    return this.birthdayService.sendTestGreeting(tenantId, dto);
  }
}
