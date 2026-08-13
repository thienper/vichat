import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { TagGroupService } from './tag-group.service';
import { CreateTagGroupDto } from './dto/create-tag-group.dto';
import { UpdateTagGroupDto } from './dto/update-tag-group.dto';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';

/**
 * TagGroup Management — Visual grouping cho Tag.
 *
 * Routes:
 *   GET    /tag-groups              - list
 *   POST   /tag-groups              - create
 *   GET    /tag-groups/:id          - detail
 *   PATCH  /tag-groups/:id          - update
 *   DELETE /tag-groups/:id          - delete (chỉ khi không chứa tag nào)
 */
@Controller('tag-groups')
export class TagGroupController {
  constructor(private readonly tagGroupService: TagGroupService) {}

  @Get()
  findAll(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
  ) {
    return this.tagGroupService.findAll(tenantId, {
      id: userId,
      tenantId,
      role,
    });
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser('tenantId') tenantId: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
    @Body() dto: CreateTagGroupDto,
  ) {
    return this.tagGroupService.create(
      tenantId,
      userId,
      dto,
      { id: userId, tenantId, role },
    );
  }

  @Get(':id')
  findOne(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
  ) {
    return this.tagGroupService.findOne(tenantId, Number(id), {
      id: userId,
      tenantId,
      role,
    });
  }

  @Patch(':id')
  update(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
    @Body() dto: UpdateTagGroupDto,
  ) {
    return this.tagGroupService.update(tenantId, Number(id), dto, {
      id: userId,
      tenantId,
      role,
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(
    @CurrentUser('tenantId') tenantId: string,
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('role') role: string,
  ) {
    return this.tagGroupService.remove(tenantId, Number(id), {
      id: userId,
      tenantId,
      role,
    });
  }
}