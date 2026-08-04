import { Global, Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule } from '@nestjs/config';
import { JwtStrategy } from './strategies/jwt.strategy';

/**
 * Registers the JWT passport strategy globally so any controller can opt into
 * `@UseGuards(JwtAuthGuard)` without per-module wiring.
 */
@Global()
@Module({
  imports: [PassportModule, ConfigModule],
  providers: [JwtStrategy],
  exports: [PassportModule],
})
export class SharedModule {}
