import { Module } from '@nestjs/common';
import { TagController } from './tag.controller';
import { TagGroupController } from './tag-group.controller';
import { TagService } from './tag.service';
import { TagGroupService } from './tag-group.service';
import { TagAssignService } from './tag-assign.service';
import { TagPolicy } from './tag.policy';
import { PrismaService } from '../../infra/prisma.service';

/**
 * Tag Module — Production
 *
 * Bao gồm:
 *   - Tag CRUD (CRUD + archive/restore)
 *   - TagGroup CRUD (visual grouping)
 *   - TagAssign (apply tag cho Conversation & Customer, sync cache columns)
 *   - TagPolicy (RBAC centralization)
 *
 * Exports:
 *   - TagService: cho các module khác dùng (vd: tenant onboarding, AI auto-tag)
 *   - TagAssignService: cho inbox/customer module consume
 *   - TagGroupService: cho UI admin
 */
@Module({
  controllers: [TagController, TagGroupController],
  providers: [
    TagService,
    TagGroupService,
    TagAssignService,
    TagPolicy,
    PrismaService,
  ],
  exports: [TagService, TagAssignService, TagGroupService, TagPolicy],
})
export class TagModule {}