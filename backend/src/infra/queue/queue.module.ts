import { Module, Global, DynamicModule, Inject, Logger } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule, InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import {
  WEBHOOK_INGEST_QUEUE,
  OUTBOUND_SEND_QUEUE,
  MESSAGE_TRANSLATION_QUEUE,
  DEFAULT_JOB_OPTIONS,
} from './queue.constants';

/**
 * QueueModule.
 *
 * Cấu hình BullMQ với Redis dùng chung (REDIS_URL env). Cho phép:
 * - Wire queues: webhook-ingest, outbound-send, message-translation.
 * - Export Queue tokens để các module khác inject.
 *
 * Feature flag `BULLMQ_ENABLED` (default true) là "soft kill switch":
 * - Khi false: Redis connect với `lazyConnect: true` (không connect cho đến khi
 *   cần). Queues vẫn được register nhưng workers idle (không ai enqueue).
 * - Caller PHẢI check `BULLMQ_ENABLED` qua ConfigService trước khi gọi `queue.add()`
 *   — nếu không sẽ silently enqueue vào queue đang không được consume.
 * - Để "hard kill" hoàn toàn (không wire queue + workers): skip import QueueModule
 *   trong AppModule khi BULLMQ_ENABLED=false. Hiện tại chưa làm (giữ wiring cho đơn giản).
 */
@Global()
@Module({})
export class QueueModule {
  private static readonly logger = new Logger(QueueModule.name);

  /**
   * forRootAsync — đọc REDIS_URL + BULLMQ_ENABLED từ env. Trả về DynamicModule
   * để NestJS biết providers và exports.
   */
  static forRootAsync(): DynamicModule {
    return {
      module: QueueModule,
      imports: [
        BullModule.forRootAsync({
          imports: [ConfigModule],
          inject: [ConfigService],
          useFactory: (config: ConfigService) => {
            const bullmqEnabled = config.get<string>('BULLMQ_ENABLED', 'true') === 'true';
            if (!bullmqEnabled) {
              QueueModule.logger.warn(
                'BULLMQ_ENABLED=false — Redis lazy-connect, queues không active. ' +
                'Caller phải check flag và dùng legacy inline path.',
              );
              // lazyConnect: true → không connect cho đến khi gọi .add(). Caller vẫn
              // inject được Queue object (truthy) nhưng không nên dùng khi flag off.
              return { redis: { lazyConnect: true } };
            }

            const redisUrl = config.get<string>('REDIS_URL');
            if (!redisUrl) {
              throw new Error(
                'REDIS_URL is required for BullMQ. Set it in environment variables before starting the server.',
              );
            }

            return {
              redis: redisUrl,
              defaultJobOptions: DEFAULT_JOB_OPTIONS,
            };
          },
        }),
        BullModule.registerQueue(
          { name: WEBHOOK_INGEST_QUEUE },
          { name: OUTBOUND_SEND_QUEUE },
          { name: MESSAGE_TRANSLATION_QUEUE },
        ),
      ],
      exports: [BullModule],
    };
  }
}

/**
 * Re-export queue tokens để các module khác inject qua DI mà không cần import @nestjs/bull.
 * Dùng: constructor(@InjectQueue(WEBHOOK_INGEST_QUEUE) private queue: Queue) {...}
 */
export { WEBHOOK_INGEST_QUEUE, OUTBOUND_SEND_QUEUE, MESSAGE_TRANSLATION_QUEUE };
export { InjectQueue };
export type { Queue };