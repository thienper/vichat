import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { SuperAdminGuard } from '../../../shared/guards/super-admin.guard';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator';
import { AdminBlogService } from './admin-blog.service';
import { CreateBlogDto } from './dto/create-blog.dto';
import { UpdateBlogDto, UpdateBlogStatusDto } from './dto/update-blog.dto';
import { QueryBlogDto } from './dto/query-blog.dto';

interface UploadedFilePayload {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size?: number;
}

@Controller('admin/blogs')
@UseGuards(SuperAdminGuard)
export class AdminBlogController {
  constructor(private readonly blogService: AdminBlogService) {}

  @Get()
  async listBlogs(@Query() query: QueryBlogDto) {
    return this.blogService.listBlogs(query);
  }

  @Get('stats')
  async getBlogStats() {
    return this.blogService.getBlogStats();
  }

  @Get(':id')
  async getBlog(@Param('id') id: string) {
    return this.blogService.getBlog(id);
  }

  @Post()
  async createBlog(
    @Body() dto: CreateBlogDto,
    @CurrentUser() admin: { id: string; email?: string },
  ) {
    return this.blogService.createBlog(dto, admin?.id, admin?.email);
  }

  @Patch(':id')
  async updateBlog(
    @Param('id') id: string,
    @Body() dto: UpdateBlogDto,
    @CurrentUser() admin: { id: string; email?: string },
  ) {
    return this.blogService.updateBlog(id, dto, admin?.id, admin?.email);
  }

  @Patch(':id/status')
  async updateBlogStatus(
    @Param('id') id: string,
    @Body() dto: UpdateBlogStatusDto,
    @CurrentUser() admin: { id: string; email?: string },
  ) {
    return this.blogService.updateStatus(id, dto.status, admin?.id, admin?.email);
  }

  @Delete(':id')
  async deleteBlog(
    @Param('id') id: string,
    @CurrentUser() admin: { id: string; email?: string },
  ) {
    return this.blogService.deleteBlog(id, admin?.id, admin?.email);
  }

  @Post('upload-thumbnail')
  @UseInterceptors(FileInterceptor('file'))
  async uploadThumbnail(@UploadedFile() file: UploadedFilePayload) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file ảnh thumbnail để tải lên');
    }
    return this.blogService.uploadBlogImage(
      file.buffer,
      file.originalname,
      file.mimetype,
      'thumbnails',
    );
  }

  @Post('upload-content-image')
  @UseInterceptors(FileInterceptor('file'))
  async uploadContentImage(@UploadedFile() file: UploadedFilePayload) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file ảnh để tải lên');
    }
    return this.blogService.uploadBlogImage(
      file.buffer,
      file.originalname,
      file.mimetype,
      'content',
    );
  }
}
