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
    this.publicUrl = this.configService.get<string>('R2_PUBLIC_URL', '');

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

    this.logger.log(`Cloudflare R2 Storage initialized for bucket: ${this.bucketName}`);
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

      const url = this.publicUrl ? `${this.publicUrl}/${key}` : `${this.bucketName}/${key}`;
      this.logger.log(`Uploaded file to R2: ${key}`);
      return url;
    } catch (error) {
      this.logger.error(`R2 Upload Error for ${key}:`, error);
      throw error;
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
