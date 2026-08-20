import { IsNumber, IsString, IsOptional } from 'class-validator';

/**
 * Payload gửi từ Sepay webhook khi có giao dịch ngân hàng.
 * Docs: https://developer.sepay.vn/vi/sepay-webhooks
 */
export class SepayWebhookDto {
  @IsNumber()
  id: number; // ID giao dịch Sepay

  @IsString()
  gateway: string; // Tên ngân hàng (MBBank, ACB...)

  @IsString()
  transactionDate: string; // Ngày giao dịch

  @IsString()
  accountNumber: string; // Số tài khoản nhận

  @IsString()
  @IsOptional()
  code: string; // Mã thanh toán Sepay parse từ content

  @IsString()
  content: string; // Nội dung chuyển khoản (chứa orderCode)

  @IsString()
  transferType: string; // "in" hoặc "out"

  @IsNumber()
  transferAmount: number; // Số tiền

  @IsNumber()
  accumulated: number; // Số dư tích lũy

  @IsString()
  @IsOptional()
  subAccount: string; // Tài khoản phụ

  @IsString()
  referenceCode: string; // Mã tham chiếu ngân hàng

  @IsString()
  @IsOptional()
  description: string; // Mô tả giao dịch
}
