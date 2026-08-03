import { Controller, Post, Body } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(@Body() body: { usernameOrEmail?: string; username?: string; password: string }) {
    const input = body.usernameOrEmail || body.username || '';
    return this.authService.login(input, body.password);
  }

  @Post('register-otp')
  async sendRegisterOtp(
    @Body()
    body: {
      email: string;
      phone: string;
      fullName: string;
      companyName: string;
      password: string;
    },
  ) {
    return this.authService.sendRegisterOtp(body);
  }

  @Post('verify-otp')
  async verifyOtp(@Body() body: { email: string; otp: string }) {
    return this.authService.verifyOtpAndRegister(body.email, body.otp);
  }
}
