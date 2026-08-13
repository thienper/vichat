import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { TagService } from './tag.service';
import { CreateTagDto } from './dto/create-tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import { QueryTagDto } from './dto/query-tag.dto';
import { AssignTagDto } from './dto/assign-tag.dto';
import { TagAssignService } from './tag-assign.service';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';

/**
 * Tag Management — CRUD + Assign.
 *
 * Convention:
 *   - Mọi route đều yêu cầu JWT (global JwtAuthGuard).
 *   - tenantId lấy từ JWT, KHÔNG tin tưởng client.
 *   - Phân quyền qua TagPolicy.can() trong service layer.
 *   - Auto-seed 7 tag mặc định khi tenant GET lần đầu mà rỗng.
 */
@Controller('tags')
export class TagController {
  constructor(
    private readonly tagService: TagService,
    private readonly tagAssignService: TagAssignService,
  ) {}

  /**
   * GET /tags?q=&groupId=&archived=false&page=1&limit=100
   * Lấy danh sách tag của tenant. Nếu tenant chưa có tag → auto-seed defaults.
   */
  @Get()
  findAll(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
    @Query() query: QueryTagDto,
  ) {
    return this.tagService.findAll(tenantId, query, {
      id: userId,
      tenantId,
      role,
    });
  }

  /**
   * GET /tags/:id
   */
  @Get(':id')
  findOne(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
  ) {
    return this.tagService.findOne(tenantId, Number(id), {
      id: userId,
      tenantId,
      role,
    });
  }

  /**
   * POST /tags
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
    @Body() dto: CreateTagDto,
  ) {
    return this.tagService.create(
      tenantId,
      userId,
      dto,
      { id: userId, tenantId, role },
    );
  }

  /**
   * PATCH /tags/:id
   */
  @Patch(':id')
  update(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
    @Body() dto: UpdateTagDto,
  ) {
    return this.tagService.update(tenantId, Number(id), dto, {
      id: userId,
      tenantId,
      role,
    });
  }

  /**
   * POST /tags/:id/archive
   * Soft archive.
   */
  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  archive(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
  ) {
    return this.tagService.archive(tenantId, Number(id), {
      id: userId,
      tenantId,
      role,
    });
  }

  /**
   * POST /tags/:id/restore
   */
  @Post(':id/restore')
  @HttpCode(HttpStatus.OK)
  restore(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
  ) {
    return this.tagService.restore(tenantId, Number(id), {
      id: userId,
      tenantId,
      role,
    });
  }

  /**
   * DELETE /tags/:id
   * Hard delete — chỉ OK khi không có assignment và không isSystem.
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
  ) {
    return this.tagService.remove(tenantId, Number(id), {
      id: userId,
      tenantId,
      role,
    });
  }

  // ── Assign operations ─────────────────────────────────────────

  /**
   * PUT /tags/assign-conversation/:conversationId
   * Idempotent set/add/remove tags cho conversation.
   */
  @Put('assign-conversation/:conversationId')
  @HttpCode(HttpStatus.OK)
  assignToConversation(
    @CurrentUser('tenantId') tenantId: string,
    @Param('conversationId') conversationId: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
    @Body() dto: AssignTagDto,
  ) {
    return this.tagAssignService.assignToConversation(
      tenantId,
      conversationId,
      dto,
      { id: userId, tenantId, role },
    );
  }

  /**
   * PUT /tags/assign-customer/:customerId
   */
  @Put('assign-customer/:customerId')
  @HttpCode(HttpStatus.OK)
  assignToCustomer(
    @CurrentUser('tenantId') tenantId: string,
    @Param('customerId') customerId: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
    @Body() dto: AssignTagDto,
  ) {
    return this.tagAssignService.assignToCustomer(
      tenantId,
      customerId,
      dto,
      { id: userId, tenantId, role },
    );
  }

  /**
   * GET /tags/by-conversation/:conversationId
   * Lấy danh sách tag (full info) của 1 conversation.
   */
  @Get('by-conversation/:conversationId')
  getConversationTags(
    @CurrentUser('tenantId') tenantId: string,
    @Param('conversationId') conversationId: string,
  ) {
    return this.tagAssignService.getConversationTags(tenantId, conversationId);
  }

  /**
   * GET /tags/by-customer/:customerId
   */
  @Get('by-customer/:customerId')
  getCustomerTags(
    @CurrentUser('tenantId') tenantId: string,
    @Param('customerId') customerId: string,
  ) {
    return this.tagAssignService.getCustomerTags(tenantId, customerId);
  }

  /**
   * POST /tags/seed-defaults
   * Force seed 7 tag mặc định cho tenant (idempotent).
   * Hữu ích khi tenant cũ chưa có system tags sau migration.
   */
  @Post('seed-defaults')
  @HttpCode(HttpStatus.OK)
  async seedDefaults(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
  ) {
    const count = await this.tagService.seedDefaults(tenantId, userId);
    return { seeded: count };
  }
}