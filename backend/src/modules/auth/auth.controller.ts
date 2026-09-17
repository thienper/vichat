import {
  Controller,
  Post,
  Body,
  Res,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { REFRESH_TOKEN_TTL_MS } from '../../shared/utils/refresh-token.util';
import { LoginDto } from './dto/login.dto';
import { RegisterOtpDto } from './dto/register-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/forgot-password.dto';
import { Public } from '../../shared/decorators/public.decorator';

const REFRESH_COOKIE = 'refresh_token';

const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/api/v1/auth',
  maxAge: REFRESH_TOKEN_TTL_MS,
};

function readRefreshCookie(req: Request): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === REFRESH_COOKIE) return decodeURIComponent(v.join('='));
  }
  return undefined;
}

function clientMeta(req: Request) {
  const forwarded = req.headers['x-forwarded-for'];
  return {
    userAgent: req.headers['user-agent'],
    ip: (typeof forwarded === 'string' ? forwarded : undefined)
      ?.split(',')[0]
      ?.trim() || req.ip,
  };
}

/**
 * Auth endpoints: login, two-step OTP registration flow, forgot & reset password.
 * All public — refresh uses the HttpOnly cookie.
 */
@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(
    @Body() body: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, refreshToken, user } = await this.authService.login(
      body.usernameOrEmail,
      body.password,
      clientMeta(req),
    );
    res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions);
    return { success: true, accessToken, user };
  }

  @Post('register-otp')
  async sendRegisterOtp(@Body() body: RegisterOtpDto) {
    return this.authService.sendRegisterOtp(body);
  }

  @Post('verify-otp')
  async verifyOtp(
    @Body() body: VerifyOtpDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, refreshToken, user } =
      await this.authService.verifyOtpAndRegister(
        body.email,
        body.otp,
        clientMeta(req),
      );
    res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions);
    return { success: true, accessToken, user };
  }

  @Post('forgot-password-otp')
  async sendForgotPasswordOtp(@Body() body: ForgotPasswordDto) {
    return this.authService.sendForgotPasswordOtp(body.email);
  }

  @Post('reset-password')
  async resetPassword(@Body() body: ResetPasswordDto) {
    return this.authService.resetPassword(body);
  }

  @Post('refresh')
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    try {
      const { accessToken, refreshToken, user } = await this.authService.refresh(
        readRefreshCookie(req),
        clientMeta(req),
      );
      res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions);
      return { success: true, accessToken, user };
    } catch (err) {
      // On any refresh failure, clear the cookie so the client re-logs in.
      res.clearCookie(REFRESH_COOKIE, { path: '/api/v1/auth' });
      throw err;
    }
  }

  @Post('logout')
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logout(readRefreshCookie(req));
    res.clearCookie(REFRESH_COOKIE, { path: '/api/v1/auth' });
    return { success: true };
  }
}
