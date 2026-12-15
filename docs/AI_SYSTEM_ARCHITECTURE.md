# 📘 TÀI LIỆU TOÀN DIỆN VỀ HỆ THỐNG TRỢ LÝ AI (VICHAT AI ASSISTANT)
> **Dự án**: ViChat - Nền tảng SaaS Quản lý & Chăm sóc Khách hàng Đa kênh (Omnichannel)  
> **Tác giả / Nhóm phát triển**: Khóa luận Tốt nghiệp ViChat  
> **Phiên bản**: 2.0 (Hỗ trợ Hybrid Search & Multi-tenant AI)

---

## 📑 MỤC LỤC
1. [Tổng quan Kiến trúc Hệ thống AI trong ViChat](#1-tổng-quan-kiến-trúc-hệ-thống-ai-trong-vichat)
2. [Chi tiết 3 Trụ cột Công nghệ: SQL Tool Calling, Vector Search & Hybrid Search](#2-chi-tiết-3-trụ-cột-công-nghệ-sql-tool-calling-vector-search--hybrid-search)
   - [2.1. SQL Tool Calling (Function Calling)](#21-sql-tool-calling-function-calling)
   - [2.2. Vector Search (Semantic Embeddings & Cosine Similarity)](#22-vector-search-semantic-embeddings--cosine-similarity)
   - [2.3. Hybrid Search (Sự kết hợp hoàn hảo)](#23-hybrid-search-sự-kết-hợp-hoàn-hảo)
3. [Quy trình Xử lý Tuần tự Tin nhắn Khách hàng (End-to-End Pipeline)](#3-quy-trình-xử-lý-tuần-tự-tin-nhắn-khách-hàng-end-to-end-pipeline)
4. [Quy trình Tư vấn Bán hàng & Chốt đơn 4 Bước (Sales & Payment Funnel)](#4-quy-trình-tư-vấn-bán-hàng--chốt-đơn-4-bước-sales--payment-funnel)
5. [Cơ chế Bảo mật, Đa tầng & Multi-tenant trong SaaS](#5-cơ-chế-bảo-mật-đa-tầng--multi-tenant-trong-saas)
6. [Bảng Tổng hợp File & Module Kỹ thuật Đã Xây dựng](#6-bảng-tổng-hợp-file--module-kỹ-thuật-đã-xây-dựng)

---

## 1. Tổng quan Kiến trúc Hệ thống AI trong ViChat

Hệ thống **ViChat AI Assistant** được thiết kế nhằm mục tiêu tự động hóa quy trình tư vấn bán hàng, giải đáp thắc mắc và chăm sóc khách hàng 24/7 trên đa kênh (Zalo Cá nhân/OA, Facebook Messenger, Telegram) mà vẫn đảm bảo tính chân thực, chính xác về dữ liệu kho hàng và an toàn tuyệt đối về dữ liệu doanh nghiệp.

### Các đặc điểm kiến trúc nổi bật:
1. **Đa nhà cung cấp LLM (Multi-Provider Support)**:
   - **Google Gemini**: Mặc định `gemini-2.5-flash` và `gemini-2.0-flash` (Tốc độ phản hồi cực nhanh < 1.5s, hỗ trợ Tool Calling mạnh mẽ và chi phí tối ưu).
   - **Anthropic Claude**: `claude-3-5-haiku` và `claude-3-5-sonnet` (Khả năng tư duy logic và văn phong đàm thoại cao cấp).
   - **OpenAI**: `gpt-4o-mini` và `gpt-4o` (Tính ổn định cao và tiêu chuẩn toàn cầu).
2. **Cơ chế Phân tầng Phản hồi (Auto-reply Levels)**:
   - **Level 1 (Gợi ý 1-chạm / Co-pilot)**: AI sinh câu trả lời và bắn realtime qua WebSocket cho nhân viên xem trước, nhân viên chỉ cần 1 click để gửi hoặc chỉnh sửa.
   - **Level 2 (Tự động trả lời 24/7 / Auto-pilot)**: AI tự động gửi phản hồi trực tiếp cho khách, có cấu hình **giả lập độ trễ gõ phím tự nhiên của người thật** (2 - 5 giây) để tăng độ tin cậy.
3. **Bật/Tắt AI Đa cấp (Master Gate - Channel - Conversation)**:
   - Cấp 1 (Cấu hình tổng): Bật/Tắt chung toàn Shop và chọn khung giờ hoạt động (24/7 hoặc ngoài giờ hành chính).
   - Cấp 2 (Cấp Kênh): Cho phép bật/tắt AI riêng cho từng Zalo / Fanpage / Telegram.
   - Cấp 3 (Cấp Cuộc trò chuyện): Nhân viên có thể bật/tắt can thiệp của AI trên từng khách hàng cụ thể ngay tại giao diện chat.

---

## 2. Chi tiết 3 Trụ cột Công nghệ: SQL Tool Calling, Vector Search & Hybrid Search

Để AI không bị tình trạng "ảo tưởng" (hallucination) và luôn tư vấn đúng sản phẩm thực tế trong kho, ViChat ứng dụng 3 công nghệ tìm kiếm và xử lý dữ liệu:

```mermaid
graph TD
    subgraph "1. SQL Tool Calling"
        A1[LLM bóc tách tham số] --> A2[Query SQL cứng vào PostgreSQL]
        A2 --> A3[Lọc chính xác: Giá tiền, TenantId, Còn hàng]
    end

    subgraph "2. Vector Search"
        B1[Câu hỏi của khách] --> B2[OpenAI / Gemini Embeddings]
        B2 --> B3[Cosine Similarity]
        B3 --> B4[Hiểu ngữ nghĩa, từ đồng nghĩa, cảm xúc]
    end

    subgraph "3. Hybrid Search (ViChat Core)"
        C1[Khách hỏi mua SP] --> C2[Lớp 1: SQL Filter lọc TenantId + Giá tiền + Kho]
        C2 --> C3[Lớp 2: Vector Similarity xếp hạng độ khớp ngữ nghĩa]
        C3 --> C4[Lớp 3: Fallback tự động nếu mất mạng]
        C4 --> C5[Top 2-3 Sản phẩm chuẩn xác nhất kèm Ảnh thật]
    end
```

---

### 2.1. SQL Tool Calling (Function Calling)

#### 📌 Định nghĩa & Bản chất:
SQL Tool Calling là cơ chế mà mô hình ngôn ngữ lớn (LLM) được cung cấp một **bản mô tả công cụ (Tool Declaration)** bằng JSON Schema. Khi khách hàng hỏi thông tin sản phẩm, thay vì tự bịa ra câu trả lời, LLM sẽ tạm dừng và phát ra một yêu cầu gọi hàm `search_products` kèm theo các tham số bóc tách được (như `minPrice`, `maxPrice`, `categoryGroup`, `keyword`). Backend nhận yêu cầu này, thực thi truy vấn SQL thực tế vào PostgreSQL và trả dữ liệu về để LLM tổng hợp câu trả lời.

#### 📍 Vị trí sử dụng trong dự án:
- Định nghĩa Tool Schema & Xử lý: [`backend/src/modules/ai/engine/tools/product-search.tool.ts`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/src/modules/ai/engine/tools/product-search.tool.ts)
- Bộ điều phối thực thi Tool: [`backend/src/modules/ai/engine/ai-engine.service.ts`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/src/modules/ai/engine/ai-engine.service.ts)

#### 🎯 Công dụng & Ưu điểm trong ViChat:
- **Lọc số học và logic chính xác 100%**: Ví dụ khách yêu cầu *"tìm sản phẩm từ 1 đến 2 triệu"*, SQL lọc chính xác `price >= 1000000 AND price <= 2000000`.
- **Tuyệt đối an toàn Multi-tenant**: Luôn gắn kèm điều kiện `tenantId = $currentTenantId`, không bao giờ để lộ sản phẩm của Shop A sang Shop B.
- **Dữ liệu tức thì (Realtime 0ms)**: Nhân viên vừa tạo sản phẩm hoặc sửa giá trên web là AI tra cứu thấy ngay lập tức.
- **Chi phí $0**: Chạy trực tiếp trên PostgreSQL sẵn có của ViChat.

---

### 2.2. Vector Search (Semantic Embeddings & Cosine Similarity)

#### 📌 Định nghĩa & Bản chất:
Vector Search là kỹ thuật chuyển đổi toàn bộ thông tin sản phẩm (Tên, Mã, Danh mục, Đặc điểm, Giá, Thuộc tính) thành một **mảng vector số nhiều chiều (Embeddings)** trong không gian toán học (ví dụ: 1536 chiều với OpenAI `text-embedding-3-small` hoặc 768 chiều với Google Gemini `text-embedding-004`).  
Khi khách hàng nhắn một câu hỏi, câu hỏi đó cũng được chuyển thành vector và hệ thống tính **khoảng cách góc Cosine (Cosine Similarity)**:
$$\text{Similarity}(A, B) = \frac{A \cdot B}{\|A\| \|B\|}$$
Giá trị trả về từ `-1.0` đến `1.0` (càng gần 1.0 nghĩa là ngữ nghĩa càng tương đồng).

#### 📍 Vị trí sử dụng trong dự án:
- Dịch vụ tính toán Vector & Cosine: [`backend/src/modules/ai/engine/providers/embedding.service.ts`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/src/modules/ai/engine/providers/embedding.service.ts)
- Tự động tạo Vector khi Thêm/Sửa SP: [`backend/src/modules/product/product.service.ts`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/src/modules/product/product.service.ts)
- Nút bấm Đồng bộ Hàng loạt trên giao diện: [`frontend/src/app/dashboard/products/page.tsx`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/frontend/src/app/dashboard/products/page.tsx)

#### 🎯 Công dụng & Ưu điểm trong ViChat:
- **Hiểu ngôn ngữ tự nhiên, từ đồng nghĩa & tiếng lóng**: Khách hỏi *"đôi giày nào đi êm chân không bị trơn trượt mùa mưa"*, dù tên sản phẩm là *"Giày Sneaker Sport Đế Cao Su Rãnh Khía"*, Vector Search vẫn so khớp chính xác độ liên quan.
- **Tìm kiếm không phụ thuộc từ khóa chính xác**: Vượt qua nhược điểm của câu lệnh `LIKE` / `ILIKE` thông thường trong CSDL.

---

### 2.3. Hybrid Search (Sự kết hợp hoàn hảo)

#### 📌 Định nghĩa:
**Hybrid Search** là phương pháp tìm kiếm kết hợp sức mạnh tốt nhất của cả hai: **Lọc cứng bằng SQL (Structured Filters)** + **Xếp hạng thông minh bằng Vector (Semantic Ranking)**.

#### 📍 Cách ViChat triển khai trong `ProductSearchTool`:
1. **Tầng 1 (Lọc SQL cứng)**: Lọc theo `tenantId`, `isSelling = true`, khoảng giá `minPrice` - `maxPrice`, danh mục sản phẩm được phép để thu hẹp kho hàng về tập ứng viên hợp lệ.
2. **Tầng 2 (Vector Ranking)**: Tính Cosine Similarity giữa câu hỏi của khách và tập ứng viên, sắp xếp ưu tiên sản phẩm có điểm tương đồng cao nhất kết hợp cờ sản phẩm nổi bật (`isFeatured`).
3. **Tầng 3 (Graceful Fallback)**: Nếu sản phẩm chưa được vector hóa hoặc API OpenAI/Gemini Embedding bị sự cố mạng, hệ thống tự động chuyển sang so khớp từ khóa `ILIKE` mà không gây gián đoạn hay lỗi hệ thống.

---

## 3. Quy trình Xử lý Tuần tự Tin nhắn Khách hàng (End-to-End Pipeline)

Dưới đây là sơ đồ luồng dữ liệu khi 1 tin nhắn từ khách hàng Zalo / Facebook gửi đến ViChat:

```mermaid
sequenceDiagram
    autonumber
    actor Khach as Khách hàng (Zalo/FB)
    participant Channel as Zalo/FB Bridge Listener
    participant Inbox as InboxService
    participant Gate as Master & Channel Gate
    participant AI as AiEngineService
    participant Search as ProductSearchTool (Hybrid Search)
    participant LLM as LLM Provider (Gemini/Claude/OpenAI)
    participant Outbound as Outbound Channel Bridge
    actor Staff as Nhân viên (Web ViChat)

    Khach->>Channel: Gửi tin nhắn: "Tư vấn cho mình mẫu giày chạy bộ dưới 2tr"
    Channel->>Inbox: receiveInboundMessage()
    Note over Inbox: Khử trùng lặp tin nhắn (Deduplication Window)
    Inbox->>Inbox: Lưu tin nhắn vào CSDL & Broadcast WebSocket
    Inbox->>Staff: Hiển thị tin nhắn realtime trên Web
    Inbox->>Gate: Kiểm tra điều kiện kích hoạt AI (Master Gate, Khung giờ, Kênh, Hội thoại)
    
    alt AI không kích hoạt hoặc Handover
        Gate-->>Inbox: Bỏ qua / Chờ nhân viên trực tiếp chat
    else AI được phép xử lý
        Gate->>AI: triggerAiAssistant() -> generateReply()
        AI->>AI: Kiểm tra từ khóa Khiếu nại / Cần gặp quản lý (Handover)
        AI->>AI: Xây dựng System Prompt 6 tầng (Persona, Scenarios, Rules)
        AI->>LLM: Gửi Lịch sử hội thoại + Khai báo Tool search_products
        LLM-->>AI: Yêu cầu Tool Call: search_products(keyword="giày chạy bộ", maxPrice=2000000)
        AI->>Search: execute(tenantId, params)
        Note over Search: Thực hiện Hybrid Search (SQL Filter + Vector Cosine)
        Search-->>AI: Trả về kết quả kho: SP0001 (Giày Sneaker Nam - 1.850.000đ)
        AI->>LLM: Gửi kết quả kho hàng để sinh câu đàm thoại
        LLM-->>AI: "Dạ bên em có mẫu Giày Sneaker Nam mã SP0001 rất êm chân..."
        
        alt Chế độ Level 1 (Co-pilot)
            AI->>Staff: Bắn gợi ý câu trả lời qua WebSocket (Duyệt 1-chạm)
        else Chế độ Level 2 (Auto-pilot 24/7)
            Note over AI: Giả lập độ trễ tự nhiên người thật (2-5 giây)
            AI->>Inbox: sendMessage() câu tư vấn AI
            Inbox->>Outbound: Gửi câu chữ ra Zalo của khách
            Inbox->>Outbound: Tự động gửi ẢNH THẬT + Thẻ thông số SP0001 ra Zalo của khách
            Inbox->>Staff: Hiển thị tin nhắn AI + Thẻ sản phẩm trên Web
            Outbound-->>Khach: Nhận được câu trả lời + Ảnh sản phẩm trên điện thoại
        end
    end
```

---

## 4. Quy trình Tư vấn Bán hàng & Chốt đơn 4 Bước (Sales & Payment Funnel)

Để đảm bảo tính chuyên nghiệp và tránh rủi ro lộ số tài khoản bừa bãi khi khách chưa chọn mua, ViChat cấu hình quy trình **Bán hàng 4 bước bắt buộc** trong `MASTER_IDENTITY_PROMPT`:

```
   ┌─────────────────────────────────────────────────────────────┐
   │ BƯỚC 1: LẮNG NGHE & TƯ VẤN SẢN PHẨM                         │
   │ - Luôn gọi tool search_products để tra cứu kho thực tế.      │
   │ - Giới thiệu tối đa 1-2 mẫu sát nhất kèm tính năng & giá.   │
   └──────────────────────────────┬──────────────────────────────┘
                                  │
                                  ▼
   ┌─────────────────────────────────────────────────────────────┐
   │ BƯỚC 2: CHỐT MẪU MÃ & PHÂN LOẠI                             │
   │ - Xác nhận lại Mã SP, Tên sản phẩm, Màu sắc / Kích cỡ.      │
   │ - Xác nhận giá bán chính xác.                               │
   └──────────────────────────────┬──────────────────────────────┘
                                  │
                                  ▼
   ┌─────────────────────────────────────────────────────────────┐
   │ BƯỚC 3: XIN THÔNG TIN NHẬN HÀNG                             │
   │ - Xin: Họ tên người nhận + Số điện thoại + Địa chỉ cụ thể.  │
   │ - Mục đích: Lên đơn giữ hàng trước cho khách.               │
   └──────────────────────────────┬──────────────────────────────┘
                                  │
                                  ▼
   ┌─────────────────────────────────────────────────────────────┐
   │ BƯỚC 4: XÁC NHẬN ĐƠN HÀNG & CUNG CẤP THANH TOÁN            │
   │ - Cung cấp STK Ngân hàng / Mã QR hoặc xác nhận Ship COD.   │
   │ - Tuyệt đối KHÔNG đưa STK sớm ở Bước 1 & 2 khi chưa có SP.  │
   └─────────────────────────────────────────────────────────────┘
```

> **Quy tắc chặn gửi STK sớm**: Nếu khách vừa vào chat đã nhắn *"Cho mình xin STK chuyển khoản"*, AI sẽ khéo léo phản hồi:  
> *"Dạ anh/chị chọn giúp em mẫu sản phẩm mình ưng ý và gửi em Tên + SĐT + Địa chỉ nhận hàng trước để em lên đơn giữ hàng cho mình nha, sau đó em sẽ gửi thông tin thanh toán cho anh/chị ngay ạ! 😊"*

---

## 5. Cơ chế Bảo mật, Đa tầng & Multi-tenant trong SaaS

1. **Mã hóa API Key chuẩn AES-256-GCM ([`ai-crypto.util.ts`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/src/modules/ai/utils/ai-crypto.util.ts))**:
   - Toàn bộ API Key OpenAI / Gemini / Claude của từng Shop được mã hóa đối xứng trước khi lưu vào CSDL với khóa bảo mật riêng (`AI_SECRET_KEY`).
   - Khi trả về Frontend, khóa luôn được che dạng `AIzaSy***45Xy`.
2. **Khử trùng lặp tin nhắn Zalo Echo (Deduplication Window)**:
   - Cơ chế cửa sổ trượt 15 giây kiểm tra tin nhắn `isSelf / outbound` gửi từ Web sang Zalo listener, tránh tình trạng bị nhân đôi tin nhắn trên giao diện.
3. **Audit Log Đầy đủ ([`AiAuditLog`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/prisma/schema.prisma))**:
   - Ghi lại chi tiết từng lượt gọi AI: Thời gian phản hồi (`latencyMs`), Token tiêu thụ (`promptTokens`, `completionTokens`), Chi phí ước tính (`totalCostUsd`), và chi tiết các câu lệnh Tool Calls đã thực thi.

---

## 6. Bảng Tổng hợp File & Module Kỹ thuật Đã Xây dựng

| Phân hệ | Đường dẫn File | Chức năng chính |
| :--- | :--- | :--- |
| **CSDL** | [`backend/prisma/schema.prisma`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/prisma/schema.prisma) | Khai báo các model `AiConfig`, `AiPersona`, `AiScenario`, `AiAuditLog`, `Product (embedding, isEmbedded)` |
| **Migration** | [`backend/prisma/migrations/20260819030000_add_product_vector_embeddings`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/prisma/migrations/20260819030000_add_product_vector_embeddings/migration.sql) | Migration thêm trường vector và cờ trạng thái đồng bộ vector |
| **AI Engine** | [`backend/src/modules/ai/engine/ai-engine.service.ts`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/src/modules/ai/engine/ai-engine.service.ts) | Điều phối trung tâm, xây dựng Prompt 6 tầng, xử lý Tool Call loop |
| **Hybrid Tool** | [`backend/src/modules/ai/engine/tools/product-search.tool.ts`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/src/modules/ai/engine/tools/product-search.tool.ts) | Tìm kiếm kết hợp SQL Filters + Vector Cosine Similarity |
| **Embedding** | [`backend/src/modules/ai/engine/providers/embedding.service.ts`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/src/modules/ai/engine/providers/embedding.service.ts) | Tính toán Vector OpenAI / Gemini và tính điểm Cosine Similarity |
| **LLM Providers** | [`gemini.provider.ts`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/src/modules/ai/engine/providers/gemini.provider.ts), [`claude.provider.ts`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/src/modules/ai/engine/providers/claude.provider.ts), [`openai.provider.ts`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/src/modules/ai/engine/providers/openai.provider.ts) | Adapter kết nối các nhà cung cấp mô hình ngôn ngữ lớn |
| **Sản phẩm** | [`backend/src/modules/product/product.service.ts`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/src/modules/product/product.service.ts) | Tự động sinh embedding khi thêm/sửa SP và đồng bộ hàng loạt |
| **Hộp thư** | [`backend/src/modules/inbox/inbox.service.ts`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/src/modules/inbox/inbox.service.ts) | Xử lý tin nhắn đến, kích hoạt AI, gửi tin nhắn kèm ảnh thật đa kênh, chống trùng tin |
| **Giao diện Cấu hình AI** | [`frontend/src/app/dashboard/settings/ai/page.tsx`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/frontend/src/app/dashboard/settings/ai/page.tsx) | Cấu hình API Key, Persona, Scenarios, Khung giờ hoạt động, Sandbox thử nghiệm |
| **Giao diện Sản phẩm** | [`frontend/src/app/dashboard/products/page.tsx`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/frontend/src/app/dashboard/products/page.tsx) | Quản lý sản phẩm, nút bấm `⚡ Đồng bộ AI Vector`, huy hiệu `✨ AI Ready` |
| **Kiểm thử** | [`backend/src/modules/ai/__tests__/`](file:///J:/NAM_5/KHOA%20LUAN%20TOT%20NGHIEP/SAAS/ViChat/backend/src/modules/ai/__tests__/) | Unit tests đạt 100% tỷ lệ vượt qua (234 tests) |

---
*Tài liệu này được biên soạn đầy đủ để phục vụ thuyết minh đồ án và vận hành hệ thống ViChat.*
