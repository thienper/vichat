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
    const accountId = this.configService.get<string>('R2_ACCOUNT_ID', '9953582c32dc7d079cd8dae26a4d60be');
    const accessKeyId = this.configService.get<string>('R2_ACCESS_KEY_ID', 'f6e7e7fce7e747ee24ff0b4c3dbce00e');
    const secretAccessKey = this.configService.get<string>('R2_SECRET_ACCESS_KEY', 'd62e28be1c5c39f3660d35807a4ffc58e2ba32023fe1048bd4f9967ad3fe54f5');
    this.bucketName = this.configService.get<string>('R2_BUCKET', 'aifa-uploads');

    const port = process.env.PORT || 3001;
    const backendProxyUrl = process.env.BACKEND_URL ? `${process.env.BACKEND_URL}/inbox/media` : `http://localhost:${port}/api/v1/inbox/media`;

    const customPublicUrl = this.configService.get<string>('R2_PUBLIC_URL', '');
    // Nếu có R2_PUBLIC_URL tùy chỉnh hợp lệ thì dùng, nếu không sẽ dùng Proxy Backend đã xác thực S3
    this.publicUrl = (customPublicUrl && customPublicUrl !== 'https://pub-9953582c32dc7d079cd8dae26a4d60be.r2.dev')
      ? customPublicUrl
      : backendProxyUrl;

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

    this.logger.log(`Cloudflare R2 Storage initialized. Active Media Stream URL: ${this.publicUrl}`);
  }

  /**
   * Upload file buffer to Cloudflare R2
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
      const contentType = res.ContentType || 'image/jpeg';
      return { buffer, contentType };
    } catch (err) {
      this.logger.error(`R2 GetFile Error for ${key}:`, err);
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
}
