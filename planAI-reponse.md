# Kế Hoạch Nghiên Cứu & Phát Triển Tính Năng: AI Trợ Lý Phản Hồi Tự Động & Tư Vấn Sản Phẩm Thông Minh (ViChat AI Assistant)

## 📌 Tổng Quan Dự Án & Mục Tiêu Nghiên Cứu

Hệ thống **ViChat** là nền tảng SaaS Quản lý Bán hàng & Chăm sóc Khách hàng Đa kênh (Zalo, Facebook, Telegram). Tính năng **AI Trợ lý Phản hồi Tự động (AI Assistant & Product Advisor)** đóng vai trò là "Bộ não thông minh" 24/7 giúp shop:
1. **Tự động tư vấn sản phẩm thông minh**: Tự động bóc tách nhu cầu của khách hàng (khoảng giá, loại sản phẩm, công năng, loại cửa/vật liệu...), tự động sinh câu lệnh truy vấn dữ liệu từ danh mục **Sản phẩm (Product Catalog)** trong database và phản hồi chính xác 100% giá, ảnh, thông số kỹ thuật.
2. **Hỗ trợ 2 chế độ linh hoạt (HITL - Human-in-the-Loop)**:
   - **Cấp độ L1 (AI Suggest / Draft)**: AI tự soạn sẵn câu trả lời hiển thị trên thanh công cụ chat để nhân viên duyệt nhanh (1-click gửi hoặc sửa).
   - **Cấp độ L2 (AI Auto-Pilot)**: AI tự động phản hồi ngay lập tức cho khách hàng 24/7 theo đúng văn phong shop.
3. **Cấu trúc ngữ cảnh (Context Injection Pipeline) 6 tầng tối ưu**: Ngăn ngừa hoàn toàn hiện tượng ảo giác (hallucination), tiết kiệm tối đa token và bảo đảm AI luôn xưng hô như nhân viên người thật.
4. **Trải nghiệm quản trị & Vận hành mượt mà**: Nâng cấp giao diện Cấu hình AI (`/dashboard/settings/ai`) và màn hình Hộp thư (`/dashboard/inbox`) trực quan, dễ dùng cho cả chủ shop không rành kỹ thuật.

---

## 🔍 Phân Tích & Đánh Giá Giao Diện Cấu Hình AI Hiện Tại (`/dashboard/settings/ai`)

### 1. Đánh giá ưu điểm
- **Giao diện chuẩn phong cách SaaS**: Sử dụng Claymorphism/Glassmorphism hiện đại, hỗ trợ Light/Dark mode.
- **Phân tách 4 tab logic**: Cấu hình AI, Persona, Thử chat (Sandbox), Kịch bản AI (Scenarios).
- **Hỗ trợ đa nhà cung cấp AI**: Claude (Anthropic), OpenAI (GPT-4o), Google Gemini (Gemini 2.0 Flash) với API Key mã hóa.

### 2. Các điểm hạn chế & Điểm cần tối ưu hóa

| Vấn đề trên UI hiện tại | Hạn chế thực tế | Đề xuất tối ưu hóa (UI/UX mới) |
| :--- | :--- | :--- |
| **Chưa có phần Cấu hình Trí thông minh Sản phẩm** | AI không biết lấy data sản phẩm từ đâu, không thể tùy chỉnh danh mục nào được phép tư vấn. | Thêm tab/block **"Dữ liệu Sản phẩm & Bán hàng"**: Toggle bật tra cứu kho, chọn danh mục ưu tiên, cấu hình mức độ ưu tiên hàng nổi bật (`isFeatured`), số lượng SP tối đa gửi kèm. |
| **Chỉnh sửa Persona bằng Markdown thuần gây khó cho người dùng** | Chủ shop không biết cú pháp Markdown dễ làm hỏng format prompt hệ thống. | Thiết kế **Visual Persona Builder (Chế độ Trực quan)**: Form điền từng mục (Tên xưng hô, Giọng điệu, Chính sách bảo hành/đổi trả, Quy tắc chốt cọc) song song với tab **Raw Markdown** cho chuyên gia. |
| **Thiếu Cấu hình Giả lập Người thật & An toàn** | AI trả lời ngay tức thì (< 1s) khách sẽ biết ngay là bot; hoặc khi khách chửi mắng bot vẫn cãi. | Thêm cài đặt: **Độ trễ gõ phím tự nhiên (Typing Delay Simulation 2-5s)** và **Cơ chế Handover**: Khi khách bức xúc hoặc yêu cầu gặp người thật ➔ Tự tắt L2, gắn nhãn `Cần hỗ trợ` và rung chuông báo nhân viên. |
| **Sandbox thử chat còn mock tĩnh** | Chỉ `setTimeout` với 2 câu if-else đơn giản, không phản ánh đúng prompt thực tế và không thấy được AI truy vấn sản phẩm ra sao. | Nâng cấp **Live Sandbox**: Kết nối LLM thật và Live DB Sản phẩm, có toggle **"Xem luồng suy luận & Tool Calling"** (hiển thị AI đã tìm sản phẩm nào, giá bao nhiêu, tốn bao nhiêu token). |
| **Kịch bản (Scenario) chỉ match từ khóa cứng** | Nếu khách gõ sai chính tả hoặc dùng từ đồng nghĩa thì kịch bản không kích hoạt. | Hỗ trợ 2 chế độ: **Từ khóa chính xác (Exact Keyword)** và **Ý định thông minh (Semantic Intent)**. |

---

## 🧠 Nghiên Cứu Chuyên Sâu: Cơ Chế AI Tự Truy Vấn Sản Phẩm (Function Calling / Tool Calling)

### 1. Tại sao KHÔNG NÊN nhồi toàn bộ danh mục sản phẩm vào Prompt?
- **Tràn Context & Tốn chi phí Token**: Một shop có từ vài chục đến hàng nghìn sản phẩm, nhồi hết vào system prompt sẽ tiêu tốn hàng nghìn token cho mỗi tin nhắn.
- **Dữ liệu lỗi thời (Stale Data)**: Giá bán, hàng tồn, trạng thái đang bán (`isSelling`) thay đổi trong database nhưng file prompt chưa kịp sửa sẽ dẫn đến AI tư vấn sai giá.
- **Dễ Ảo giác (Hallucination)**: LLM có xu hướng tự "chế" ra tính năng hoặc râu ông nọ cắm cằm bà kia giữa các model sản phẩm tương tự nhau.

### 2. Giải pháp Kiến trúc: Function Calling / Real-time Tool Calling Engine

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Khách hàng (Zalo/FB/Telegram)
    participant Channel as Channel Bridge / Webhook
    participant Inbox as InboxService
    participant AI as AiEngineService
    participant LLM as LLM Provider (Gemini/OpenAI/Claude)
    participant DB as Prisma / PostgreSQL (Product)

    Customer->>Channel: "Shop có khóa vân tay cửa nhôm nào dưới 3 triệu không?"
    Channel->>Inbox: receiveInboundMessage()
    Inbox->>AI: generateReply(conversationId, message)
    AI->>LLM: Gửi Prompt 6 tầng + Khai báo Tool `search_products`
    Note over LLM: LLM phân tích câu hỏi và sinh Tool Call
    LLM-->>AI: Call Tool: search_products({ category: 'Cửa nhôm', maxPrice: 3000000, features: ['Vân tay'] })
    AI->>DB: Prisma Query Sản phẩm theo tenantId, isSelling=true, price <= 3tr...
    DB-->>AI: Trả về 2 Sản phẩm phù hợp nhất (Kasa K30, Việt Tiệp 0401)
    AI->>LLM: Gửi kết quả DB Tool Output vào context
    LLM-->>AI: Trả về câu trả lời tự nhiên + Danh sách Product IDs đính kèm
    AI->>Inbox: Lưu tin nhắn AI (isAiGenerated: true, metadata: { productIds: [...] })
    Inbox->>Customer: Gửi tin nhắn tư vấn + Thẻ Sản Phẩm (Ảnh, Giá, Nút Mua)
```

### 3. Định nghĩa Tool Search Products (JSON Schema)

```typescript
export const PRODUCT_SEARCH_TOOL = {
  name: 'search_products',
  description: 'Tìm kiếm sản phẩm trong kho của shop theo nhu cầu của khách hàng (loại cửa, mức giá, tính năng, tên model).',
  parameters: {
    type: 'object',
    properties: {
      keyword: { type: 'string', description: 'Từ khóa tìm kiếm (tên sản phẩm, mã model, hãng sx)' },
      categoryGroup: { type: 'string', description: 'Danh mục sản phẩm (ví dụ: Khóa cửa nhôm, Khóa cửa gỗ, Khóa vân tay...)' },
      minPrice: { type: 'number', description: 'Mức giá thấp nhất (VND)' },
      maxPrice: { type: 'number', description: 'Mức giá cao nhất (VND)' },
      unlockFeatures: {
        type: 'array',
        items: { type: 'string' },
        description: 'Tính năng mở khóa yêu cầu: Vân tay, Thẻ từ, Mã số, App điện thoại, Face 3D, Chìa cơ'
      },
      onlyFeatured: { type: 'boolean', description: 'Chỉ tìm sản phẩm nổi bật đang khuyến mãi' },
    },
  },
};
```

---

## 🏗️ Cấu Trúc Đưa Vào AI: Context Injection Pipeline 6 Tầng

Để AI phản hồi chuẩn xác, không bị lạc đề và mang đậm phong cách người thật của shop, context được xây dựng theo **Pipeline 6 tầng độc lập**:

```mermaid
graph TD
    A[Tầng 1: Master Identity & Safety Guardrails] --> G[Prompt Hợp Nhất Context Injection]
    B[Tầng 2: Shop Persona & Account Identity] --> G
    C[Tầng 3: Dynamic Customer Profile] --> G
    D[Tầng 4: Toolset / Real-time Product Catalog] --> G
    E[Tầng 5: Scenarios & Exact FAQ Overrides] --> G
    F[Tầng 6: Sliding Conversation History Window] --> G
    G --> H[LLM Inference Engine]
```

### Chi tiết 6 tầng:
1. **Tầng 1: Master Identity & Guardrails (Quy tắc Tuyệt Mật & Cố định)**:
   - Danh tính: Bạn là nhân viên tư vấn người thật của cửa hàng (xưng *em*, gọi khách là *anh/chị*).
   - Tuyệt đối cấm nhận mình là AI, Robot, ChatGPT hay Bot tự động.
   - Khi khách hỏi "Em tên gì / Ở đâu?", trả lời theo thông tin cấu hình shop.
   - Phong cách Tiếng Việt tự nhiên: 1-3 câu/tin nhắn, tối đa 50 từ/tin, dùng emoji vừa phải, câu từ ấm áp, lễ phép.
2. **Tầng 2: Shop Persona & Account Overrides (Tính cách & Thương hiệu)**:
   - Thông tin cửa hàng: Tên shop, hotline, địa chỉ showroom, chính sách đổi trả (lỗi 1 đổi 1 trong 30 ngày), chính sách bảo hành (24 tháng tận nơi), chính sách vận chuyển (freeship toàn quốc).
   - Khẩu khí theo từng tài khoản Zalo / Kênh liên kết.
3. **Tầng 3: Dynamic Customer CRM Context (Cá nhân hóa theo khách hàng)**:
   - Tên khách hàng (hoặc tên hiển thị trên Zalo/FB), giới tính, số điện thoại (nếu có).
   - Giai đoạn mua hàng hiện tại (Mới, Đã tư vấn, Đã báo giá, Khách quen).
   - Nhãn khách hàng (`Khách VIP`, `Quan tâm khóa nhôm`, `Cần gấp`).
   - Lịch sử sản phẩm đã từng xem hoặc trao đổi trước đó.
4. **Tầng 4: Toolset & Live Product Catalog Access (Dữ liệu Động)**:
   - Khai báo tool `search_products`, `get_product_details`.
   - Cung cấp danh sách các danh mục sản phẩm chính và top 5 sản phẩm nổi bật (`isFeatured = true`) làm gợi ý khởi đầu.
5. **Tầng 5: Scenarios & Fallback Rules (Kịch bản Cứng)**:
   - Khớp từ khóa nhanh để trả lời chuẩn các thông tin nhạy cảm: Số tài khoản ngân hàng nhận cọc, hotline sự cố khẩn cấp ngoài giờ.
6. **Tầng 6: Sliding Conversation History (Lịch sử Hội thoại N tin gần nhất)**:
   - Lấy N tin nhắn gần nhất (mặc định 20-30 tin) sắp xếp theo trình tự thời gian, gán đúng role `user` (khách) và `assistant` (nhân viên/AI).

---

## 🗄️ Thiết Kế Cơ Sở Dữ Liệu & Prisma Migrations

Tuân thủ nghiêm ngặt **Prisma ORM & Database Safety Rules** trong `.agents/AGENTS.md`:

### 1. Bổ sung Models vào `backend/prisma/schema.prisma`

```prisma
// ── AI Assistant Module ──────────────────────

model AiConfig {
  id                     String   @id @default(uuid())
  tenantId               String   @unique
  tenant                 Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  
  // Master switch
  masterEnabled          Boolean  @default(false)
  
  // Provider & Credentials
  provider               String   @default("gemini") // gemini, openai, claude
  encryptedApiKey        String?  // AES-256-GCM encrypted
  model                  String   @default("gemini-2.0-flash")
  
  // Behaviors & HITL
  contextMessageCount    Int      @default(30)
  autoReplyLevel         String   @default("L1") // L1: Suggest/Draft, L2: Auto-send
  typingDelayMinSeconds  Int      @default(2)
  typingDelayMaxSeconds  Int      @default(5)
  handoverOnComplaint    Boolean  @default(true) // Tự chuyển người thật khi khách phàn nàn
  
  // Product Catalog Grounding
  productSearchEnabled   Boolean  @default(true)
  maxProductResults      Int      @default(3)
  prioritizeFeatured     Boolean  @default(true)
  allowedCategories      String[] @default([]) // Empty = tất cả danh mục
  
  // Exclusions
  excludedPipelineStages String[] @default(["closed", "lost"])
  excludedTags           Int[]    @default([]) // Tag IDs
  
  // Auto KB Curate
  autoKbEnabled          Boolean  @default(false)
  cronHour               String   @default("23:00")
  costCapPerDay          Float    @default(0.5)
  minMessagesPerConv     Int      @default(10)
  lookbackHours          Int      @default(24)

  createdAt              DateTime @default(now())
  updatedAt              DateTime @updatedAt

  @@index([tenantId])
}

model AiPersona {
  id           String   @id @default(uuid())
  tenantId     String
  scope        String   @default("shared") // "shared", "base", "channel"
  channelId    String?  // Gắn riêng với 1 channel nếu scope="channel"
  name         String
  rolePrompt   String   @db.Text
  tonePrompt   String   @db.Text
  policyPrompt String   @db.Text
  rawMarkdown  String?  @db.Text
  version      Int      @default(1)
  isActive     Boolean  @default(true)
  createdBy    String?
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@unique([tenantId, scope, channelId])
  @@index([tenantId])
}

model AiScenario {
  id          String   @id @default(uuid())
  tenantId    String
  name        String
  matchType   String   @default("keyword") // "keyword" | "semantic"
  keywords    String[] @default([])
  answer      String   @db.Text
  channelId   String?  // null = all channels
  priority    Int      @default(0)
  isActive    Boolean  @default(true)
  createdBy   String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([tenantId, isActive, priority])
}

model AiAuditLog {
  id               String   @id @default(uuid())
  tenantId         String
  conversationId   String
  customerId       String?
  channelId        String?
  provider         String
  model            String
  level            String   // L1, L2
  promptTokens     Int      @default(0)
  completionTokens Int      @default(0)
  totalCostUsd     Float    @default(0)
  latencyMs        Int      @default(0)
  toolCalls        Json?    // Chi tiết câu lệnh query SP và tham số
  matchedScenarioId String?
  generatedReply   String   @db.Text
  status           String   @default("sent") // "suggested", "sent", "rejected", "edited", "failed"
  errorMessage     String?
  createdAt        DateTime @default(now())

  @@index([tenantId, conversationId, createdAt])
  @@index([tenantId, createdAt])
}
```

---

## 🎨 Thiết Kế Giao Diện Người Dùng (UI/UX)

### 1. Trang Cấu Hình AI (`/dashboard/settings/ai`)
Được cơ cấu lại thành 5 Tab chuyên nghiệp:

```
[ ⚙️ Cấu hình chung ]  [ 📦 Dữ liệu Sản phẩm ]  [ 🎭 Persona & Giọng văn ]  [ 📜 Kịch bản & Loại trừ ]  [ 🧪 Thử chat & Sandbox ]
```

1. **Tab 1: Cấu hình chung (General & Models)**:
   - Master Switch kích hoạt AI toàn hệ thống.
   - Provider Card (Claude, OpenAI, Gemini): Nhập API Key (có toggle ẩn/hiện, nút Test Key ngay), chọn Model, thiết lập mức độ mặc định (L1 Gợi ý / L2 Tự động).
   - Độ trễ phản hồi tự nhiên (Typing delay slider 2s - 5s).
   - Quy tắc Handover tự động khi khách giận dữ hoặc yêu cầu gặp người thật.
2. **Tab 2: Dữ liệu Sản phẩm & Bán hàng (Product Catalog Grounding)**:
   - Toggle: "Cho phép AI tự động tra cứu danh mục Sản phẩm".
   - Chọn các danh mục sản phẩm cho phép AI tư vấn (hoặc Tất cả).
   - Toggle: "Ưu tiên gợi ý sản phẩm Nổi bật (`isFeatured`)".
   - Số lượng sản phẩm tối đa AI được gợi ý kèm thẻ trong 1 lượt (Mặc định: 3 SP).
   - Hướng dẫn AI cách báo giá (báo giá bán kèm giá gốc khuyến mãi).
3. **Tab 3: Persona & Giọng văn (Tone & Identity)**:
   - Chuyển đổi giữa **Trực quan (Form Builder)** và **Raw Markdown**.
   - Form Builder gồm các ô trực quan:
     - *Vai trò*: Bạn là nhân viên bán hàng của shop [Tên Shop].
     - *Xưng hô & Giọng điệu*: Xưng em, gọi anh/chị, lịch sự, ngắn gọn.
     - *Chính sách bán hàng*: Giao hàng, đổi trả, bảo hành, phương thức thanh toán.
   - Danh sách Persona theo từng tài khoản Zalo / Kênh liên kết.
4. **Tab 4: Kịch bản & Luật loại trừ (Scenarios & Exclusions)**:
   - Danh sách Kịch bản trả lời nhanh theo từ khóa / ý định.
   - Chọn Pipeline Stages và Tags không cho phép AI trả lời (ví dụ: `VIP`, `Đã chốt`, `Khách khiếu nại`).
5. **Tab 5: Thử chat Sandbox & Trình gỡ lỗi (AI Sandbox & Debugger)**:
   - Khung chat tương tác thời gian thực với model AI thật và database sản phẩm thật.
   - Cột bên phải: **Live Inspector** hiển thị chi tiết:
     - Prompt hoàn chỉnh đã gửi cho AI.
     - Tool Calls (Câu lệnh AI đã truy vấn vào bảng Sản phẩm).
     - Token & Chi phí tạm tính (USD).

### 2. Màn Hình Hộp Thư Chat (`/dashboard/inbox`)
- **Khi ở chế độ L1 (Suggest/Draft)**:
  - Khi khách gửi tin nhắn, phía trên ô nhập liệu xuất hiện **AI Suggestion Box** với nền tím pastel mờ lung linh:
    > ✨ **AI gợi ý trả lời:** *"Dạ khóa vân tay Kasa K30 bên em giá 2.900.000đ rất hợp với cửa nhôm của anh/chị, có vân tay + thẻ từ ạ."*
    > 
    > [✓ Gửi ngay]  [✏️ Chèn vào ô soạn]  [🔄 Tạo lại]  [✕ Bỏ qua]
- **Khi ở chế độ L2 (Auto-send)**:
  - Tin nhắn AI tự động gửi sẽ có icon nhỏ 🤖 và tag `AI Bot (Gemini 2.0)` hiển thị tinh tế ở footer tin nhắn để nhân viên dễ dàng theo dõi và can thiệp bất cứ lúc nào.
  - Hỗ trợ hiển thị **Thẻ Sản Phẩm Tương Tác (Product Card Preview)** gồm ảnh, mã SP, giá và nút gửi nhanh.

---

## 🛠️ Lộ Trình Triển Khai Chi Tiết (Step-by-Step Implementation Roadmap)

### Bước 1: Database Migration & Entities
- Cập nhật `backend/prisma/schema.prisma` thêm các model `AiConfig`, `AiPersona`, `AiScenario`, `AiAuditLog`.
- Tạo migration Prisma an toàn: `npx prisma migrate dev --name add_ai_assistant_and_product_grounding`.

### Bước 2: Xây Dựng Backend Module AI (`backend/src/modules/ai/`)
- **Module Structure**:
  - `ai.module.ts`: Import `ProductModule`, `ChannelModule`, `CustomerModule`, `TagModule`.
  - `ai.controller.ts`: Các REST endpoint CRUD cấu hình, persona, scenario, test connection, sandbox chat.
  - `ai.service.ts`: Quản lý cấu hình, persona, scenario, audit log.
  - `engine/ai-engine.service.ts`: Bộ não điều phối Context Pipeline 6 tầng, gọi LLM, xử lý Tool Calling.
  - `engine/providers/`: Adapter cho Google Gemini (`@google/genai` hoặc native fetch), OpenAI, Anthropic Claude.
  - `engine/tools/product-search.tool.ts`: Thực thi Prisma queries tìm kiếm sản phẩm theo tham số từ LLM.
- **Unit Tests (`*.spec.ts`)**: Viết Jest unit tests bao phủ 100% các case: test API key, build prompt 6 tầng, execute tool search product, sinh câu trả lời L1/L2.

### Bước 3: Tích Hợp Real-time Vào `InboxService`
- Trong `inbox.service.ts` tại hàm `receiveInboundMessage`:
  - Kiểm tra điều kiện Master Enabled, Channel AI Enabled, Exclusion Stages/Tags.
  - Nếu thỏa mãn: Gọi `aiEngineService.processInboundMessage()`.
  - Nếu chế độ L1: Bắn socket event `ai_suggestion_ready` về cho client.
  - Nếu chế độ L2: Mô phỏng typing delay rồi tự động gọi `sendMessage()` kèm cờ `isAiGenerated: true`.

### Bước 4: Nâng Cấp Frontend Settings UI (`frontend/src/app/dashboard/settings/ai/page.tsx`)
- Tái cấu trúc thành 5 tabs hiện đại, mượt mà.
- Bổ sung Product Grounding Settings, Visual Persona Editor, Scenario Builder, Live Sandbox with Inspector.

### Bước 5: Nâng Cấp Frontend Inbox UI (`frontend/src/app/dashboard/inbox/page.tsx`)
- Bổ sung AI Suggestion Bar (L1) trên ô soạn thảo tin nhắn.
- Hiển thị badge AI trên tin nhắn do bot gửi.
- Hỗ trợ hiển thị Product Card tương tác trong luồng chat.

---

## 🧪 Kế Hoạch Kiểm Thử & Đảm Bảo Chất Lượng (Verification Plan)

### 1. Automated Unit & Integration Tests
- Chạy backend test:
  ```powershell
  cd backend; npm test -- src/modules/ai
  ```
- Kiểm thử các test cases chính:
  - Cấu hình API key sai ➔ Báo lỗi rõ ràng, không làm crash app.
  - Khách hỏi về sản phẩm có trong DB ➔ AI gọi đúng tool `search_products` và trích xuất đúng thông tin.
  - Khách hỏi câu hỏi ngoài lề / không có sản phẩm ➔ AI từ chối khéo léo hoặc báo nhân viên hỗ trợ.
  - Khách thuộc tag bị loại trừ ➔ AI hoàn toàn không can thiệp.

### 2. Manual End-to-End Verification
- **Test Sandbox**: Chat thử nghiệm với các câu hỏi:
  - *"Tư vấn cho mình khóa cửa nhôm Xingfa dưới 4 triệu"* ➔ Kiểm tra AI có tìm đúng sản phẩm trong bảng `Product` không.
  - *"Shop có chính sách bảo hành thế nào?"* ➔ Kiểm tra AI có bám sát Persona không.
- **Test Hộp thư Thực tế**: Nhắn tin thử từ Zalo/Facebook/Telegram test và quan sát cả 2 luồng L1 và L2.
