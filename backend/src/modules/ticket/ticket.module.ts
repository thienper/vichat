import { Module, forwardRef } from '@nestjs/common';
import { TicketController } from './ticket.controller';
import { TicketService } from './ticket.service';
import { PrismaService } from '../../infra/prisma.service';
import { InboxModule } from '../inbox/inbox.module';

@Module({
  imports: [forwardRef(() => InboxModule)],
  controllers: [TicketController],
  providers: [TicketService, PrismaService],
  exports: [TicketService],
})
export class TicketModule {}
