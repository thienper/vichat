import { Module, forwardRef } from '@nestjs/common';
import { TicketController } from './ticket.controller';
import { TicketService } from './ticket.service';
import { InboxModule } from '../inbox/inbox.module';

@Module({
  imports: [forwardRef(() => InboxModule)],
  controllers: [TicketController],
  providers: [TicketService],
  exports: [TicketService],
})
export class TicketModule {}
