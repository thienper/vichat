import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ScheduledMessageService } from './scheduled-message.service';

@Injectable()
export class ScheduledMessageCron {
  private readonly logger = new Logger(ScheduledMessageCron.name);

  constructor(private readonly scheduledMessageService: ScheduledMessageService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleScheduledMessages(): Promise<void> {
    try {
      const count = await this.scheduledMessageService.processDueMessages();
      if (count > 0) {
        this.logger.log(`Cron execution completed: sent ${count} scheduled messages.`);
      }
    } catch (error: any) {
      this.logger.error(`Error in ScheduledMessageCron: ${error?.message}`, error?.stack);
    }
  }
}
