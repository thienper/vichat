# Kế hoạch triển khai dịch tin nhắn đa ngôn ngữ

> Cập nhật: 22/09/2026  
> Phạm vi: ViChat Inbox — dịch tin đến sang tiếng Việt, dịch tin gửi sang ngôn ngữ khách hàng, cache bền vững và tối ưu chi phí DeepL.

## 1. Mục tiêu

Tạo trải nghiệm tương tự tính năng dịch của Zalo:

- Luôn hiển thị **tin gốc**; bản dịch tiếng Việt nằm ngay dưới bubble.
- Chỉ dịch các tin nhắn text mà nhân viên đang nhìn thấy hoặc sắp nhìn thấy khi cuộn.
- Mở lại cuộc trò chuyện đã dịch không gọi DeepL lần nữa.
- Khi nhân viên soạn tiếng Việt, cho phép chọn rõ ràng giữa gửi nguyên văn và gửi bản đã dịch sang ngôn ngữ khách.
- Ghi nhận một hồ sơ ngôn ngữ cho khách, có tự nhận diện nhưng nhân viên luôn có thể chỉnh tay và khóa lựa chọn.

## 2. Bảo mật và nguyên tắc không được vi phạm

1. **Thu hồi/rotate API key DeepL đã từng xuất hiện trong hội thoại trước khi triển khai.** Không đưa key vào Git, file frontend, `NEXT_PUBLIC_*`, log, error message hoặc ảnh chụp màn hình.
2. DeepL chỉ được gọi từ backend. Trình duyệt chỉ gọi API của ViChat; backend là nơi giữ key, thiết lập rate limit và phân quyền.
3. Không dịch tại webhook/inbound ingestion. Webhook phải tiếp tục lưu tin và phản hồi nền tảng nhanh; dịch là công việc nền sau đó.
4. Không dùng `metadata` của `Message` để nhét bản dịch hoặc hồ sơ ngôn ngữ. Các dữ liệu này cần model/type/API riêng, có index và lifecycle rõ ràng.
5. Không suy ra quốc tịch từ ngôn ngữ. Hệ thống chỉ tự gán **ngôn ngữ trao đổi**, ví dụ `English · Tự nhận diện`; `countryCode` là dữ liệu riêng và chỉ có khi nhân viên hoặc nguồn hồ sơ đáng tin cậy xác nhận.
6. Bản dịch không được thay thế hoặc làm mất tin gốc. Khi DeepL lỗi, UI chỉ hiện tin gốc và trạng thái có thể thử lại.

## 3. Nền tảng ViChat cần tái sử dụng

Không cần xây cơ chế song song. Tính năng mới mở rộng các phần sẵn có:

- `backend/src/modules/inbox/inbox.service.ts`: lấy lịch sử theo cursor, nhận inbound và tạo outbound theo outbox pattern.
- `backend/src/modules/inbox/inbox.controller.ts`: đã có tenant/staff/channel scope cho `GET /inbox/messages/:conversationId`.
- `backend/src/modules/inbox/inbox.gateway.ts`: dùng Socket.IO để cập nhật tin theo thời gian thực.
- `backend/src/infra/queue/queue.constants.ts` và `queue.module.ts`: Redis/Bull, retry exponential, DLQ và job idempotency.
- `backend/src/infra/platform-fetch.ts`: tái sử dụng lớp HTTP/error handling hiện có thay vì tự tạo một client HTTP trùng lặp.
- `frontend/src/app/dashboard/inbox/page.tsx`: đã tải 20 tin/lần, cache RAM theo `conversationId`, load thêm khi cuộn và giữ vị trí scroll khi prepend.
- `frontend/src/services/inbox.service.ts`: nơi chuẩn để mở rộng type/API inbox.
- `frontend/src/components/customers/CustomerDetailModal.tsx` và `customer.service.ts`: nơi tái sử dụng để nhân viên xem/chỉnh hồ sơ ngôn ngữ khách.

## 4. Trải nghiệm người dùng

### 4.1. Tin nhắn đến

Với tin inbound dạng text đủ điều kiện:

1. Render tin gốc ngay như hiện tại.
2. Ngay dưới bubble render `MessageTranslationCard` nhỏ:
   - Hoàn tất: `Dịch bởi ViChat · English → Tiếng Việt · Đổi ngôn ngữ` và phần tiếng Việt.
   - Đang xử lý: skeleton có chiều cao cố định để hạn chế nhảy layout.
   - Thất bại: `Không thể dịch` và nút `Thử lại`.
   - Không cần dịch: không hiển thị card.
3. Bản dịch không spam toast. Lỗi chỉ gắn với tin cụ thể.

Không tự dịch các trường hợp sau trong V1:

- Tin đã thu hồi, rỗng hoặc chỉ có emoji.
- Sticker, ảnh, voice, video, file, location, contact.
- URL thuần, mã đơn hàng, số điện thoại hoặc chuỗi kỹ thuật không có ngữ nghĩa ngôn ngữ.
- Tin của khách đã có `preferredLanguage = VI` ổn định.

### 4.2. Dịch theo viewport

`useViewportMessageTranslations` dùng `IntersectionObserver` với `root` là `messagesContainerRef` đang có ở Inbox.

```mermaid
flowchart LR
    A[GET lịch sử 20 tin] --> B[Render tin gốc + cache DB nếu có]
    B --> C[Bubble inbound đi vào viewport]
    C --> D[Gom 5-10 messageId, dedupe in-flight]
    D --> E[POST translation jobs]
    E --> F[Translation queue / DeepL]
    F --> G[Lưu MessageTranslation]
    G --> H[Socket message_translation_updated]
    H --> I[Cập nhật đúng bubble và cache RAM]
```

Yêu cầu cho hook:

- Chỉ quan sát inbound text chưa có translation `COMPLETED`, `SKIPPED` hoặc đang in-flight.
- Batch 5–10 ID, debounce ngắn; hủy observer và request queue local khi đổi hội thoại/unmount.
- Có `Set<messageId>` in-flight để nhiều re-render không gọi trùng.
- Có thể prefetch nhỏ cho vài bubble kế tiếp, nhưng không dùng `useEffect` quét toàn bộ `messages` rồi dịch hàng loạt.
- Khi `loadMoreMessages` prepend tin cũ, chỉ các bubble thực sự đi vào viewport mới được xếp hàng.
- Khi card dịch làm tăng chiều cao, chỉ auto-scroll nếu `isNearBottomRef.current` là `true`; không kéo nhân viên đang đọc lịch sử về đáy.

### 4.3. Soạn và gửi tin

Trong toolbar composer, thêm `TranslationComposerControls`:

- `Gửi nguyên văn · Tiếng Việt`.
- `Gửi bản dịch · VI → English` (chỉ là mặc định khi khách có ngôn ngữ ổn định, khác tiếng Việt).
- `Xem bản dịch` là hành động chủ động; không dịch theo mỗi phím gõ.
- Nút đổi ngôn ngữ khách đi tới sidebar/profile để sửa tay.

Nếu dịch gửi thất bại:

- Giữ nguyên draft của nhân viên.
- Hiện lỗi tại composer/bubble đang chờ dịch.
- Không âm thầm fallback sang gửi tiếng Việt.
- Cho phép `Thử dịch lại` hoặc nhân viên chủ động chọn `Gửi nguyên văn`.

Với chat nhóm, mặc định chỉ dịch tin đến để đọc. Không tự dịch outbound theo một khách vì nhóm có thể có nhiều ngôn ngữ.

## 5. Thiết kế dữ liệu

### 5.1. `MessageTranslation`

Thêm relation từ `Message` tới bảng `MessageTranslation`. Đây là cache chính và audit trail, không phải cache trình duyệt.

Các trường tối thiểu:

```text
id
tenantId
messageId
provider                         // DEEPL
targetLanguage                   // mã DeepL, ví dụ VI, EN, JA
detectedSourceLanguage nullable
sourceContentHash
translationProfileVersion
translatedContent nullable
status                           // PENDING | PROCESSING | COMPLETED | SKIPPED | RETRYABLE_FAILED | FINAL_FAILED | UNKNOWN
attemptCount
retryAt nullable
errorCode nullable               // không lưu nguyên message/provider body
billedCharacters nullable
modelTypeUsed nullable
translatedAt nullable
createdAt / updatedAt
```

Ràng buộc/index bắt buộc:

- Unique theo `messageId + targetLanguage + sourceContentHash + translationProfileVersion`.
- Index theo `tenantId + status + createdAt` để worker/quota/monitoring truy vấn hiệu quả.
- Foreign key `messageId` cascade khi Message bị xóa cứng.

`sourceContentHash` bảo đảm bản dịch cũ tự không còn hợp lệ nếu sau này sản phẩm hỗ trợ sửa tin. `translationProfileVersion` giúp glossary/cấu hình mới không âm thầm làm thay đổi lịch sử cũ.

### 5.2. Hồ sơ ngôn ngữ khách

Thêm các cột additive vào `Customer` hoặc một `CustomerLanguageProfile` 1:1. V1 ưu tiên cột trực tiếp trên `Customer` để tránh join không cần thiết:

```text
preferredLanguage nullable       // ngôn ngữ được dùng khi gửi, do AUTO hoặc MANUAL xác định
autoDetectedLanguage nullable
languageSource                   // UNKNOWN | AUTO | MANUAL
languageEvidenceCount            // default 0
languageConfidence nullable
languageDetectedAt nullable
countryCode nullable             // chỉ nhập/xác nhận, không tự suy từ ngôn ngữ
```

Quy tắc:

- Chỉ nâng `preferredLanguage` AUTO sau ít nhất 2–3 tin đủ dài cho cùng kết quả.
- Không tính `ok`, `hi`, emoji, URL, mã đơn, số điện thoại là bằng chứng.
- `MANUAL` có ưu tiên tuyệt đối; auto detection không được ghi đè.
- UI hiển thị nhãn ngôn ngữ kèm nguồn (`Tự nhận diện`/`Đã xác nhận`) và cho phép khóa/chỉnh tay.

### 5.3. Audit gửi outbound

`Message.content` tiếp tục nghĩa là nội dung **thực sự đã hoặc sẽ gửi ra nền tảng**. Với gửi bản dịch, thêm các trường nullable/additive:

```text
originalContent
outboundTranslationMode          // ORIGINAL | TRANSLATED
outboundTranslationStatus
targetLanguage
```

Nhân viên luôn xem lại được cả câu tiếng Việt đã viết và `sentBody` khách thực sự nhận. Không dùng JSON tự do cho dữ liệu này.

## 6. API và WebSocket

### 6.1. Đọc lịch sử

Mở rộng `GET /inbox/messages/:conversationId` bằng query hợp lệ, ví dụ `translationTarget=VI`.

- API chỉ `include` các `MessageTranslation` của target được yêu cầu và map vào `MessageResponseDto` trong cùng truy vấn.
- Không tạo N+1 query cho từng message.
- Nếu có bản dịch cache, frontend render ngay và không gọi endpoint tạo job.

### 6.2. Tạo job inbound theo batch

Endpoint đề xuất: `POST /inbox/conversations/:conversationId/translation-jobs`.

Payload:

```json
{
  "messageIds": ["..."],
  "targetLanguage": "VI",
  "priority": "viewport"
}
```

Yêu cầu backend:

- Giới hạn số ID, ví dụ tối đa 20/request.
- Xác thực tenant, conversation, staff assignment và accessible channel giống `getMessages()` hiện có.
- Client chỉ gửi ID; backend tự lấy text từ Message đã được phân quyền. Không cho client gửi arbitrary text nhằm tránh lạm dụng chi phí.
- Trả trạng thái cache/pending/failed cho từng ID. Upsert record thiếu và enqueue job với `jobId` ổn định.

### 6.3. Socket

Thêm event:

```text
message_translation_updated
{
  conversationId,
  messageId,
  translation: {
    targetLanguage,
    detectedSourceLanguage,
    translatedContent,
    status
  }
}
```

Frontend xử lý event tương tự `message_updated`/`message_status`: patch cả `messages` của đoạn chat đang mở và `messagesCacheRef`, không refetch nguyên cuộc hội thoại.

### 6.4. Gửi outbound

Mở rộng `SendMessageDto` bằng `sendMode: 'original' | 'translated'`, mặc định là `original` để không gây breaking change.

Với `translated`:

1. Backend tự lấy `Customer.preferredLanguage`; không tin `targetLanguage` do client tự quyết nếu không khớp profile/override hợp lệ.
2. Ghi Message với `originalContent`, trạng thái dịch `PENDING` và chưa enqueue `outbound-send`.
3. Worker dịch thành công cập nhật `Message.content` bằng nội dung sẽ gửi, rồi mới enqueue job hiện có vào `OUTBOUND_SEND_QUEUE`.
4. Khi worker gửi nền tảng thành công/thất bại, tái sử dụng nguyên `OutboundProcessor` và `MessageStatus` hiện tại.
5. Nếu chưa biết ngôn ngữ hoặc dịch thất bại, Message ở trạng thái cần hành động; không gửi nền tảng cho đến khi nhân viên retry/chọn gửi nguyên văn.

Thiết kế này tách `translationStatus` khỏi `MessageStatus`: một tin có thể đang chờ dịch nhưng chưa hề được gửi đi.

## 7. Translation module và queue

Tạo module NestJS riêng thay vì đặt toàn bộ logic trong `InboxService`:

```text
backend/src/modules/translation/
  translation.module.ts
  translation.controller.ts
  translation.service.ts
  translation.processor.ts
  deepl-translation.provider.ts
  dto/create-translation-jobs.dto.ts
  dto/translation-response.dto.ts
  __tests__/
```

Trách nhiệm:

- `TranslationController`: validate DTO và ủy quyền; không chứa business logic.
- `TranslationService`: cache lookup, authorization boundary, idempotent upsert, profiling ngôn ngữ, quota và orchestration.
- `DeepLTranslationProvider`: adapter duy nhất biết HTTP request/response của DeepL, tái sử dụng lớp HTTP chuẩn hiện có.
- `TranslationProcessor`: micro-batch, retry/backoff, persist kết quả và Socket update.

Thêm queue riêng `message-translation`; không trộn với `outbound-send` để dịch chậm hoặc DeepL rate limit không làm nghẽn gửi tin thật.

Job ID nên xác định từ:

```text
translation:{messageId}:{targetLanguage}:{sourceContentHash}:{profileVersion}
```

Worker luôn lookup lại cache trước khi gọi DeepL. Nhờ đó hai tab hoặc retry queue không tính phí hai lần cho cùng một version.

## 8. Tích hợp DeepL, chất lượng và chi phí

### 8.1. Gọi API

- Backend gọi `POST /v2/translate`.
- Với khách chưa rõ ngôn ngữ, không gửi `source_lang`; DeepL tự nhận diện và trả `detected_source_language`.
- Khi profile đã ổn định, gửi `source_lang` rõ ràng để tăng chất lượng với tin ngắn.
- `target_lang` luôn lấy từ cấu hình/ngôn ngữ đã validate.
- Chỉ thêm context ngắn (1–3 tin lân cận cùng chat) cho tin mơ hồ; không gửi toàn bộ lịch sử. Context cũng là dữ liệu khách hàng nên phải tuân theo toggle/privacy.
- Chỉ dùng glossary sau khi đã có `source_lang` rõ ràng và cặp glossary khớp. Glossary mới chỉ áp dụng cho tin mới hoặc nút dịch lại, không backfill lịch sử.

### 8.2. Batching và quota

- DeepL giới hạn tối đa 50 text và 128 KiB body mỗi request. V1 dùng 5–10 tin/batch và ngưỡng an toàn khoảng 96 KiB.
- Group batch theo `targetLanguage`, `sourceLanguage`, profile version và conversation/context tương thích.
- Ghi `billedCharacters` nếu response có sẵn, đồng thời theo dõi usage theo tenant/tháng.
- Dùng reporting tag không chứa PII, ví dụ `chat-inbound`/`chat-outbound` hoặc tenant ID đã hash.
- Có tenant feature flag, quota tháng và kill switch để dừng job nền khi gần/hết ngân sách.

### 8.3. Retry và timeout

- Retry có exponential backoff + jitter với 429, 529, 500, 503 và 504; tôn trọng `Retry-After` nếu có.
- Không retry 400, 403, 413 hoặc 456 (hết quota/limit) một cách tự động.
- Timeout sau khi request đã rời server là trạng thái `UNKNOWN`; không giả định provider chưa tính phí. Không tạo vòng retry vô hạn.
- Log `traceId`, HTTP status, error code và duration; không log nội dung tin nhắn hoặc API key.

## 9. Phạm vi theo giai đoạn

### Phase 0 — Nền tảng và an toàn

- Rotate key, thêm biến môi trường server-side, feature flag tenant và dashboard/telemetry cơ bản.
- Prisma migration additive, không backfill lịch sử.
- Tạo `TranslationModule`, provider adapter và queue riêng.

### Phase 1 — Dịch inbound lazy

- `MessageTranslation`, API batch, worker, Socket event.
- `MessageTranslationCard` và `useViewportMessageTranslations`.
- UI chỉ dịch inbound text trong composer/chat inbox; target mặc định `VI`.

**Tiêu chí:** mở lại một đoạn chat đã dịch không tạo thêm request DeepL cho các tin đã cache.

### Phase 2 — Hồ sơ ngôn ngữ khách

- Thêm field Customer, evidence rules, chip ngôn ngữ ở sidebar và form chỉnh tay trong `CustomerDetailModal`.
- Bỏ qua dịch inbound khi profile VI đã xác nhận.

**Tiêu chí:** chỉnh tay không bao giờ bị auto detection ghi đè.

### Phase 3 — Gửi bản dịch

- Composer option, preview chủ động, trạng thái `translation pending/failed` và audit nội dung gốc/đã gửi.
- Chỉ áp dụng cho composer chính và quick reply trong V1.

**Tiêu chí:** khi dịch lỗi, khách không nhận tin tiếng Việt ngoài ý muốn.

### Phase 4 — Luồng mở rộng

- Glossary/context có kiểm soát, dashboard quota theo tenant, manual retranslate.
- Tin hẹn giờ: dịch và lưu snapshot lúc tạo lịch, không dịch lúc tới giờ.
- Forward: giữ nguyên văn hoặc yêu cầu xác nhận ngôn ngữ ở từng đích.
- AI one-click, gửi sản phẩm và broadcast chỉ bật sau khi có chính sách rõ ràng về ngôn ngữ/chi phí.

## 10. Files dự kiến thay đổi

### Backend

- `backend/prisma/schema.prisma` và migration Prisma mới.
- `backend/src/infra/queue/queue.constants.ts`.
- `backend/src/infra/queue/queue.module.ts`.
- `backend/src/modules/translation/*` (mới).
- `backend/src/modules/inbox/inbox.controller.ts`.
- `backend/src/modules/inbox/inbox.service.ts`.
- `backend/src/modules/inbox/inbox.gateway.ts`.
- `backend/src/modules/inbox/dto/message-response.dto.ts`.
- `backend/src/modules/inbox/dto/send-message.dto.ts`.
- `backend/.env.example` (chỉ key rỗng và mô tả, không chứa secret thật).

### Frontend

- `frontend/src/types/translation.ts` (mới, strict types).
- `frontend/src/hooks/useViewportMessageTranslations.ts` (mới).
- `frontend/src/components/inbox/MessageTranslationCard.tsx` (mới).
- `frontend/src/components/inbox/TranslationComposerControls.tsx` (mới).
- `frontend/src/services/inbox.service.ts`.
- `frontend/src/services/customer.service.ts`.
- `frontend/src/components/customers/CustomerDetailModal.tsx`.
- `frontend/src/app/dashboard/inbox/page.tsx` (chỉ wiring; không dồn toàn bộ logic mới vào file này).

Không thêm virtualizer trong cùng PR với Phase 1. Inbox hiện đã phân trang 20 tin/lần; tách/refactor MessageList là công việc riêng nếu sau này đo được vấn đề hiệu năng.

## 11. Kiểm thử bắt buộc

### Backend

- Cache hit không gọi provider DeepL.
- Hai request đồng thời cho cùng message chỉ tạo một translation/job.
- Tenant/staff/channel không được tạo job cho tin không có quyền đọc.
- Batching đúng target/profile, giới hạn size và mapping response đúng thứ tự.
- Retry/non-retry/timeout/quota theo chính sách.
- `MANUAL` language profile không bị auto overwrite.
- Outbound translated chỉ enqueue `outbound-send` sau khi có `Message.content` đã dịch.
- Lỗi dịch không khiến bridge gửi `originalContent` ngoài ý muốn.

### Frontend

- Observer chỉ enqueue inbound text đang visible, có batch và in-flight dedupe.
- Tin có translation `COMPLETED` render ngay và không gọi API tạo job.
- Loading/completed/failed/skipped card đầy đủ, không layout shift lớn.
- Socket patch đúng cả view hiện tại lẫn cache cuộc hội thoại.
- Đọc lịch sử hoặc prepend tin cũ không bị kéo về cuối chat.
- Composer giữ draft khi dịch lỗi; gửi nguyên văn chỉ xảy ra khi nhân viên chọn rõ ràng.

### Integration/acceptance

- Đo mở chat có 10.000 tin: chỉ tải 20 tin theo API hiện tại và chỉ dịch số bubble vào viewport.
- Đóng/mở lại chat: zero DeepL call cho translation đã `COMPLETED`/`SKIPPED`.
- Nhiều tab cùng xem chat: không có bản dịch trùng hoặc duplicate billing do race condition.
- Feature flag tắt: Inbox hoạt động hoàn toàn theo flow cũ.

## 12. Definition of Done

- [ ] Key đã rotate và không tồn tại trong source/log/frontend.
- [ ] Migration Prisma additive, có index và đã review SQL.
- [ ] TranslationModule, queue, DTO validation, structured logger và unit tests hoàn chỉnh.
- [ ] Bản dịch được persist theo message/language/revision; không có N+1 query.
- [ ] Viewport-only translation, Socket update và scroll stability đạt yêu cầu.
- [ ] Customer language profile có auto detection, manual override và không suy diễn quốc gia.
- [ ] Gửi original/translated rõ ràng, audit được nội dung và không fallback âm thầm.
- [ ] Quota, retry, error state, privacy toggle và monitoring khả dụng.
- [ ] Backend/frontend tests mới đạt coverage mục tiêu; lint và build không lỗi.

## 13. Tài liệu DeepL tham chiếu

- [CORS requests và bảo vệ API key](https://developers.deepl.com/docs/best-practices/cors-requests)
- [Translate Text API](https://developers.deepl.com/api-reference/translate/request-translation)
- [Batch và dịch khối lượng lớn](https://developers.deepl.com/docs/translate/translating-large-volumes)
- [Language detection](https://developers.deepl.com/docs/best-practices/language-detection)
- [Usage, limits và quota](https://developers.deepl.com/docs/resources/usage-limits)
- [Error handling](https://developers.deepl.com/docs/best-practices/error-handling)
- [Glossaries](https://developers.deepl.com/docs/customize/managing-glossaries)
