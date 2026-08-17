// DEPRECATED — Empty placeholder.
//
// Webhook logic is NOT in this module. See:
//   - Facebook:  src/modules/channel/fb-bridge/fb-bridge.controller.ts
//               route `ALL /channels/fb-bridge/callback` handles hub verification,
//               OAuth redirect, and incoming webhook POSTs.
//   - Telegram:  src/modules/channel/channel-listener.service.ts (long-poll via GramJS)
//   - Zalo:      src/modules/channel/channel-listener.service.ts (WebSocket via zca-js)
//
// This module is intentionally not imported in app.module.ts. The files are kept
// only to make the absence explicit during local navigation. Safe to delete
// (rm -rf src/modules/webhook) in a follow-up cleanup commit.
import { Module } from '@nestjs/common';

@Module({})
export class WebhookModule {}
