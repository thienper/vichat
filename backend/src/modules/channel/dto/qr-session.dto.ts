import { IsString, IsNotEmpty, IsEnum, IsOptional } from 'class-validator';

export enum QrSessionStatus {
  INITIALIZING = 'initializing',
  WAITING_SCAN = 'waiting_scan',
  SCANNED = 'scanned',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  EXPIRED = 'expired',
  DECLINED = 'declined',
  FAILED = 'failed',
}

export class InitQrSessionResponseDto {
  @IsString()
  @IsNotEmpty()
  sessionId: string;

  @IsString()
  @IsNotEmpty()
  qrCode: string; // Base64 Data URL

  @IsEnum(QrSessionStatus)
  status: QrSessionStatus;

  @IsOptional()
  expiresIn?: number;
}

export class QrSessionStatusResponseDto {
  @IsString()
  @IsNotEmpty()
  sessionId: string;

  @IsEnum(QrSessionStatus)
  status: QrSessionStatus;

  @IsOptional()
  @IsString()
  qrCode?: string;

  @IsOptional()
  channel?: any;

  @IsOptional()
  @IsString()
  message?: string;
}
