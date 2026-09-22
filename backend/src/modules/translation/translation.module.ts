import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bull';
import {
  MESSAGE_TRANSLATION_QUEUE,
  OUTBOUND_SEND_QUEUE,
} from '../../infra/queue/queue.constants';
import { TranslationController } from './translation.controller';
import { TranslationService } from './translation.service';
import { TranslationProcessor } from './translation.processor';
import { DeepLTranslationProvider } from './deepl-translation.provider';
import { StaffModule } from '../staff/staff.module';
import { InboxModule } from '../inbox/inbox.module';

@Module({
  imports: [
    ConfigModule,
    forwardRef(() => StaffModule),
    forwardRef(() => InboxModule),
    BullModule.registerQueue(
      { name: MESSAGE_TRANSLATION_QUEUE },
      { name: OUTBOUND_SEND_QUEUE },
    ),
  ],
  controllers: [TranslationController],
  providers: [
    DeepLTranslationProvider,
    TranslationService,
    TranslationProcessor,
  ],
  exports: [TranslationService, DeepLTranslationProvider],
})
export class TranslationModule {}
