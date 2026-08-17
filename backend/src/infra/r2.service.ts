import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

@Injectable()
export class R2Service {
  private readonly logger = new Logger(R2Service.name);
  private s3Client: S3Client;
  private bucketName: string;
  private publicUrl: string;

  constructor(private readonly configService: ConfigService) {
    // P0 Security fix: Bỏ hardcoded fallback. Cùng pattern với JWT_SECRET batch
    // trước (xem memory `security-fixes-batch-2026-08`). Production phải set env
    // qua deployment secret manager — KHÔNG commit vào git.
    const accountId = this.configService.get<string>('R2_ACCOUNT_ID');
    const accessKeyId = this.configService.get<string>('R2_ACCESS_KEY_ID');
    const secretAccessKey = this.configService.get<string>('R2_SECRET_ACCESS_KEY');
    const bucketName = this.configService.get<string>('R2_BUCKET');

    if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) {
      throw new Error(
        'R2 credentials missing. Required env: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, ' +
          'R2_SECRET_ACCESS_KEY, R2_BUCKET. Rotate keys via Cloudflare dashboard ' +
          'if previously committed to git.',
      );
    }
    this.bucketName = bucketName;

    const port = process.env.PORT || 3001;
    const backendProxyUrl = process.env.BACKEND_URL ? `${process.env.BACKEND_URL}/inbox/media` : `http://localhost:${port}/api/v1/inbox/media`;

    const customPublicUrl = this.configService.get<string>('R2_PUBLIC_URL', '');
    this.publicUrl = customPublicUrl || backendProxyUrl;

    const endpoint = this.configService.get<string>(
      'R2_ENDPOINT',
      `https://${accountId}.r2.cloudflarestorage.com`,
    );

    this.s3Client = new S3Client({
      region: 'auto',
      endpoint: endpoint,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });

    this.logger.log(`Cloudflare R2 Storage initialized. Active Public CDN URL: ${this.publicUrl}`);
  }

  /**
   * Upload file buffer to Cloudflare R2 và trả về URL Online công khai
   *
   * @param key — R2 object key (vd `inbox/abc.png`). Caller chịu trách nhiệm
   *              truyền key ổn định khi muốn dedup.
   */
  async uploadFile(key: string, fileBuffer: Buffer, mimeType: string): Promise<string> {
    try {
      await this.s3Client.send(
        new PutObjectCommand({
          Bucket: this.bucketName,
          Key: key,
          Body: fileBuffer,
          ContentType: mimeType,
        }),
      );

      const mediaUrl = `${this.publicUrl}/${key}`;
      this.logger.log(`Uploaded file to Cloudflare R2: ${key} -> ${mediaUrl}`);
      return mediaUrl;
    } catch (error) {
      this.logger.error(`R2 Upload Error for ${key}:`, error);
      throw error;
    }
  }

  /**
   * Tải file từ R2 về dưới dạng Buffer & ContentType (Sử dụng AccessKey xác thực S3)
   */
  async getFile(key: string): Promise<{ buffer: Buffer; contentType: string } | null> {
    try {
      const res = await this.s3Client.send(
        new GetObjectCommand({
          Bucket: this.bucketName,
          Key: key,
        }),
      );

      if (!res.Body) return null;
      const streamToBuffer = async (stream: any): Promise<Buffer> => {
        const chunks: any[] = [];
        for await (const chunk of stream) {
          chunks.push(chunk);
        }
        return Buffer.concat(chunks);
      };

      const buffer = await streamToBuffer(res.Body);
      // P3 fix: Default sang `application/octet-stream` thay vì `image/jpeg` để
      // browser tự sniff đúng MIME cho non-image (PDF, ZIP, video). Trước đây
      // nếu upload không set ContentType, mọi file đều bị serve như JPEG → bug.
      let contentType = res.ContentType;
      if (!contentType || contentType === 'application/octet-stream') {
        contentType = 'application/octet-stream';
        this.logger.warn(`R2 getFile(${key}): ContentType missing — serving as octet-stream.`);
      }
      return { buffer, contentType };
    } catch (err: any) {
      if (err.name === 'NoSuchKey' || err?.$metadata?.httpStatusCode === 404) {
        this.logger.warn(`R2 File not found (404): ${key}`);
      } else {
        this.logger.error(`R2 GetFile Error for ${key}:`, err);
      }
      return null;
    }
  }

  /**
   * Delete file from Cloudflare R2
   */
  async deleteFile(key: string): Promise<boolean> {
    try {
      await this.s3Client.send(
        new DeleteObjectCommand({
          Bucket: this.bucketName,
          Key: key,
        }),
      );
      this.logger.log(`Deleted file from R2: ${key}`);
      return true;
    } catch (error) {
      this.logger.error(`R2 Delete Error for ${key}:`, error);
      return false;
    }
  }

  /** Public CDN URL prefix để các nơi khác build key thành URL đầy đủ */
  getPublicUrl(): string {
    return this.publicUrl;
  }

  /** Bucket name — cần cho các module khác (vd cleanup, migration) */
  getBucketName(): string {
    return this.bucketName;
  }
}
