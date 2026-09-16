import { IsUUID } from 'class-validator';

export class RevokeSessionParamsDto {
  @IsUUID('4', { message: 'Mã phiên đăng nhập không hợp lệ' })
  sessionId!: string;
}
