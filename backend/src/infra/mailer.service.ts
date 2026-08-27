import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);
  private transporter: nodemailer.Transporter;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('SMTP_HOST', 'smtp.gmail.com');
    const port = this.configService.get<number>('SMTP_PORT', 587);
    const user = this.configService.get<string>('SMTP_USER', 'nghiemchithien471@gmail.com');
    const pass = this.configService.get<string>('SMTP_PASS', 'nszvmwdxzlzccdpk');

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: false, // true for 465, false for other ports
      auth: {
        user,
        pass,
      },
      tls: {
        rejectUnauthorized: false,
      },
    });
  }

  /**
   * Send 6-digit OTP verification email via Gmail SMTP
   */
  async sendOtpEmail(toEmail: string, otpCode: string, name: string): Promise<boolean> {
    const from = this.configService.get<string>('SMTP_FROM', 'nghiemchithien471@gmail.com');

    const htmlContent = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0;">
        <div style="text-align: center; padding-bottom: 20px; border-b: 1px solid #f1f5f9;">
          <h1 style="color: #086AD8; margin: 0; font-size: 28px; font-weight: 800; tracking-tight: -0.5px;">ViChat</h1>
          <p style="color: #64748b; font-size: 13px; margin-top: 4px; font-weight: 600;">Nền Tảng SaaS Chăm Sóc Khách Hàng Đa Kênh & Trợ Lý AI</p>
        </div>

        <div style="padding: 24px 0;">
          <h2 style="color: #0f172a; font-size: 18px; margin-bottom: 12px;">Xác thực tài khoản đăng ký</h2>
          <p style="color: #334155; font-size: 14px; line-height: 1.6;">Xin chào <strong>${name}</strong>,</p>
          <p style="color: #334155; font-size: 14px; line-height: 1.6;">Cảm ơn bạn đã đăng ký sử dụng nền tảng ViChat. Dưới đây là mã OTP xác thực email của bạn:</p>

          <div style="text-align: center; margin: 28px 0;">
            <span style="display: inline-block; font-size: 32px; font-weight: 800; color: #086AD8; letter-spacing: 8px; background-color: #EBF3FE; padding: 16px 32px; border-radius: 12px; border: 2px dashed #6AABF7;">
              ${otpCode}
            </span>
          </div>

          <p style="color: #64748b; font-size: 13px; line-height: 1.5;">Mã xác thực này sẽ hết hạn trong vòng <strong>10 phút</strong>. Vui lòng không chia sẻ mã này cho bất kỳ ai.</p>
        </div>

        <div style="text-align: center; padding-top: 20px; border-top: 1px solid #f1f5f9; color: #94a3b8; font-size: 12px;">
          <p style="margin: 0;">© 2026 ViChat SaaS Platform. All rights reserved.</p>
        </div>
      </div>
    `;

    try {
      const info = await this.transporter.sendMail({
        from: `"ViChat Admin" <${from}>`,
        to: toEmail,
        subject: `[ViChat] Mã OTP xác thực tài khoản: ${otpCode}`,
        html: htmlContent,
      });

      this.logger.log(`SMTP Verification Email sent to ${toEmail} (Message ID: ${info.messageId})`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send SMTP email to ${toEmail}:`, error);
      return false;
    }
  }

  /**
   * Send 6-digit OTP for Forgot Password reset via Gmail SMTP
   */
  async sendForgotPasswordOtpEmail(toEmail: string, otpCode: string, name: string): Promise<boolean> {
    const from = this.configService.get<string>('SMTP_FROM', 'nghiemchithien471@gmail.com');

    const htmlContent = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0;">
        <div style="text-align: center; padding-bottom: 20px; border-b: 1px solid #f1f5f9;">
          <h1 style="color: #086AD8; margin: 0; font-size: 28px; font-weight: 800;">ViChat</h1>
          <p style="color: #64748b; font-size: 13px; margin-top: 4px; font-weight: 600;">Khôi phục mật khẩu tài khoản</p>
        </div>

        <div style="padding: 24px 0;">
          <h2 style="color: #0f172a; font-size: 18px; margin-bottom: 12px;">Yêu cầu đặt lại mật khẩu</h2>
          <p style="color: #334155; font-size: 14px; line-height: 1.6;">Xin chào <strong>${name}</strong>,</p>
          <p style="color: #334155; font-size: 14px; line-height: 1.6;">Hệ thống nhận được yêu cầu đặt lại mật khẩu cho tài khoản ViChat của bạn. Mã OTP khôi phục mật khẩu là:</p>

          <div style="text-align: center; margin: 28px 0;">
            <span style="display: inline-block; font-size: 32px; font-weight: 800; color: #dc2626; letter-spacing: 8px; background-color: #fef2f2; padding: 16px 32px; border-radius: 12px; border: 2px dashed #fca5a5;">
              ${otpCode}
            </span>
          </div>

          <p style="color: #64748b; font-size: 13px; line-height: 1.5;">Mã xác thực này có hiệu lực trong <strong>10 phút</strong>. Nếu bạn không yêu cầu đổi mật khẩu, vui lòng bỏ qua email này.</p>
        </div>

        <div style="text-align: center; padding-top: 20px; border-top: 1px solid #f1f5f9; color: #94a3b8; font-size: 12px;">
          <p style="margin: 0;">© 2026 ViChat SaaS Platform. All rights reserved.</p>
        </div>
      </div>
    `;

    try {
      const info = await this.transporter.sendMail({
        from: `"ViChat Security" <${from}>`,
        to: toEmail,
        subject: `[ViChat] Mã OTP khôi phục mật khẩu: ${otpCode}`,
        html: htmlContent,
      });

      this.logger.log(`SMTP Forgot Password OTP sent to ${toEmail} (Message ID: ${info.messageId})`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send SMTP forgot password email to ${toEmail}:`, error);
      return false;
    }
  }

  /**
   * Send custom HTML email (campaigns, announcements, alerts)
   */
  async sendCustomEmail(
    toEmail: string,
    subject: string,
    htmlContent: string,
    senderName = 'ViChat System',
  ): Promise<boolean> {
    const from = this.configService.get<string>('SMTP_FROM', 'nghiemchithien471@gmail.com');

    try {
      const info = await this.transporter.sendMail({
        from: `"${senderName}" <${from}>`,
        to: toEmail,
        subject,
        html: htmlContent,
      });

      this.logger.log(`SMTP Campaign Email sent to ${toEmail} (Message ID: ${info.messageId})`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send SMTP campaign email to ${toEmail}:`, error);
      return false;
    }
  }
}

