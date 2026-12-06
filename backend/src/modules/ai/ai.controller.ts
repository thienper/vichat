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
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { AiService, KnowledgeUploadFile } from './ai.service';
import { UpdateAiConfigDto } from './dto/update-ai-config.dto';
import { SavePersonaDto } from './dto/save-persona.dto';
import { CreateScenarioDto } from './dto/create-scenario.dto';
import { UpdateScenarioDto } from './dto/update-scenario.dto';
import { TestApiKeyDto } from './dto/test-api-key.dto';
import { SandboxChatDto } from './dto/sandbox-chat.dto';
import { VectorSearchTestDto } from './dto/vector-search-test.dto';
import { CreateKnowledgeTextDto } from './dto/create-knowledge-text.dto';
import { ToggleKnowledgeDto } from './dto/toggle-knowledge.dto';
import { AutoKbService } from './auto-kb/auto-kb.service';
import { RequireFeature } from '../package-features/decorators/require-feature.decorator';

@Controller('ai')
@UseGuards(JwtAuthGuard)
@RequireFeature('ai')
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly autoKbService: AutoKbService,
  ) {}

  /** Chạy thử ngay job tự học kho tri thức (auto-KB) */
  @Post('auto-kb/run')
  async runAutoKb(@CurrentUser('tenantId') tenantId: string) {
    return this.autoKbService.runForTenant(tenantId, 'manual');
  }

  /** Kết quả lần chạy auto-KB gần nhất */
  @Get('auto-kb/status')
  async getAutoKbStatus(@CurrentUser('tenantId') tenantId: string) {
    return (await this.autoKbService.getLastRun(tenantId)) ?? null;
  }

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

  /** Đồng bộ toàn bộ sản phẩm vào pgvector store */
  @Post('vector/sync-products')
  async syncVectorProducts(@CurrentUser('tenantId') tenantId: string) {
    return this.aiService.syncVectorProducts(tenantId);
  }

  /** Thống kê dữ liệu Vector Store của tenant */
  @Get('vector/stats')
  async getVectorStats(@CurrentUser('tenantId') tenantId: string) {
    return this.aiService.getVectorStats(tenantId);
  }

  /** Thử nghiệm tìm kiếm ARCH-D (tương thích ngược trả về mảng kết quả) */
  @Post('vector/search-test')
  async testVectorSearch(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: VectorSearchTestDto,
  ) {
    return this.aiService.testVectorSearch(tenantId, dto.query, dto.topK, dto.archMode, dto.sourceType);
  }

  /** Thử nghiệm truy xuất lai 4 tầng ARCH-D kèm Telemetry chi tiết từng tầng */
  @Post('vector/hybrid-search-test')
  async testHybridSearch(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: VectorSearchTestDto,
  ) {
    return this.aiService.testHybridSearch(tenantId, dto.query, dto.topK, dto.archMode, dto.sourceType);
  }

  /** Xem trạng thái Cross-Encoder Reranker (Tầng 4 ARCH-D) */
  @Get('reranker/status')
  getRerankerStatus() {
    return this.aiService.getRerankerStatus();
  }

  /** Tải lên file tài liệu cho Knowledge Base (PDF, DOCX, TXT, MD, CSV) */
  @Post('knowledge/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 15 * 1024 * 1024 }, // 15MB limit
    }),
  )
  async uploadKnowledgeFile(
    @CurrentUser('tenantId') tenantId: string,
    @UploadedFile() file: KnowledgeUploadFile,
    @Body('title') title?: string,
  ) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn tập tin để tải lên.');
    }
    return this.aiService.createKnowledgeFile(tenantId, file, title);
  }

  /** Tạo tài liệu tri thức bằng cách nhập văn bản trực tiếp */
  @Post('knowledge/text')
  async createKnowledgeText(
    @CurrentUser('tenantId') tenantId: string,
    @Body() dto: CreateKnowledgeTextDto,
  ) {
    return this.aiService.createKnowledgeText(tenantId, dto);
  }

  /** Lấy danh sách tài liệu tri thức của tenant */
  @Get('knowledge')
  async listKnowledgeDocuments(
    @CurrentUser('tenantId') tenantId: string,
    @Query('sourceType') sourceType?: string,
  ) {
    return this.aiService.listKnowledgeDocuments(tenantId, sourceType);
  }

  /** Xem chi tiết tài liệu và danh sách chunks */
  @Get('knowledge/:id')
  async getKnowledgeDocument(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ) {
    return this.aiService.getKnowledgeDocument(tenantId, id);
  }

  /** Bật/tắt trạng thái hoạt động của tài liệu */
  @Patch('knowledge/:id/toggle')
  async toggleKnowledgeActive(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @Body() dto: ToggleKnowledgeDto,
  ) {
    return this.aiService.toggleKnowledgeActive(tenantId, id, dto.isActive);
  }

  /** Xóa tài liệu khỏi kho tri thức */
  @Delete('knowledge/:id')
  async deleteKnowledgeDocument(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ) {
    return this.aiService.deleteKnowledgeDocument(tenantId, id);
  }

  /** Reindex lại tài liệu (parse lại text và sinh lại vector embedding) */
  @Post('knowledge/:id/reindex')
  async reindexKnowledgeDocument(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
  ) {
    return this.aiService.reindexKnowledgeDocument(tenantId, id);
  }
}

