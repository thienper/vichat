# Message Pipeline Production Architecture — VieChat

> **Phân tích & đề xuất kiến trúc production-grade cho hệ thống multi-platform messaging chatbot (Facebook / Instagram / Zalo / Telegram)**
>
> **Bao gồm cả 2 chiều:** Inbound (webhook + WebSocket receive) **và** Outbound (admin reply, AI auto-reply, broadcast, scheduled message, follow-up, business hours auto-reply).

**Ngày tạo:** 2026-09-17
**Phạm vi:** Backend NestJS 10 + Prisma 5.22 + PostgreSQL + BullMQ (đã cài nhưng chưa wire) + Redis + Socket.IO
**Trạng thái:** Research + đề xuất (chưa implement)

---

## 1. Executive Summary

VieChat hiện tiếp nhận + gửi message qua **3 kênh**:

| Kênh | Inbound | Outbound |
|---|---|---|
| **Facebook** | HTTP webhook (Meta) | `graph.facebook.com/v20.0/me/messages` |
| **Instagram** | HTTP webhook (Meta, cùng hub) | `graph.instagram.com/v20.0/me/messages` |
| **Telegram** | WebSocket long-poll (GramJS) | `client.sendMessage/sendFile` qua GramJS |
| **Zalo** | WebSocket (zca-js) | `api.sendMessage()` qua zca-js |

### Điểm mạnh đã có (cả 2 chiều)

- ✅ **Ack-first** đúng pattern Stripe: FB controller trả `EVENT_RECEIVED` 200 ngay, xử lý async sau.
- ✅ **Idempotency 2 lớp inbound**: bảng `WebhookEvent` + 15s content-window echo cho outbound.
- ✅ **Race-safe** qua `@@unique` constraint trên `Customer`/`Conversation` + pattern catch `P2002` → re-findFirst.
- ✅ **Fail-fast timeouts** cho external API (2.5s Graph, 6s Telegram avatar, 10s Telegram media).
- ✅ **AI Rate Limiter 3 lớp** (per-conv 30s, per-channel 30/h, per-tenant 200/day).
- ✅ **Anti-ban rate limit** ở mức VieChat (`RateLimitService`): 500/day, work-hours gate, min 10s interval.

### Điểm nghẽn chính gây tải DB & lag

| # | Vấn đề | Severity | Chiều | Vị trí |
|---|---|---|---|---|
| **O1** | **Outbox pattern bị đảo ngược**: gọi platform API **TRƯỚC**, ghi DB **SAU**. Nếu platform fail → message "ma" trong DB mà khách không nhận. | 🔴 Cao | Outbound | `inbox.service.ts:610-668` |
| **O2** | **`bridge.sendMessage` là sync `await`** — block HTTP response tới **30s** (Telegram GramJS). Frontend chờ tới khi platform API trả lời. | 🔴 Cao | Outbound | `inbox.service.ts:610` + 4 bridge `sendMessage` |
| **O3** | **Không timeout cho fetch Graph API** — `node-fetch` mặc định không có AbortSignal. Request treo có thể giữ connection tới vài phút. | 🔴 Cao | Outbound | `fb-bridge.service.ts:418, 443, 459`; `ig-bridge.service.ts:454, 494` |
| **O4** | **Không retry** khi `bridge.sendMessage` fail. Một lần lỗi = mất message. | 🔴 Cao | Outbound | `inbox.service.ts:615-622` |
| **O5** | **Không xử lý 429 từ platform**. Bị ban tài khoản là chuyện sớm muộn. | 🔴 Cao | Outbound | `fb-bridge.service.ts:437-456`; `ig-bridge.service.ts:469-485` |
| **O6** | **Không có queue cho outbound** — `@nestjs/bull` đã cài nhưng 0 wire. | 🔴 Cao | Outbound | `backend/package.json` |
| **A1** | **AI LLM call là sync `fetch` không timeout** — Gemini Flash có thể latency 5-15s. Hold event loop cả pipeline. | 🔴 Cao | AI outbound | `gemini.provider.ts:84-91` |
| **A2** | **AI L2 auto-reply hold event loop 5-30s**: typing delay (2-5s) + sendMessage (1-30s) + product cards loop (×400ms). | 🔴 Cao | AI outbound | `inbox.service.ts:2346-2419` |
| **A3** | **AI debounce là in-memory `Map`** ở `inbox.service.ts:40-42` → restart = mất pending AI trigger. | 🔴 Cao | AI outbound | `inbox.service.ts:40-42` |
| **H1** | Mỗi inbound = 1 transaction 5 SQL + Graph API call tuần tự (timeout 2.5s). Burst 50 msg × 5 channels × 2.5s = **~10 phút serial**. | 🔴 Cao | Inbound | `fb-bridge.service.ts:483-651` |
| **H2** | `WebhookEvent` INSERT trước mỗi xử lý → ghi DB tăng gấp bội khi retry. Không có cron cleanup → table phình vô hạn. | 🔴 Cao | Inbound | `inbox.service.ts:714-747` |
| **H3** | Auto-assignment + SLA compute chạy trong transaction → giữ Prisma connection lâu. | 🔴 Cao | Inbound | `inbox.service.ts:839-1038` |
| **M1** | Không có HTTP rate limit cho `/channels/fb-bridge/callback` — Meta retry 5 lần + scanner abuse. | 🟠 Trung bình | Inbound | `fb-bridge.controller.ts` |
| **M2** | Telegram/Zalo WS không giới hạn concurrency. Burst 100 msg/s → 100 IIFE song song → cạn Prisma pool (default 10). | 🟠 Trung bình | Inbound | `telegram-listener.service.ts`, `zalo-listener.service.ts` |
| **M3** | **BullMQ đã cài nhưng 0 hits** trong codebase. Webhook chạy fire-and-forget inline → **server restart = mất message đang xử lý**. | 🟠 Trung bình | Cả hai | `backend/package.json` |
| **M4** | **Dedup bug**: code scope per-channel (`channelId:externalId`) nhưng unique constraint là `[platform, externalId]` → dedup **không hoạt động xuyên channel** cùng platform. | 🟠 Trung bình | Inbound | `inbox.service.ts:725` vs `schema.prisma:388-399` |
| **O7** | DB transaction chỉ gồm `message.create` + `conversation.update` (2 SQL) — nhẹ, NHƯNG vẫn chạy trong cùng tick event loop sau khi đã block chờ platform. | 🟠 Trung bình | Outbound | `inbox.service.ts:637-668` |
| **O8** | Không ghi `Message.status` để hiển thị lỗi lên UI — chỉ log warn. | 🟠 Trung bình | Outbound | `inbox.service.ts:617` |
| **O9** | `forwardMessage` vòng lặp `for...of conversations` gọi `await sendMessage` cho từng target — không `Promise.all` cho đồng thời. | 🟠 Trung bình | Outbound | `inbox.service.ts:2028-2039` |
| **O-BC1** | Broadcast xử lý 1000 recipients serial: 1000 × 5s = **~80 phút** để xong 1 campaign. | 🟠 Trung bình | Batch async | `broadcast.service.ts:268-390` |
| **O-S2** | Scheduled messages xử lý `take: 50` serial → 50 × 5s = 4 phút hold mỗi cron tick. | 🟠 Trung bình | Batch async | `scheduled-message.service.ts:188-258` |
| **OC1** | Không rate limit theo **platform** (FB 50 msg/s/page, Zalo quota riêng, Telegram 30 msg/s/global). | 🟠 Trung bình | Outbound | Nhiều bridge |
| **OC4** | Không circuit breaker — platform chết → toàn bộ webhook handler chết theo. | 🟠 Trung bình | Outbound | Nhiều bridge |
| **L1-L4** | Telegram outbound echo thiếu `tryReserveEventId`; channel.findMany không `select`; Zalo resolve customer không cache; Prisma transaction không timeout. | 🟡 Thấp | Cả hai | Nhiều file |

---

## 2. Kiến trúc hiện tại

### 2.1. Inbound Flow

```
┌─────────────────┐
│ Meta HTTP POST  │──► /channels/fb-bridge/callback
│  (≤ 5s timeout) │    │ (≤ 5ms)
└─────────────────┘    │
                       ├─► res.send('EVENT_RECEIVED') 200   ← Ack-first ✅
                       └─► handleIncomingWebhook() — async ─┐
                                                           ▼
┌─────────────────┐                              tryReserveEventId()        ← idempotency INSERT
│ GramJS WS event │──► TelegramListener ──┐
│ zca-js WS event │──► ZaloListener ──────┤
└─────────────────┘                       ▼
                                  channel.findFirst (liveness)
                                  customer.findFirst          ← DB read
                                  + Graph/getEntity/getUserInfo/downloadProfilePhoto ← network I/O
                                  + (nếu có media) downloadMedia → R2
                                              ▼
                                  inboxService.receiveInboundMessage()
                                              │
                                              ▼
                                  PRISMA $transaction (interactive):
                                    - customer.create/update (P2002 race-safe)
                                    - conversation.create/update
                                    - assignmentHistory.create (nếu auto-assign)
                                    - user.update (lastAutoAssignedAt)
                                    - message.create
                                              │
                                            ▼ COMMIT
                                  fire-and-forget:
                                    - WebSocket emit (new message, conversation updated)
                                    - maybeSendBusinessHoursAutoReply (BLOCKING!)
                                    - handleInboundAiDebounced (setTimeout 5s/15s hard cap)
                                    - notifyConversationAssigned
```

### 2.2. Outbound Flow

```
┌──────────────────────────────────────────────────────────────────────────┐
│                       OUTBOUND MESSAGE SOURCES                            │
├──────────────────────────────────────────────────────────────────────────┤
│  (1) Admin/Agent:                POST /inbox/messages/send ──┐            │
│                                  POST /inbox/messages/forward ┤            │
│  (2) AI Auto-Reply L2:           inbound → 5s debounce ───────┤            │
│                                  → triggerAiAssistant         │            │
│                                  → setTimeout(delayMs 2-5s) ──┤            │
│                                  → sendMessage                │            │
│  (3) Business Hours Auto-Reply:  inbound → await sendMsg ─────┤  BLOCKING  │
│  (4) Scheduled Messages:         cron EVERY_MINUTE ───────────┤            │
│  (5) Broadcast:                  cron EVERY_30s OR setImm ────┤            │
│  (6) Follow-Up:                  cron EVERY_5_MINUTES ────────┘            │
│                                  │                                        │
│                                  ▼                                        │
│                    ┌──────────────────────────┐                           │
│                    │  InboxService.sendMessage│                           │
│                    │  (inbox.service.ts:571)  │                           │
│                    └──────────┬───────────────┘                           │
│                               │                                          │
│                               ▼                                          │
│              prisma.conversation.findFirst()                             │
│              prisma.channel.findFirst()                                  │
│                               │                                          │
│                               ▼                                          │
│              bridgeRegistry.tryGet(platform)                             │
│                               │                                          │
│            ┌─────────┬────────┼────────┬──────────┐                      │
│            ▼         ▼        ▼        ▼          ▼                      │
│         FB-bridge  IG-bridge  Zalo    Telegram   (future)                 │
│         .send     .send      .send    .send                              │
│         (sync     (sync      (sync    (sync                              │
│         fetch)    fetch)     API      GramJS)                            │
│            │         │        │        │                                 │
│            └─────────┴────────┴────────┘                                 │
│                          │                                              │
│                          ▼                                              │
│           sentSuccess = true/false                                      │
│           (log warn nếu false, KHÔNG throw)                              │
│                          │                                              │
│                          ▼  ← ❌ OUTBOX ĐẢO NGƯỢC: ghi SAU platform       │
│           prisma.$transaction([                                         │
│             message.create({direction:'outbound'}),                      │
│             conversation.update({lastMessage*, unreadCount:0})          │
│           ])                                                            │
│                          │                                              │
│                          ▼                                              │
│           inboxGateway.emitNewMessage (WS)                              │
│           inboxGateway.emitConversationUpdated (WS)                     │
│                          │                                              │
│                          ▼                                              │
│                  HTTP 200 OK                                            │
└──────────────────────────────────────────────────────────────────────────┘
```

### 2.3. AI Pipeline (cầu nối inbound → outbound)

```
inbound message → fb/zalo/telegram-listener → receiveInboundMessage()
  │
  ├── tx create message + auto-assign + websocket push   ← ✅ transaction
  ├── await maybeSendBusinessHoursAutoReply()              ← BLOCKING (O-BH1)
  ├── handleInboundAiDebounced()                           ← NON-BLOCKING (setTimeout)
  │     └── Buffer 5s (MAX 15s hard cap) → fireAiDebounceBatch
  │           └── triggerAiAssistant(combinedMessage)
  │                 1. Check masterEnabled (aiConfig)
  │                 2. Check conv/channel aiEnabled
  │                 3. Check muted/locked/excluded pipeline/tags
  │                 4. AI Rate Limiter check (L2 only)
  │                 5. aiEngineService.generateReply()
  │                      - Build 6-layer prompt (master + persona + CRM + RAG + scenarios + history)
  │                      - productSearchTool.execute() (sync DB)
  │                      - vectorStoreService.semanticSearch() (sync DB+embedding)
  │                      - provider.generate() = sync fetch Gemini/OpenAI/Claude/DeepSeek ← ❌ A1 no timeout
  │                 6. Write aiAuditLog
  │                 7. Nếu L2:
  │                      - Tính typing delay (2-5s)
  │                      - emitTyping WS + bridge.sendTyping() mỗi 2.2s
  │                      - setTimeout(delayMs) → sendMessage (BLOCKING!) ← ❌ A2 hold event loop
  │                      - Gửi tiếp productCards (mỗi card cách 400ms) ← ❌ A6 serial loop
  │                 8. Nếu L1: emitAiSuggestion WS
```

---

## 3. Pattern từ các công ty lớn

### 3.1. Ack-first (Stripe, Cloudflare) — ✅ ĐÃ CÓ ở inbound

> *"Quickly return a successful status code (2xx) before any complex logic that could cause a timeout."*
> — [Stripe Webhooks Best Practices](https://docs.stripe.com/webhooks#best-practices)

> *"Respond quickly — Return 200/202 within seconds to avoid retries. Provider timeouts cause redelivery, so the HTTP handler should return before doing expensive work."*
> — [Cloudflare Agents Webhooks](https://developers.cloudflare.com/agents/communication-channels/webhooks/)

- Meta timeout: **5s** — quá 5s → retry với exponential backoff.
- Zalo OA timeout: **~5-10s**.
- Telegram Bot API: retry với backoff khi non-2xx.

**VieChat đã áp dụng đúng ở inbound** (FB/IG controller). Cần **mở rộng cho outbound**: API endpoint gửi tin cũng nên trả 202 Accepted ngay, xử lý qua queue.

### 3.2. Outbox Pattern (Microsoft / Chris Richardson) — 🟡 CẦN FIX NGAY cho outbound

> Khi vừa save message vào DB vừa publish sang queue, có 3 failure modes:
> 1. DB commit xong, queue.push fail → **mất message**
> 2. Queue.push xong, DB rollback → **ghost message**
> 3. Cả hai thành công nhưng process crash giữa → ambiguous

**Pattern chuẩn:**
```typescript
// Outbox (chuẩn): Ghi DB TRƯỚC, publish SAU
await db.transaction(async (tx) => {
  await tx.message.insert({ ...messageData, status: 'pending' });  // ← DB trước
  await tx.outbox.insert({
    event_type: 'message.send',
    payload: { messageId: newMessage.id, tenantId, source: 'facebook' },
    status: 'pending',
  });
});
// Background worker: đọc outbox → publish sang queue → update message.status = 'sent'
```

**Hiện tại VieChat đang làm NGƯỢC LẠI:** gọi platform API trước, ghi DB sau (`inbox.service.ts:610-668`). Đây là **O1** — fix quan trọng nhất cho outbound.

Nguồn:
- [Microsoft: Transactional Outbox Pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/transactional-outbox)
- [Chris Richardson: Pattern: Transactional outbox](https://microservices.io/patterns/data/transactional-outbox.html)

### 3.3. Queue/Worker decoupling — 🟡 CẦN LÀM NGAY

Tách ingestion (HTTP/WS handler, API endpoint) khỏi processing (worker pool) bằng durable message queue.

| System | Best For | Throughput | VieChat? |
|---|---|---|---|
| **BullMQ** | Node.js job queues, retry/backoff built-in | Medium (Redis-bound) | ✅ **Đã cài sẵn** |
| **RabbitMQ** | Complex routing, fan-out, topic exchange | High | ❌ Ops overhead |
| **Kafka** | >100K msg/s, replay, event sourcing | Very high | ❌ Overkill |
| **SQS** | Serverless, AWS-managed | Medium | ❌ Đã chọn Redis stack |

**BullMQ là lựa chọn tự nhiên** vì:
- Redis đã có sẵn (cache layer + BullMQ deps).
- Built-in exponential backoff, jitter, DLQ.
- Rate limiting per queue & per group (BullMQ Pro).
- Stalled job detection.

Nguồn:
- [BullMQ: Managing Webhooks](https://docs.bullmq.io/patterns/managing-webhooks)
- [Hookdeck: How to Choose Queue for Webhooks](https://hookdeck.com/webhooks/guides/how-to-choose-a-solution-for-queuing-your-webhooks)
- [Confluent: Message Queue Comparison 2025](https://www.confluent.io/blog/message-queue-comparison-2025)

### 3.4. Idempotency keys (Stripe / Brandur) — 🟠 CẦN FIX inbound

> *"Use a UNIQUE constraint on (source, event_id, tenant_id) — let the database catch duplicates."*
> — [Brandur Leach: Idempotency Keys in Postgres](https://brandur.org/idempotency-keys)

**Schema chuẩn:**
```sql
CREATE TABLE webhook_events (
    id BIGSERIAL PRIMARY KEY,
    event_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    source TEXT NOT NULL,
    payload JSONB NOT NULL,
    processed_at TIMESTAMPTZ,
    UNIQUE (source, event_id, tenant_id)
);
```

**Event ID theo platform:**
- Facebook: `entry[].messaging[].message.mid` hoặc `entry[].changes[].value.message.mid`.
- Instagram: tương tự Facebook.
- Zalo: `message_id` từ event payload hoặc `(event_name, ts, user_id)`.
- Telegram: `update.update_id` (global monotonic).

**Outbound idempotency:** Mỗi outbound message cũng cần idempotency key — để nếu retry không tạo 2 message trùng trên platform. Stripe pattern: `Idempotency-Key` header.

### 3.5. Rate Limiting & Backpressure ở Queue Level

> **Per-platform rate limit:**
> - FB: **50 msg/sec/page** + 200 msg/3600s/page (Page-tier).
> - Zalo OA: **300 req/10s** cho user-tier; **200 msg/min** cho OA tier.
> - Telegram: **30 msg/sec/global** per bot.

**BullMQ implementation:**
```typescript
// Queue-level
const worker = new Worker('outbound-send', processor, {
  limiter: { max: 100, duration: 60_000 }, // 100 jobs/min
});

// Group-level (per tenant-channel) — BullMQ Pro
const worker = new Worker('outbound-send', processor, {
  groupLimiter: { max: 5, duration: 1000 }, // 5/sec per channel
});

// Manual rate limit khi downstream 429
worker.rateLimit(60_000);
throw new Worker.RateLimitError(); // move to waiting, not failed
```

### 3.6. Webhook Signature Verification — 🟠 CẦN FIX

> **Verify TRƯỚC** khi làm bất cứ gì. Stripe, Cloudflare, Hookdeck đều theo consensus này.

**Pattern:**
```typescript
async handleCallback(@Req() req: Request, @Res() res: Response) {
  // 1. Verify FIRST
  const isValid = this.verifySignature(
    req.rawBody,
    req.headers['x-hub-signature-256'] || req.headers['x-zalo-signature']
  );
  if (!isValid) return res.status(401).send('Invalid signature');

  // 2. Ack fast
  res.status(200).send('EVENT_RECEIVED');

  // 3. Enqueue (background)
  await this.queue.add('process-webhook', { rawBody: req.rawBody });
}
```

**Codebase hiện tại:** FB-bridge **không verify X-Hub-Signature-256** → security gap. Đã có `MediaSignService` HMAC infra → chỉ thiếu wire.

### 3.7. Dead Letter Queue (DLQ)

Sau N lần retry (3-6 lần), chuyển job sang DLQ:
- Không block main flow.
- Cho ops/alerting inspect.
- Manual replay sau khi fix root cause.

**BullMQ:**
```typescript
await this.outboundQueue.add('send-message', payload, {
  attempts: 5,
  backoff: { type: 'exponential', delay: 2000 },
});
queue.on('failed', (job, err) => {
  // alert ops via NotificationService
});
```

### 3.8. Circuit Breaker

> Khi platform chết → không spam retry vô tận → fail fast cho tới khi platform hồi.

**Pattern:**
```typescript
class CircuitBreaker {
  private failures = 0;
  private lastFailure = 0;
  private state: 'closed' | 'open' | 'half-open' = 'closed';

  async call<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'open') {
      if (Date.now() - this.lastFailure < this.cooldownMs) {
        throw new Error('Circuit open');
      }
      this.state = 'half-open';
    }
    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (err) {
      this.onFailure();
      throw err;
    }
  }

  private onFailure() {
    this.failures++;
    this.lastFailure = Date.now();
    if (this.failures >= this.threshold) {
      this.state = 'open';
    }
  }
}
```

**Production libraries:** `opossum` (Node.js, Netflix-inspired), `cockatiel` (TypeScript-first).

### 3.9. Event Sourcing & CQRS — ⚪ OPTIONAL PHASE 4

- **Event Sourcing**: lưu tất cả events thay vì current state.
- **CQRS**: tách read model (UI/queries) khỏi write model (commands).

**Áp dụng cho chatbot messaging:**
- Mỗi message từ FB/Zalo/TG → 1 event immutable.
- Conversation state = projection của events.
- Hữu ích cho: typing indicators, read receipts, conversation history, GDPR audit.

**Trade-offs:**
- ✅ Audit trail đầy đủ, time-travel debugging, multi read model.
- ❌ Complexity cao, cần snapshot strategy.

Nguồn:
- [Martin Fowler: Event Sourcing](https://martinfowler.com/eaaDev/EventSourcing.html)
- [Microsoft: CQRS Pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/cqrs)

### 3.10. AI Pipeline tách stage (Cloudflare pattern)

```
[webhook] → [enrich+persist] → [ai-debounce] → [embedding] → [llm] → [send]
 queue1      queue2              queue3          queue4     queue5   queue6
```

Mỗi stage là 1 BullMQ queue riêng, concurrency riêng, retry riêng. Embedding job throttled theo OpenAI rate limit (RPM/TPM).

---

## 4. Real-world Case Studies

- **Facebook Messenger Platform** — 10K+ webhooks/sec, Kafka topics partition by sender PSID, DLQ, 5s ack timeout.
  https://developers.facebook.com/docs/messenger-platform/webhook/architecture

- **Stripe Outbox Pattern** — Trong Brandur's article, Stripe dùng `staged_jobs` table drained bởi enqueuer sau commit.

- **Webhooks at Scale (InfoQ)** — "Ack fast, process async", horizontal scaling, circuit breakers, distributed tracing.
  https://www.infoq.com/articles/webhooks-at-scale

- **Discord Engineering** — Redis + ScyllaDB, 10+ trillion messages, rate limit per-shard.
  https://discord.com/blog/how-discord-handles-push-request-bursts-of-over-a-million-per-minute

- **WhatsApp Business API** — Rate limit 80 msg/sec per phone, exponential backoff retry từ phía client.
  https://developers.facebook.com/docs/whatsapp/cloud-api/

- **Slack Webhooks** — Dùng Redis cluster cho rate limit + idempotency cache.
  https://api.slack.com/webhooks

---

## 5. Roadmap triển khai cho VieChat

### 🟢 Phase 1 — Quick wins (1-2 ngày)
**Mục tiêu: Webhook + outbound không bao giờ mất message**

#### 5.1. Wire BullMQ cho inbound (thay `.catch()` inline)

```typescript
// backend/src/modules/channel/fb-bridge/fb-bridge.controller.ts:204-219
async handleCallback(@Req() req: Request, @Res() res: Response) {
  if (req.method === 'POST') {
    res.status(HttpStatus.OK).send('EVENT_RECEIVED');  // Ack-first (giữ nguyên)
    
    // Enqueue thay vì fire-and-forget inline
    await this.webhookQueue.add('process-fb-event', {
      payload: req.body,
      pageId: req.body?.entry?.[0]?.id,
      receivedAt: Date.now(),
    }, {
      attempts: 5,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: 1000,
      removeOnFail: 5000,
    });
    return;
  }
}
```

#### 5.2. Wire BullMQ cho outbound (refactor `InboxService.sendMessage`)

```typescript
// inbox.service.ts:571-697
async sendMessage(dto: SendMessageDto) {
  // 1. Verify & resolve
  const conv = await this.prisma.conversation.findFirst({ ... });
  const channel = await this.prisma.channel.findFirst({ ... });
  const bridge = this.bridgeRegistry.tryGet(channel.platform);
  
  // 2. Ghi DB TRƯỚC với status='pending' (outbox pattern)
  const message = await this.prisma.message.create({
    data: { ...dto, status: 'pending' },
  });
  
  // 3. Enqueue cho worker xử lý platform call
  await this.outboundQueue.add('send-platform', {
    messageId: message.id,
    channelId: channel.id,
    bridgeName: bridge.constructor.name,
    payload: { content: dto.content, mediaUrl: dto.mediaUrl },
  }, {
    attempts: 5,
    backoff: { type: 'exponential', delay: 2000 },
    // jobId để idempotency
    jobId: `outbound-${message.id}`,
  });
  
  // 4. Return ngay cho frontend (202 Accepted)
  return { messageId: message.id, status: 'pending' };
}

// Worker: xử lý platform call
@Process('send-platform')
async sendPlatform(job: Job) {
  const { messageId, channelId, payload } = job.data;
  const channel = await this.prisma.channel.findFirst({ where: { id: channelId } });
  const bridge = this.bridgeRegistry.tryGet(channel.platform);
  
  let success = false;
  let error = null;
  try {
    success = await bridge.sendMessage(channel, channel.uid, payload);
  } catch (err) {
    error = err.message;
    // Throw để BullMQ retry
    throw err;
  }
  
  // Update status
  await this.prisma.message.update({
    where: { id: messageId },
    data: { status: success ? 'sent' : 'failed', error },
  });
  
  // Emit WS
  if (success) {
    await this.inboxGateway.emitNewMessage(...);
  }
}
```

#### 5.3. Thêm AbortSignal.timeout cho tất cả fetch platform

```typescript
// fb-bridge.service.ts:418
const res = await fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
  signal: AbortSignal.timeout(5_000),  // ← 5s timeout cho FB
});
```

Timeouts khuyến nghị:
- FB / IG: 5s
- Zalo: 10s
- Telegram: 30s (GramJS API đôi khi chậm)
- LLM (Gemini/OpenAI/Claude/DeepSeek): 15s

#### 5.4. Cleanup cron `WebhookEvent`

```typescript
@Cron(CronExpression.EVERY_DAY_AT_3AM)
async cleanupWebhookEvents() {
  const deleted = await this.prisma.webhookEvent.deleteMany({
    where: { createdAt: { lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } },
  });
  this.logger.log(`Cleaned up ${deleted.count} webhook events`);
}
```

### 🟡 Phase 2 — Reliability (1 tuần)

#### 5.5. Fix M4: dedup key đúng schema

```prisma
// prisma/schema.prisma
model WebhookEvent {
  id         String   @id @default(cuid())
  platform   String
  externalId String
  channelId  String?
  tenantId   String
  payload    Json
  createdAt  DateTime @default(now())
  processedAt DateTime?

  @@unique([tenantId, platform, channelId, externalId])
  @@index([tenantId, createdAt])
}
```

```typescript
// inbox.service.ts:725
const dedupKey = `${tenantId}:${platform}:${channelId ?? 'null'}:${externalId}`;
```

#### 5.6. Verify signature trước enqueue (inbound)

```typescript
private verifySignature(rawBody: Buffer, signature: string | undefined): boolean {
  if (!signature) return false;
  const secret = process.env.FB_APP_SECRET;
  const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}
```

#### 5.7. Xử lý 429 + retry với exponential backoff

```typescript
// Worker có thể dùng built-in BullMQ backoff + custom error class
throw new RateLimitError(`Retry after ${retryAfter}s`);

class RateLimitError extends Error {
  constructor(public retryAfter: number) {
    super('Rate limited');
  }
}
// Trong worker
catch (err) {
  if (err instanceof RateLimitError) {
    await job.moveToDelayed(Date.now() + err.retryAfter * 1000);
    return;
  }
  throw err; // retry ngay với backoff
}
```

#### 5.8. Per-platform rate limiter (group-level)

```typescript
// BullMQ Pro: groupLimiter
const worker = new Worker('outbound-send', processor, {
  groupKey: 'channelId', // group theo channel
  groupLimiter: { 
    max: 5, duration: 1000,  // 5 msg/sec/channel
  },
});
// Facebook page: tự động 50/s
// Zalo OA: tự động 200/min
// Telegram bot: tự động 30/s
```

#### 5.9. AI pipeline refactor (tách queue)

```typescript
// 1. Trigger debounce → enqueue vào ai-pipeline queue
@Process('ai-debounce')
async handleAiDebounce(job: Job) {
  const { conversationId, customerId, tenantId } = job.data;
  
  // 2. Enqueue LLM job
  await this.aiLlmQueue.add('generate-reply', {
    conversationId, customerId, tenantId,
  }, {
    jobId: `llm-${conversationId}`, // dedup per conversation
  });
}

// 3. LLM job → enqueue send job
@Process('generate-reply')
async generateReply(job: Job) {
  const result = await this.aiEngineService.generateReply(job.data);
  
  if (result.needsSend) {
    await this.outboundQueue.add('send-ai-reply', {
      messageId: result.messageId,
      typingDelayMs: result.typingDelayMs,
      productCards: result.productCards,
    });
  }
}
```

### 🔴 Phase 3 — Scale (>2K msg/s sustained)

#### 5.10. Persist AI debounce state sang Redis

```typescript
// Thay vì in-memory Map:
const debounceKey = `ai-debounce:${tenantId}:${conversationId}`;
await this.redis.set(debounceKey, JSON.stringify(messages), 'PX', 15_000);
// Hoặc dùng BullMQ delayed job
await this.aiDebounceQueue.add('trigger', data, { delay: 5_000, jobId: debounceKey });
```

#### 5.11. Circuit breaker cho platform API

```typescript
// Sử dụng opossum hoặc tự implement
const fbCircuit = new CircuitBreaker(this.fbBridge.sendMessage.bind(this.fbBridge), {
  timeout: 5_000,
  errorThresholdPercentage: 50,
  resetTimeout: 30_000,
});
fbCircuit.fallback(() => {
  // Mark message as failed, return false
  return false;
});
```

#### 5.12. DB read replica cho webhook processing

Nếu webhook + outbound load >30% tổng DB load → route read queries sang read replica.

#### 5.13. Message ordering per conversation

```typescript
await this.webhookQueue.add('process-msg', payload, {
  jobId: `${conversationId}-${messageId}`, // FIFO trong conversation
});
```

#### 5.14. Batch broadcast + scheduled message processing

```typescript
// Thay vì for...of serial:
const recipients = await this.getRecipients(campaignId);
await Promise.allSettled(
  recipients.map(r => this.outboundQueue.add('send-broadcast', {
    recipientId: r.id, campaignId, tenantId,
  }, {
    jobId: `broadcast-${campaignId}-${r.id}`, // dedup
  }))
);
```

### ✅ Phase 2 (A) — Status pipeline hoàn chỉnh + Retry Policy (đã ship)

**Ship range**: `ba463fc` → `b910708` (commits 1-5 trên branch `feature/webhook-scale-architecture`).

**Mục tiêu**: Close gap giữa FE icon `delivered` / `read` (đã render Phase 1.5) với
backend emit. Trước Phase 2A: status dừng ở `sent` / `failed` → FE double-check
xám/xanh hiển thị "ghost" (không bao giờ đổi). Sau Phase 2A: 4-platform đều emit
đầy đủ `sent → delivered → read` chain.

**Pattern phổ quát**: Khi platform gửi delivery / read receipt, listener handler
map `remoteId` (platform-side msg ID) → `messageId` (VieChat-side) rồi emit WS
event qua `InboxGateway.emitMessageStatus()`:

```
platform receipt (remoteId)
  ↓
InboxService.findOutboundMessageByRemoteId(tenantId, platform, remoteId)
  ↓
prisma.message.update({ status: 'delivered' | 'read', deliveredAt | readAt })
  ↓
InboxGateway.emitMessageStatus → WS room tenant:{tenantId}
  ↓
FE inbox component → icon double-check xám / xanh
```

**Coverage per platform**:

| Platform  | delivered event              | read event                                       |
|-----------|------------------------------|--------------------------------------------------|
| Zalo      | `delivered_messages` (zca-js) | `seen_messages` (zca-js)                        |
| Facebook  | `messaging[].delivery.mids[]` | (Phase 3 — watermark complexity, deferred)       |
| Instagram | `messaging[].delivery.mids[]` | (IG không hỗ trợ read event)                    |
| Telegram  | (GramJS `sent` ack đã imply) | `UpdateReadHistoryOutbox` + `UpdateReadChannelOutbox` |

**Idempotency**: Receipt handler check `msg.status` trước update — skip nếu đã ở
target state (e.g. đã `'read'` thì không overwrite). Đồng thời, receipts đến lần
lượt (`delivered` trước, `read` sau) vẫn update được (promote lên state cao hơn).

**Retry policy tôn trọng platform** (commit 5):

| Error type              | Behavior                                                             |
|-------------------------|----------------------------------------------------------------------|
| RateLimitError          | `job.moveToDelayed(now + retryAfterSeconds*1000, token)` — không tốn attempt slot |
| NonRetryableError       | `markFailed()` ngay → throw → DLQ                                  |
| Generic Error           | Throw → BullMQ exponential backoff (mặc định) → retry → DLQ khi hết |

**Zalo error codes** (`classifyZaloError`):
- `-201` quota exceeded / `-801` spam → `RateLimitError(60s)`.
- `-100` session invalid → `NonRetryableError(401)` + mark channel disconnected.
- `-118` user not found / blocked → `NonRetryableError(400)`.

**Telegram error patterns** (`classifyTelegramError`):
- `FLOOD_WAIT_<N>` → `RateLimitError(N)` (parse từ `err.seconds` hoặc regex).
- `PEER_FLOOD` / `USER_DEACTIVATED` / `USER_IS_BLOCKED` / `PEER_ID_INVALID` → `NonRetryableError(400)`.
- `AUTH_KEY_INVALID` / `SESSION_REVOKED` → `NonRetryableError(401)` + mark channel disconnected.
- `PHOTO_INVALID` / `MEDIA_EMPTY` / `FILE_REFERENCE_*` → `NonRetryableError(400)` (retry sẽ fail như nhau).

**Schema additions** (`ba463fc` migration):
```prisma
enum MessageStatus { ... 'delivered', 'read' }
model Message {
  deliveredAt DateTime?
  readAt      DateTime?
  @@index([tenantId, deliveredAt])
  @@index([tenantId, readAt])
}
```

**Tests**: 60 tests across 6 new spec files — receipt handlers (10 Zalo + 8 FB/IG
+ 6 TG), error classifiers (9 Zalo + 13 TG), retry policy (3 OutboundProcessor).
Full suite green trên scope mới (1 pre-existing inbox.service.spec.ts DI failure,
không liên quan Phase 2A).

### ⚪ Phase 4 — Optional (event sourcing / CQRS)

Chỉ khi:
- Cần audit trail hoàn chỉnh (GDPR).
- Time-travel debugging cần thiết.
- Analytics read models tách biệt hoàn toàn khỏi write path.

Codebase hiện tại ổn với append-only `Message` table.

---

## 6. Trade-offs tổng hợp

| Pattern | Pro | Con | Phase | Áp dụng |
|---|---|---|---|---|
| **Ack-first** | Decouple reception, không retry storm | Cần queue | ✅ Có (inbound) | Mở rộng cho outbound |
| **Outbox pattern** | Exactly-once publish, data consistency | Latency tăng, thêm 1 bảng | 1 | Cả 2 chiều |
| **BullMQ** | Built-in retry/backoff/DLQ, rate limit, NestJS native | Redis SPOF, Node.js only | 1 | Cả 2 chiều |
| **Idempotency atomic** | Race-safe, no duplicate | Cần UNIQUE constraint đúng | 2 | Inbound |
| **Outbound idempotency key** | Retry không tạo dup | Cần client generate key | 2 | Outbound |
| **Event sourcing** | Audit trail, time-travel | Complexity cao | 4 | Optional |
| **Signature verify** | Chống vandal/spoof | Thêm latency ~1ms | 2 | Inbound |
| **Per-platform rate limit** | Tránh bị platform ban | Cần BullMQ Pro cho group | 2-3 | Outbound |
| **Circuit breaker** | Fail fast khi platform chết | Phải monitor & reset | 3 | Outbound |
| **DLQ** | Không block main flow | Ops cần monitor & replay | 2 | Cả 2 chiều |
| **DB batching** | Giảm round-trip | Cần buffer layer | 3 | Cả 2 chiều |

---

## 7. File references

### Inbound
| Mục đích | Path |
|---|---|
| FB HTTP webhook controller | `backend/src/modules/channel/fb-bridge/fb-bridge.controller.ts` |
| FB webhook handler | `backend/src/modules/channel/fb-bridge/fb-bridge.service.ts` (line 483-651) |
| IG HTTP webhook controller | `backend/src/modules/channel/ig-bridge/ig-bridge.controller.ts` |
| IG webhook handler | `backend/src/modules/channel/ig-bridge/ig-bridge.service.ts` (line 519-677) |
| Telegram WS listener | `backend/src/modules/channel/telegram-bridge/telegram-listener.service.ts` |
| Zalo WS listener | `backend/src/modules/channel/zalo-bridge/zalo-listener.service.ts` |
| Channel bootstrap | `backend/src/modules/channel/channel-bootstrap.service.ts` |
| Inbox core (transaction + AI debounce) | `backend/src/modules/inbox/inbox.service.ts` (line 700-1108, 2117-2430) |
| Idempotency reservation | `backend/src/modules/inbox/inbox.service.ts` (line 714-747) |
| WebSocket realtime push | `backend/src/modules/inbox/inbox.gateway.ts` |

### Outbound
| Mục đích | Path |
|---|---|
| Send message endpoint | `backend/src/modules/inbox/inbox.controller.ts:234, 677` |
| Send message core | `backend/src/modules/inbox/inbox.service.ts:571-697` |
| Forward message | `backend/src/modules/inbox/inbox.service.ts:2028-2039` |
| Bridge registry | `backend/src/modules/channel/contracts/bridge-registry.service.ts` |
| FB send | `backend/src/modules/channel/fb-bridge/fb-bridge.service.ts:406-481` |
| IG send | `backend/src/modules/channel/ig-bridge/ig-bridge.service.ts:437-513` |
| Zalo send | `backend/src/modules/channel/zalo-bridge/zalo-bridge.service.ts:233-371` |
| Telegram send | `backend/src/modules/channel/telegram-bridge/telegram-bridge.service.ts:177-244` |
| Business hours auto-reply | `backend/src/modules/inbox/inbox.service.ts:1335-1398` |

### AI Pipeline
| Mục đích | Path |
|---|---|
| AI debounce | `backend/src/modules/inbox/inbox.service.ts:2117-2156` |
| Fire AI debounce | `backend/src/modules/inbox/inbox.service.ts:2161-2182` |
| Trigger AI assistant | `backend/src/modules/inbox/inbox.service.ts:2187-2431` |
| AI engine core | `backend/src/modules/ai/engine/ai-engine.service.ts` |
| AI rate limiter | `backend/src/modules/ai/engine/ai-rate-limiter.service.ts` |
| Gemini provider | `backend/src/modules/ai/engine/providers/gemini.provider.ts` |
| OpenAI provider | `backend/src/modules/ai/engine/providers/openai.provider.ts` |
| Claude provider | `backend/src/modules/ai/engine/providers/claude.provider.ts` |

### Batch async (cron)
| Mục đích | Path |
|---|---|
| Broadcast service | `backend/src/modules/broadcast/broadcast.service.ts:268-390` |
| Broadcast cron | `backend/src/modules/broadcast/broadcast.cron.ts:18-43` |
| Scheduled message | `backend/src/modules/scheduled-message/scheduled-message.service.ts:188-258` |
| Scheduled cron | `backend/src/modules/scheduled-message/scheduled-message.cron.ts:11-22` |
| Follow-up | `backend/src/modules/follow-up/follow-up.service.ts:150+` |
| Follow-up cron | `backend/src/modules/follow-up/follow-up.cron.ts:14-26` |

### Rate limit & Infrastructure
| Mục đích | Path |
|---|---|
| Anti-ban rate limit | `backend/src/modules/rate-limit/rate-limit.service.ts:148-209` |
| Schema constraints | `backend/prisma/schema.prisma` (Customer:440, Conversation:318, WebhookEvent:388-399) |
| Prisma client + raw SQL | `backend/src/infra/prisma.service.ts` (line 25-82) |
| Media sign HMAC | `backend/src/infra/media-sign.service.ts` |
| Deprecated webhook stubs (safe to delete) | `backend/src/modules/webhook/*` |

---

## 8. Kết luận & khuyến nghị

### Top 3 việc cần làm NGAY (effort thấp, impact cao)

1. **Wire BullMQ cho outbound** (refactor `sendMessage` ở `inbox.service.ts:571`) — đây là **fix quan trọng nhất** vì giải quyết O1, O2, O4, O5, O6, A2 cùng lúc. Effort: 2-3 ngày.
   - Ghi message với `status='pending'` TRƯỚC (outbox pattern).
   - Enqueue worker xử lý platform call.
   - Worker update `status='sent'` sau khi thành công.
   - Trả 202 Accepted cho frontend.

2. **Fix O1 (outbox đảo ngược)** — chiều từ O2 sang O6 đều follow từ bug này. Đây là architectural issue, không phải performance issue.

3. **Thêm AbortSignal.timeout cho fetch platform** — fix O3. Effort: 1 giờ. Tránh request treo vô hạn.

### Bug quan trọng cần fix sớm

- **M4 (dedup key mismatch)** — fix Phase 2. Effort: 2 giờ.
- **A1 (LLM không timeout)** — fix Phase 1 cùng wire BullMQ cho AI.

### Không nên làm ngay

- **Phase 4 (event sourcing)** — codebase ổn với append-only `Message` table.
- **Kafka/Pulsar** — chỉ khi >50K msg/s.

### Security gap cần fix

- **Signature verification cho FB-bridge** — đã có `MediaSignService` HMAC infra, chỉ thiếu wire. Effort: 4 giờ.

### Stack lựa chọn: Redis + BullMQ là đúng

- Đã có sẵn Redis (cache layer + BullMQ deps).
- Đủ cho <50K msg/s (đáp ứng 99% chatbot startup).
- NestJS native integration.
- Dễ hire engineer maintain.

---

## 9. References

### Stripe
- [Stripe Webhooks Docs](https://docs.stripe.com/webhooks#best-practices)
- [Stripe Blog: Webhook Architecture](https://stripe.com/blog/how-to-implement-a-webhook-architecture)
- [Stripe Blog: Idempotency](https://stripe.com/blog/idempotency)
- [Stripe API Reference: Idempotent Requests](https://docs.stripe.com/api/idempotent_requests)

### Brandur Leach (ex-Stripe)
- [Idempotency Keys in Postgres](https://brandur.org/idempotency-keys) — canonical reference

### Cloudflare
- [Agents Webhooks](https://developers.cloudflare.com/agents/communication-channels/webhooks/)
- [Messages at Your Speed](https://blog.cloudflare.com/messages-at-your-speed-with-concurrency-and-explicit-acknowledgement/)

### BullMQ
- [Managing Webhooks](https://docs.bullmq.io/patterns/managing-webhooks)
- [Rate Limiting](https://docs.bullmq.io/guide/rate-limiting)
- [Retrying Failing Jobs](https://docs.bullmq.io/guide/retrying-failing-jobs)
- [Groups Rate Limiting](https://docs.bullmq.io/bullmq-pro/groups/rate-limiting)

### Queue comparisons
- [Hookdeck: Choosing Queue for Webhooks](https://hookdeck.com/webhooks/guides/how-to-choose-a-solution-for-queuing-your-webhooks)
- [Better Stack: RabbitMQ vs Kafka vs BullMQ vs SQS](https://betterstack.com/logtail/comparison/rabbitmq-vs-kafka-vs-bullmq-vs-amazon-sqs/)
- [Confluent: Message Queue Comparison 2025](https://www.confluent.io/blog/message-queue-comparison-2025)

### Patterns
- [Microsoft: Transactional Outbox Pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/transactional-outbox)
- [Microsoft: CQRS Pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/cqrs)
- [Chris Richardson: Microservices Patterns](https://microservices.io)
- [Martin Fowler: Event Sourcing](https://martinfowler.com/eaaDev/EventSourcing.html)

### Real-world
- [Facebook Messenger Webhook Architecture](https://developers.facebook.com/docs/messenger-platform/webhook/architecture)
- [Discord Push Request Bursts](https://discord.com/blog/how-discord-handles-push-request-bursts-of-over-a-million-per-minute)
- [InfoQ: Webhooks at Scale](https://www.infoq.com/articles/webhooks-at-scale)
- [InfoQ: Webhook Security Multi-Tenant](https://www.infoq.com/articles/webhook-security-multitenant-saas/)
- [The Architect's Notebook: Handling Webhooks at Scale](https://thearchitectsnotebook.substack.com/p/ep-95-handling-webhooks-at-scale)
- [EventDock: Webhook Relay on Cloudflare Workers](https://eventdock.app/blog/building-webhook-relay-cloudflare-workers-bugs)
- [GitHub Blog: Webhooks Level Up](https://github.blog/news-insights/webhooks-level-up/)