import { Module } from '@nestjs/common';
import { ChannelController } from './channel.controller';
import { ChannelService } from './channel.service';
import { ZaloBridgeService } from './zalo-bridge/zalo-bridge.service';
import { TelegramBridgeService } from './telegram-bridge/telegram-bridge.service';
import { PrismaService } from '../../infra/prisma.service';

/**
 * Quản lý kênh chat (Zalo, Telegram, Facebook)
 */
@Module({
  controllers: [ChannelController],
  providers: [ChannelService, ZaloBridgeService, TelegramBridgeService, PrismaService],
  exports: [ChannelService, ZaloBridgeService, TelegramBridgeService],
})
export class ChannelModule {}
