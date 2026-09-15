import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { FollowUpService } from './follow-up.service';
import { CreateFollowUpRuleDto } from './dto/create-follow-up-rule.dto';
import { UpdateFollowUpRuleDto } from './dto/update-follow-up-rule.dto';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { FollowUpRule } from '@prisma/client';
import { RequireFeature } from '../package-features/decorators/require-feature.decorator';

@Controller('follow-up')
@RequireFeature('automation')
export class FollowUpController {
  constructor(private readonly followUpService: FollowUpService) {}

  /**
   * Tạo quy tắc follow-up mới
   */
  @Post('rules')
  @HttpCode(HttpStatus.CREATED)
  createRule(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
    @Body() dto: CreateFollowUpRuleDto,
  ): Promise<FollowUpRule> {
    return this.followUpService.createRule(tenantId, userId, dto);
  }

  /**
   * Lấy danh sách quy tắc follow-up
   */
  @Get('rules')
  getRules(@CurrentUser('tenantId') tenantId: string): Promise<FollowUpRule[]> {
    return this.followUpService.getRules(tenantId);
  }

  /**
   * Lấy chi tiết quy tắc
   */
  @Get('rules/:id')
  getRuleById(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ): Promise<FollowUpRule> {
    return this.followUpService.getRuleById(tenantId, id);
  }

  /**
   * Cập nhật quy tắc
   */
  @Patch('rules/:id')
  updateRule(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateFollowUpRuleDto,
  ): Promise<FollowUpRule> {
    return this.followUpService.updateRule(tenantId, id, dto);
  }

  /**
   * Bật / Tắt quy tắc
   */
  @Post('rules/:id/toggle')
  @HttpCode(HttpStatus.OK)
  toggleRule(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body('isEnabled') isEnabled?: boolean,
  ): Promise<FollowUpRule> {
    return this.followUpService.toggleRule(tenantId, id, isEnabled);
  }

  /**
   * Xóa quy tắc
   */
  @Delete('rules/:id')
  deleteRule(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ): Promise<{ success: boolean }> {
    return this.followUpService.deleteRule(tenantId, id);
  }

  /**
   * Kích hoạt quét kịch bản follow-up ngay lập tức
   */
  @Post('run-now')
  @HttpCode(HttpStatus.OK)
  runNow() {
    return this.followUpService.processFollowUps();
  }
}
