import {
  Controller,
  Post,
  Body,
  Param,
  Req,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { Request } from 'express';
import { TranslationService } from './translation.service';
import { CreateTranslationJobsDto } from './dto/create-translation-jobs.dto';
import { PreviewTranslationDto } from './dto/preview-translation.dto';
import { CreateTranslationJobsResponseDto } from './dto/translation-response.dto';
import { StaffService } from '../staff/staff.service';

@Controller('inbox')
export class TranslationController {
  constructor(
    private readonly translationService: TranslationService,
    @Inject(forwardRef(() => StaffService))
    private readonly staffService: StaffService,
  ) {}

  private async getTenantId(req: Request): Promise<string> {
    const user = (req as any).user;
    if (user?.tenantId) return user.tenantId;

    const authHeader = req.headers?.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.substring(7);
        const parts = token.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
          if (payload?.tenantId) return payload.tenantId;
        }
      } catch {
        // Fall through
      }
    }

    throw new UnauthorizedException(
      'Không thể xác định tenant. Vui lòng đăng nhập lại hoặc kiểm tra token.',
    );
  }

  private getActor(req: Request) {
    const user = (req as any).user;
    if (!user?.id || !user?.tenantId || !user?.role) return null;
    return {
      id: user.id as string,
      tenantId: user.tenantId as string,
      role: user.role as 'orgadmin' | 'manager' | 'staff',
    };
  }

  private async getAccessibleChannelIds(req: Request) {
    const actor = this.getActor(req);
    if (!actor) return null;
    return this.staffService.getAccessibleChannelIds(actor);
  }

  /**
   * POST /api/v1/inbox/conversations/:conversationId/translation-jobs
   * Tạo batch translation jobs cho các tin nhắn trong viewport
   */
  @Post('conversations/:conversationId/translation-jobs')
  @HttpCode(HttpStatus.OK)
  async createTranslationJobs(
    @Req() req: Request,
    @Param('conversationId') conversationId: string,
    @Body() dto: CreateTranslationJobsDto,
  ): Promise<CreateTranslationJobsResponseDto> {
    const tenantId = await this.getTenantId(req);
    const accessibleChannelIds = await this.getAccessibleChannelIds(req);
    return this.translationService.createTranslationJobs(
      tenantId,
      conversationId,
      dto,
      this.getActor(req) ?? undefined,
      accessibleChannelIds ?? undefined,
    );
  }

  /**
   * POST /api/v1/inbox/translation/preview
   * Xem trước bản dịch cho tin outbound đang soạn thảo
   */
  @Post('translation/preview')
  @HttpCode(HttpStatus.OK)
  async previewTranslation(
    @Body() dto: PreviewTranslationDto,
  ): Promise<{ translatedText: string; detectedSourceLanguage?: string }> {
    return this.translationService.previewTranslation(dto);
  }
}
