import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { AiService } from './ai.service';
import { UpdateAiConfigDto } from './dto/update-ai-config.dto';
import { SavePersonaDto } from './dto/save-persona.dto';
import { CreateScenarioDto } from './dto/create-scenario.dto';
import { UpdateScenarioDto } from './dto/update-scenario.dto';
import { TestApiKeyDto } from './dto/test-api-key.dto';
import { SandboxChatDto } from './dto/sandbox-chat.dto';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  /** Lấy cấu hình AI của tenant */
  @Get('config')
  async getConfig(@CurrentUser('tenantId') tenantId: string) {
    return this.aiService.getConfig(tenantId);
  }

  /** Cập nhật cấu hình AI của tenant */
  @Post('config')
  async updateConfig(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: UpdateAiConfigDto,
  ) {
    return this.aiService.updateConfig(tenantId, dto);
  }

  /** Kiểm tra kết nối API key */
  @Post('test-key')
  async testApiKey(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: TestApiKeyDto,
  ) {
    return this.aiService.testApiKey(tenantId, dto);
  }

  /** Lấy danh sách Persona của tenant */
  @Get('personas')
  async getPersonas(@CurrentUser('tenantId') tenantId: string) {
    return this.aiService.getPersonas(tenantId);
  }

  /** Lưu hoặc cập nhật Persona */
  @Post('personas')
  async savePersona(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
    @Body() dto: SavePersonaDto,
  ) {
    return this.aiService.savePersona(tenantId, userId, dto);
  }

  /** Lấy danh sách kịch bản AI */
  @Get('scenarios')
  async getScenarios(@CurrentUser('tenantId') tenantId: string) {
    return this.aiService.getScenarios(tenantId);
  }

  /** Tạo mới kịch bản AI */
  @Post('scenarios')
  async createScenario(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
    @Body() dto: CreateScenarioDto,
  ) {
    return this.aiService.createScenario(tenantId, userId, dto);
  }

  /** Cập nhật kịch bản AI */
  @Patch('scenarios/:id')
  async updateScenario(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateScenarioDto,
  ) {
    return this.aiService.updateScenario(tenantId, id, dto);
  }

  /** Xóa kịch bản AI */
  @Delete('scenarios/:id')
  async deleteScenario(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ) {
    return this.aiService.deleteScenario(tenantId, id);
  }

  /** Thử chat Sandbox trực tiếp với AI + Tool tra cứu sản phẩm */
  @Post('sandbox')
  async sandboxChat(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: SandboxChatDto,
  ) {
    return this.aiService.sandboxChat(tenantId, dto);
  }

  /** Xem lịch sử tương tác AI (Audit log) */
  @Get('logs')
  async getAuditLogs(
    @CurrentUser('tenantId') tenantId: string,
    @Query('limit') limit?: string,
  ) {
    return this.aiService.getAuditLogs(tenantId, limit ? Number(limit) : 50);
  }
}
