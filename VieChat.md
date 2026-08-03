## KHÓA LUẬN TỐT NGHIỆP

Xây dựng nền tảng SaaS hợp nhất đa kênh chat tích hợp AI tư vấn tự động, tạo đơn hàng và chăm sóc khách hàng cho doanh nghiệp bán hàng trực tuyến tại Việt Nam (VieChat)

Tài liệu tổng quan đề tài: Lý do chọn đề tài – Mục tiêu nghiên cứu – Kiến trúc hệ thống – Các module chức năng chi tiết. Dùng làm chương Mở đầu + Tổng quan hệ thống trong báo cáo khóa luận.

## Thông tin đề tài

| Hạng mục                | Nội dung                                                                                                                                                                                                                                                              |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tên đề tài            | Nghiên cứu xây dựng nền tảng SaaS hợp nhất đa kênh chat (Zalo, Facebook Messenger, Telegram) tích hợp trí tuệ nhân tạo (AI) tư vấn tự động, tạo đơn hàng và chăm sóc khách hàng cho doanh nghiệp bán hàng trực tuyến tại Việt Nam |
| Tên sản phẩm           | VieChat — Unified Inbox & AI Sales Assistant                                                                                                                                                                                                                          |
| Lĩnh vực                | SaaS CRM đa kênh; Tích hợp AI/LLM vào quy trình bán hàng & CSKH; Kiến trúc Modular Monolith                                                                                                                                                                  |
| Sinh viên thực hiện    |                                                                                                                                                                                                                                                                        |
| Giảng viên hướng dẫn |                                                                                                                                                                                                                                                                        |
| Đơn vị                 |                                                                                                                                                                                                                                                                        |

## 1. Lý do chọn đề tài (Đặt vấn đề)

Tại Việt Nam, bán hàng trực tuyến qua các nền tảng nhắn tin cá nhân (Zalo, Facebook Messenger, Telegram) là kênh chủ lực của phần lớn doanh nghiệp vừa và nhỏ — đặc biệt trong các ngành bán lẻ, dịch vụ lắp đặt, và thương mại điện tử. Tuy nhiên, việc quản lý hội thoại bán hàng trên nhiều kênh đang gặp những hạn chế nghiêm trọng:

- 1. **Phân tán kênh liên lạc**: Mỗi nhân viên phải mở đồng thời nhiều ứng dụng (Zalo, Messenger, Telegram), dễ bỏ sót tin nhắn, không có cái nhìn tổng thể về khách hàng.
- 2. **Không có AI hỗ trợ bán hàng**: Phần lớn các công cụ CRM tại Việt Nam tập trung vào quản lý danh bạ, thiếu khả năng AI tự tư vấn, soạn tin trả lời, trích xuất thông tin đơn hàng từ hội thoại.
- 3. **Phản hồi chậm, mất khách**: Khách hàng nhắn tin ngoài giờ làm việc không được trả lời kịp thời, dẫn đến mất cơ hội bán hàng. Thống kê cho thấy phản hồi chậm hơn 30 phút có thể giảm tỷ lệ chốt đơn đến 50%.
- 4. **Thiếu quy trình bán hàng số hóa**: Việc chuyển từ tư vấn sang tạo đơn hàng vẫn phải thao tác thủ công trên phần mềm riêng, không liên thông với dữ liệu hội thoại.
- 5. **Khó quản lý đội ngũ**: Chủ shop không biết nhân viên nào đang trả lời khách nào, thời gian phản hồi bao lâu, tỷ lệ chốt đơn ra sao.
- 6. **Thiếu nền tảng tích hợp toàn diện**: Các giải pháp hiện có thường chỉ hỗ trợ một kênh (chỉ Zalo OA hoặc chỉ Facebook Page), không gom được hội thoại từ tài khoản cá nhân, và không có khả năng AI tự học từ lịch sử chat để cải thiện chất lượng tư vấn.

Từ những thực trạng trên, đề tài được thực hiện nhằm xây dựng một nền tảng SaaS hợp nhất đa kênh chat, tích hợp AI tư vấn tự động theo mô hình Human-in-the-Loop (HITL), cho phép AI soạn/gửi tin nhắn dưới sự kiểm soát của con người — kết hợp tạo đơn hàng, pipeline bán hàng, và chăm sóc khách hàng tự động trong một sản phẩm duy nhất.

## 2. Mục tiêu nghiên cứu

## 2.1 Mục tiêu tổng quát

Xây dựng một nền tảng ứng dụng web SaaS multi-tenant tích hợp trí tuệ nhân tạo (VieChat), giúp doanh nghiệp bán hàng trực tuyến hợp nhất tin nhắn từ nhiều kênh chat (Zalo cá nhân, Facebook Messenger, Telegram) vào một hộp thư duy nhất, sử dụng AI tự động tư vấn khách hàng 24/7, tạo đơn hàng từ hội thoại, và chăm sóc khách hàng tự động — áp dụng mô hình kiến trúc Modular Monolith với NestJS (backend) và Next.js (frontend), cơ sở dữ liệu PostgreSQL và lưu trữ file trên Cloudflare R2.

## 2.2 Mục tiêu cụ thể

| Mã   | Mục tiêu cụ thể                                                                                                                                                                                                                                    |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| MT-01 | Xây dựng module Unified Inbox hợp nhất hội thoại từ Zalo cá nhân, Facebook Messenger (Page + cookie), Telegram vào một giao diện duy nhất, hỗ trợ realtime qua WebSocket, tìm kiếm full-text, ghim/ẩn/lọc hội thoại.              |
| MT-02 | Xây dựng module AI Assistant với 2 cấp độ: L1 (AI soạn – người duyệt) và L2 (AI tự gửi), hỗ trợ đa nhà cung cấp (Claude, OpenAI, Gemini), có persona tùy chỉnh theo từng tài khoản kênh và cơ chế loại trừ thông minh. |
| MT-03 | Xây dựng module AI Learning tự trích xuất thông tin khách hàng (tên, SĐT, địa chỉ, nhu cầu) từ lịch sử hội thoại và module AI KB Curate tự bồi đắp kiến thức (knowledge base) từ thực tế chat có quy trình duyệt HITL. |
| MT-04 | Xây dựng module Quản lý khách hàng (CRM) với pipeline bán hàng dạng Kanban 6 giai đoạn (Mới → Đã liên hệ → Quan tâm → Đã báo giá → Chốt → Mất KH), gắn nhãn, ghi chú, phân quyền nhân viên.                        |
| MT-05 | Xây dựng module Tạo đơn hàng từ chat, tích hợp với hệ thống bán hàng bên ngoài (API endpoint tùy chỉnh), AI điền sẵn thông tin đơn từ hội thoại, hỗ trợ nhiều loại form (khoá cửa, két sắt, sản phẩm thường).   |
| MT-06 | Xây dựng module Content Studio đăng nội dung đa nền tảng (Facebook Page, Google Business, YouTube), lịch đăng tự động, watermark ảnh, duyệt bài từ Telegram, AI tạo caption.                                                        |
| MT-07 | Xây dựng module Broadcast & Follow-up gửi tin nhắn hàng loạt đa kênh (Zalo, Facebook), follow-up tự động theo kịch bản drip, chúc mừng sinh nhật tự động.                                                                           |
| MT-08 | Xây dựng hệ thống Multi-tenant với gói dịch vụ (trial, starter, pro, enterprise), thanh toán trực tuyến (VNPAY, MoMo, chuyển khoản VietQR), quản lý tenant, phân quyền RBAC 4 vai trò (Super Admin, Org Admin, Manager, Staff).      |
| MT-09 | Xây dựng module Anti-ban (chống khóa tài khoản) với rate limiting, warmup tài khoản mới, chống dồn tin (burst), chống trùng lặp nội dung.                                                                                              |
| MT-10 | Thiết kế kiến trúc Modular Monolith tuân thủ kỷ luật code chặt chẽ: các module giao tiếp qua interface/event, không gọi chéo trực tiếp, có thể tách thành microservice khi cần mở rộng.                                        |

## 2.3 Câu hỏi nghiên cứu

- 1. Làm thế nào để hợp nhất hội thoại từ nhiều nền tảng chat khác nhau (Zalo cá nhân, Facebook Messenger, Telegram) vào một schema duy nhất mà vẫn giữ được đặc thù của từng kênh (cửa sổ 24h của Messenger, cookie-based auth của Zalo, webhook của Telegram)?
- 2. Làm thế nào để thiết kế mô hình AI tư vấn Human-in-the-Loop (HITL) vừa an toàn vừa hiệu quả — AI soạn tin nhưng vẫn cho phép con người kiểm soát, đồng thời AI có thể tự học từ hội thoại để cải thiện chất lượng tư vấn?
- 3. Làm thế nào để thiết kế kiến trúc Modular Monolith trong NestJS sao cho các module (Inbox, AI, Order, CRM, Content, Broadcast) có ranh giới rõ ràng, giảm thiểu coupling, và có thể chuyển sang microservice khi cần?
- 4. Làm thế nào để xây dựng hệ thống multi-tenant SaaS với cách ly dữ liệu an toàn, quản lý gói dịch vụ, và tích hợp thanh toán trực tuyến phù hợp thị trường Việt Nam?

## 3. Đối tượng và phạm vi nghiên cứu

## 3.1 Đối tượng nghiên cứu

- Quy trình bán hàng và chăm sóc khách hàng qua tin nhắn đa kênh (Zalo, Facebook, Telegram) của doanh nghiệp vừa và nhỏ tại Việt Nam.
- Các kỹ thuật: tích hợp LLM đa nhà cung cấp (Claude, OpenAI, Gemini) vào quy trình CSKH; kiến trúc Modular Monolith; multi-tenant SaaS; realtime communication (WebSocket); tích hợp API đa nền tảng.

## 3.2 Phạm vi đề tài (Giai đoạn 1 — MVP)

- Kênh chat: Zalo cá nhân (qua sidecar bridge zca-js), Facebook Messenger (Page token + webhook), Telegram Bot.
- Tính năng: Unified Inbox → AI tư vấn (L1/L2) → CRM & Pipeline → Tạo đơn → Content Studio → Broadcast & Follow-up → Multi-tenant & Billing.
- Ngôn ngữ giao diện: Tiếng Việt.
- Người dùng: Chủ shop online, đội ngũ bán hàng, quản lý đội CSKH.

## 3.3 Ngoài phạm vi (định hướng tương lai)

- Tích hợp Zalo OA chính thống (ZNS — Zalo Notification Service).
- Ứng dụng di động native (React Native / Flutter).
- Tích hợp TikTok Shop, Instagram DM.
- Hệ thống báo cáo nâng cao (BI dashboard) với biểu đồ so sánh ngành.
- Chatbot xử lý ngôn ngữ tự nhiên đa ngôn ngữ (ngoài tiếng Việt).

## 4. Phương pháp nghiên cứu

| Phương pháp                       | Mô tả áp dụng                                                                                                                                                                                                                                                       |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nghiên cứu tài liệu              | Tổng quan kỹ thuật tích hợp API Zalo/Facebook/Telegram; kiến trúc Modular Monolith; mô hình SaaS multi-tenant; các framework LLM (Langchain, tool-calling); kỹ thuật realtime (WebSocket/SSE).                                                              |
| Phân tích – thiết kế hệ thống | Phân tích yêu cầu (BRD), thiết kế kiến trúc phân tầng (SAD), mô hình hóa dữ liệu (ERD), quyết định kiến trúc (ADR), thiết kế RESTful API.                                                                                                         |
| Reverse-engineering                  | Phân tích ngược mã nguồn hệ thống tham khảo (CODE_HATENA — ASP.NET MVC 5 + EF6 + SQL Server) để trích xuất logic nghiệp vụ, schema CSDL, và luồng xử lý, sau đó chuyển đổi sang stack công nghệ hiện đại (NestJS + Next.js + PostgreSQL). |
| Mô hình hóa và thực nghiệm     | Cài đặt prototype end-to-end; đo các chỉ số: thời gian phản hồi AI, độ chính xác trích xuất thông tin, throughput tin nhắn realtime, UX feedback.                                                                                                     |
| Kiểm thử                           | Kiểm thử đơn vị (unit), tích hợp (integration), và chấp nhận người dùng (UAT) trên kịch bản bán hàng thực tế.                                                                                                                                       |

## 5. Tổng quan công nghệ sử dụng

| Tầng             | Công nghệ                                                   | Lý do lựa chọn                                                                                                       |
| ----------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Backend API       | NestJS (Node.js / TypeScript) — Modular Monolith             | Framework enterprise-grade, hỗ trợ module isolation, DI container, guard/interceptor, dễ mở rộng sang microservice |
| Frontend          | Next.js 14+ (React / TypeScript)                              | SSR/SSG tối ưu SEO, App Router, Server Components, hiệu năng cao                                                    |
| Cơ sở dữ liệu | PostgreSQL 16                                                 | ACID, JSON/JSONB native, full-text search, extension ecosystem phong phú, phổ biến trong SaaS                        |
| ORM               | Prisma hoặc TypeORM                                          | Type-safe, migration quản lý schema tự động, tích hợp tốt với NestJS                                           |
| Lưu trữ file    | Cloudflare R2 (S3-compatible)                                 | Chi phí thấp, không egress fee, tương thích S3 SDK, CDN toàn cầu                                                |
| Realtime          | WebSocket (Socket.IO / NestJS Gateway)                        | Cập nhật tin nhắn, trạng thái kết nối, thông báo thời gian thực                                              |
| AI/LLM            | Đa nhà cung cấp: Claude (Anthropic), OpenAI, Google Gemini | Linh hoạt chuyển đổi provider, hỗ trợ tiếng Việt, tool-calling                                                  |
| Xác thực        | JWT + Refresh Token + RBAC                                    | Bảo mật phiên, phân quyền 4 cấp                                                                                   |
| Queue/Job         | BullMQ (Redis)                                                | Background job: AI reply, broadcast, follow-up, scheduled message, cron job                                             |
| Cache             | Redis                                                         | Session, rate limiting, cache persona, dedup webhook                                                                    |
| Mã hóa          | AES-256-GCM                                                   | Mã hóa cookie kênh, token API bên thứ ba                                                                           |
| Email             | Nodemailer (SMTP)                                             | Kích hoạt tài khoản, thông báo, reset mật khẩu                                                                  |
| Thanh toán       | VNPAY, MoMo, SePay (VietQR)                                   | Cổng thanh toán phổ biến tại Việt Nam                                                                             |
| CI/CD             | GitHub Actions + Docker                                       | Tự động build, test, deploy                                                                                          |
| Triển khai       | Docker + Docker Compose                                       | Đồng nhất môi trường dev/staging/production                                                                       |

## 6. KIẾN TRÚC HỆ THỐNG TỔNG THỂ

## 6.1 Kiến trúc Modular Monolith (NestJS)

Hệ thống backend được thiết kế theo mô hình Modular Monolith, mỗi module là một NestJS Module độc lập, giao tiếp qua interface/event bus, không import trực tiếp service của module khác.

```
viechat-api/
├── src/
│   ├── shared/                    ← Shared kernel (exceptions, guards, decorators, utils)
│   │
│   ├── modules/
│   │   ├── auth/                  ← Xác thực, JWT, RBAC, brute-force lock
│   │   ├── tenant/                ← Multi-tenant, gói dịch vụ, billing
│   │   ├── user/                  ← Quản lý user, staff, phân quyền
│   │   ├── channel/               ← Quản lý kênh chat (Zalo, FB, Telegram)
│   │   │   ├── zalo-bridge/       ← Zalo sidecar client (zca-js)
│   │   │   ├── fb-bridge/         ← Facebook Graph API + webhook
│   │   │   └── telegram-bridge/   ← Telegram Bot API
│   │   ├── inbox/                 ← Unified Inbox (hội thoại, tin nhắn, realtime)
│   │   ├── customer/              ← CRM: khách hàng, pipeline, ghi chú, nhãn
│   │   ├── ai/                    ← AI engine: reply, learning, KB curate, sandbox
│   │   │   ├── providers/         ← Adapter: Claude, OpenAI, Gemini, Local
│   │   │   ├── persona/           ← Persona management
│   │   │   ├── scenario/          ← Kịch bản trả lời chuẩn
│   │   │   └── draft/             ← AI draft (L1 confirm mode)
│   │   ├── order/                 ← Tạo đơn hàng, endpoint ngoài, lịch sử
│   │   ├── product/               ← Sản phẩm, danh mục, media, đồng bộ giá
│   │   ├── content/               ← Content Studio: bài đăng, lịch, duyệt
│   │   ├── broadcast/             ← Gửi hàng loạt, remarketing, drip
│   │   ├── follow-up/             ← Follow-up tự động theo kịch bản
│   │   ├── birthday/              ← Chúc mừng sinh nhật tự động
│   │   ├── appointment/           ← Lịch hẹn lắp đặt/tư vấn
│   │   ├── quick-reply/           ← Mẫu trả lời nhanh
│   │   ├── tag/                   ← Nhãn phân loại khách hàng
│   │   ├── notification/          ← Thông báo hệ thống, browser push
│   │   ├── report/                ← Báo cáo, thống kê, dashboard KPI
│   │   ├── rate-limit/            ← Anti-ban, warmup, throttle
│   │   ├── payment/               ← Thanh toán gói: VNPAY, MoMo, VietQR
│   │   ├── watermark/             ← Đóng dấu watermark ảnh
│   │   ├── landing/               ← Trang giới thiệu sản phẩm, bảng giá
│   │   ├── article/               ← Tin tức, blog marketing
│   │   └── webhook/               ← Webhook inbound/outbound
│   │
│   ├── infra/                     ← Infrastructure: DB, Redis, R2, Email, Queue
│   └── main.ts
```

## 6.2 Kiến trúc Frontend (Next.js)

```
viechat-web/
├── app/
│   ├── (auth)/                    ← Layout đăng nhập/đăng ký
│   │   ├── login/
│   │   └── register/
│   ├── (dashboard)/               ← Layout chính (sidebar + topbar)
│   │   ├── page.tsx               ← Dashboard tổng quan
│   │   ├── inbox/                 ← Hộp thư (2-pane: danh sách + chat)
│   │   ├── customers/             ← Quản lý khách hàng
│   │   ├── pipeline/              ← Pipeline Kanban
│   │   ├── content-studio/        ← Quản lý nội dung đa kênh
│   │   ├── broadcast/             ← Gửi hàng loạt
│   │   ├── products/              ← Sản phẩm & thư viện media
│   │   ├── appointments/          ← Lịch hẹn
│   │   ├── quick-replies/         ← Trả lời nhanh
│   │   ├── tags/                  ← Nhãn
│   │   ├── reports/               ← Báo cáo
│   │   ├── settings/              ← Cài đặt
│   │   │   ├── channels/          ← Tài khoản kênh (Zalo, FB, Telegram)
│   │   │   ├── ai/                ← Cấu hình AI, persona, sandbox
│   │   │   ├── staff/             ← Nhân viên & phân quyền
│   │   │   ├── orders/            ← Hệ thống đơn hàng
│   │   │   ├── anti-ban/          ← Chống khóa tài khoản
│   │   │   ├── birthday/          ← Sinh nhật tự động
│   │   │   ├── follow-up/         ← Quy tắc follow-up
│   │   │   ├── payment/           ← Cài đặt thanh toán
│   │   │   └── email/             ← Cài đặt SMTP
│   │   └── admin/                 ← Super Admin
│   │       ├── tenants/           ← Quản lý tenant
│   │       ├── packages/          ← Gói dịch vụ
│   │       ├── system-notices/    ← Thông báo hệ thống
│   │       └── logs/              ← Xem log
│   └── (public)/                  ← Trang công khai (landing, bảng giá, tin tức)
│       ├── page.tsx               ← Landing page
│       ├── pricing/
│       ├── news/
│       └── guides/
├── components/                    ← Shared UI components
├── hooks/                         ← Custom React hooks
├── lib/                           ← API client, utils, constants
├── stores/                        ← State management (Zustand/Jotai)
└── styles/                        ← Global CSS, design tokens
```

## 6.3 Sơ đồ luồng nghiệp vụ chính (Core Business Flow)

```
┌─────────────┐    ┌──────────────┐    ┌──────────────┐
│  Khách hàng │    │  Khách hàng  │    │  Khách hàng  │
│  (Zalo)     │    │  (Facebook)  │    │  (Telegram)  │
└──────┬──────┘    └──────┬───────┘    └──────┬───────┘
       │                  │                   │
       ▼                  ▼                   ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────────┐
│ ZaloBridge   │  │  FB Webhook  │  │ TelegramBridge   │
│ (Node sidecar)│  │  (Graph API) │  │ (Bot API)        │
└──────┬───────┘  └──────┬───────┘  └──────┬───────────┘
       │                  │                   │
       └──────────────────┼───────────────────┘
                          ▼
              ┌───────────────────────┐
              │   VieChat Backend      │
              │   (NestJS Modular     │
              │    Monolith)          │
              │                       │
              │  ┌─────────────────┐  │
              │  │ Channel Module  │  │ ← Normalize đa kênh
              │  └────────┬────────┘  │
              │           ▼           │
              │  ┌─────────────────┐  │
              │  │ Inbox Module    │  │ ← Unified Inbox
              │  └────────┬────────┘  │
              │           ▼           │
              │  ┌─────────────────┐  │
              │  │ AI Module       │  │ ← L1/L2 reply, learning, KB curate
              │  └────────┬────────┘  │
              │           ▼           │
              │  ┌─────────────────┐  │
              │  │ Customer Module │  │ ← CRM, Pipeline, Tag
              │  └────────┬────────┘  │
              │           ▼           │
              │  ┌─────────────────┐  │
              │  │ Order Module    │  │ ← Tạo đơn từ chat
              │  └─────────────────┘  │
              └───────────┬───────────┘
                          │
              ┌───────────┼───────────┐
              ▼           ▼           ▼
        ┌──────────┐ ┌────────┐ ┌──────────┐
        │PostgreSQL│ │ Redis  │ │  R2/S3   │
        │  (Data)  │ │(Cache/ │ │ (Files)  │
        │          │ │ Queue) │ │          │
        └──────────┘ └────────┘ └──────────┘
```

## 6.4 Kiến trúc triển khai (Deployment)

```
┌─────────────────────────────────────────┐
│              Docker Compose              │
│                                          │
│  ┌────────────────┐  ┌───────────────┐  │
│  │ viechat-api      │  │ viechat-web    │  │
│  │ (NestJS)        │  │ (Next.js)     │  │
│  │ Port: 3001      │  │ Port: 3000    │  │
│  └────────┬───────┘  └───────┬───────┘  │
│           │                   │          │
│  ┌────────┴───────┐  ┌───────┴───────┐  │
│  │ zalo-bridge     │  │ telegram-     │  │
│  │ (Node sidecar)  │  │ bridge        │  │
│  │ Port: 5210      │  │ (Node sidecar)│  │
│  └────────────────┘  └───────────────┘  │
│                                          │
│  ┌────────────────┐  ┌───────────────┐  │
│  │ PostgreSQL 16   │  │ Redis 7       │  │
│  │ Port: 5432      │  │ Port: 6379    │  │
│  └────────────────┘  └───────────────┘  │
│                                          │
│  ← Cloudflare R2 (external S3)          │
│  ← VNPAY / MoMo / SePay (external)     │
│  ← Claude / OpenAI / Gemini (external)  │
└──────────────────────────────────────────┘
```

## 7. Mô tả chi tiết các module chức năng

### Module 1: Auth (Xác thực & Phân quyền)

| Chức năng         | Mô tả chi tiết                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| Đăng nhập        | Hỗ trợ đăng nhập bằng username, email hoặc số điện thoại + mật khẩu                             |
| Brute-force lock    | Khóa đăng nhập 15 phút sau 10 lần nhập sai liên tiếp                                                |
| JWT + Refresh Token | Phiên đăng nhập bảo mật, tự gia hạn                                                                  |
| RBAC 4 vai trò     | Super Admin (toàn hệ thống), Org Admin (chủ tenant), Manager (quản lý đội), Staff (nhân viên CSKH) |
| Đăng ký tenant   | Đăng ký tài khoản mới → kích hoạt qua email → trial 14 ngày                                       |
| Đổi mật khẩu    | Yêu cầu mật khẩu cũ + mật khẩu mới ≥ 6 ký tự                                                      |
| Reset mật khẩu    | Gửi link reset qua email (SMTP)                                                                             |

---

### Module 2: Channel (Quản lý kênh chat)

| Chức năng            | Mô tả chi tiết                                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Zalo cá nhân         | Liên kết qua QR code → lưu cookie mã hóa (AES-256-GCM) → sidecar ZaloBridge (zca-js) lắng nghe tin nhắn realtime |
| Facebook Messenger     | Liên kết Fanpage qua OAuth → Page Access Token (long-lived, mã hóa) → nhận webhook từ Meta → Send API gửi tin   |
| Facebook Cookie        | Automation inbox bằng cookie editor (fb_cookie bridge) cho tài khoản cá nhân Facebook                                |
| Telegram Bot           | Liên kết Telegram Bot token → webhook → Bot API gửi/nhận tin, duyệt nội dung từ xa                               |
| Multi-account          | Một tenant có thể liên kết nhiều tài khoản kênh, mỗi kênh là 1 row trong bảng Channel (cùng schema)         |
| Trạng thái kết nối | Dashboard hiển thị realtime: 🟢 Connected / 🔴 Disconnected, nút Start/Stop bridge                                     |
| Phân quyền kênh     | Giao nhân viên chỉ được xem/chat trên các kênh được phân quyền (AccountAssignment)                          |
| Bridge Watchdog        | Job tự động phát hiện bridge offline → tự khởi động lại hoặc cảnh báo admin                                 |

**Platform abstraction**: Tất cả kênh đều map vào cùng schema (ZaloAccount → Channel) bằng cột `Platform`, cho phép Conversation, Customer, Message tái sử dụng mọi FK và logic sẵn có.

---

### Module 3: Inbox (Hộp thư hợp nhất)

| Chức năng             | Mô tả chi tiết                                                                                                                 |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Danh sách hội thoại  | Hiển thị tất cả cuộc chat từ mọi kênh, sắp xếp theo tin nhắn mới nhất                                                |
| Tab lọc                | Tất cả · Chưa đọc · Chưa trả lời (tin cuối là của khách) · Ghim 📌 · Nhóm · Khác (ẩn)                         |
| Lọc theo kênh         | Chọn "Tất cả kênh" hoặc lọc riêng từng tài khoản (kèm badge chưa đọc + trạng thái)                                |
| Gửi/nhận tin realtime | WebSocket (Socket.IO) — tin mới hiện ngay không cần tải lại trang                                                          |
| Hiển thị đa loại    | Văn bản, ảnh, voice, video, file, link, sticker, bong bóng cuộc gọi 📞📹 (đến/đi/nhỡ)                                   |
| Trả lời nhanh         | Gõ`/` + shortcut (vd: `/baogia`) để chèn mẫu câu có sẵn, sửa trước khi gửi                                        |
| Tìm kiếm tin nhắn    | Full-text search (Ctrl+K), cuộn tới đúng tin và tô vàng highlight                                                          |
| Ghim hội thoại        | 📌 Ghim lên đầu danh sách                                                                                                     |
| Ẩn/hiện hội thoại   | Chuyển vào "Khác" (archive) hoặc đưa ra lại                                                                                |
| Thu hồi tin nhắn      | 🔄 Thu hồi tin đã gửi (< 24h), 2 phía (Zalo native undo)                                                                     |
| Mute hội thoại        | Tắt thông báo cho hội thoại/tài khoản cụ thể                                                                             |
| Phân công hội thoại | Gán nhân viên phụ trách cho từng hội thoại                                                                                |
| Đánh dấu đã đọc  | Đánh dấu tất cả đã đọc cho 1 kênh hoặc toàn bộ                                                                       |
| Pin message             | Ghim tin nhắn quan trọng trong hội thoại                                                                                      |
| Hẹn giờ gửi tin      | Soạn tin và đặt lịch gửi (ScheduledMessage)                                                                                 |
| Inline order draft      | 6 chip nhanh: 📞 SĐT · 🏠 Địa chỉ · 📍 Định vị · 👤 Tên KH · 📦 SP · 📝 Ghi chú — bấm chèn nhanh vào form đơn |
| Cửa sổ 24h (FB)       | Theo dõi FbWindowExpiresAt — hết 24h chỉ gửi được Message Tag                                                             |
| Mobile responsive       | 2-pane stack: tap hội thoại → chat toàn màn hình, nút ← quay lại                                                         |

---

### Module 4: AI Assistant (Trợ lý AI tư vấn)

| Chức năng         | Mô tả chi tiết                                                                                                                                              |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AI L1 — Xác nhận | AI soạn sẵn câu trả lời → banner "Xác nhận trả lời" → NV xem, sửa nếu cần → ✓ Gửi hoặc ✕ Huỷ                                               |
| AI L2 — Tự động | AI gửi thẳng cho khách, không cần duyệt (rủi ro hơn, hợp với câu hỏi phổ biến)                                                                   |
| Đa nhà cung cấp  | Claude (Anthropic), OpenAI (GPT), Google Gemini, Local (OpenAI-compatible API) — chuyển đổi linh hoạt                                                     |
| Persona tùy chỉnh | File Markdown (.md) định nghĩa "tính cách" AI: giọng văn, kiến thức sản phẩm, quy tắc xưng hô — mỗi kênh có persona riêng hoặc dùng chung |
| Cấu hình model    | Temperature, max tokens, history window (số tin AI đọc làm ngữ cảnh)                                                                                     |
| Luật AI (Rules)    | Bật/tắt AI ngoài giờ làm việc, khung giờ, loại trừ nhãn/giai đoạn (VD: bạn bè, nội bộ, đã chốt)                                             |
| AI Draft            | Lưu bản nháp AI soạn → NV duyệt → chỉnh sửa → gửi (audit trail)                                                                                     |
| AI Sandbox          | Thử chat với AI (chọn model + persona) trước khi bật cho khách thật                                                                                    |
| AI Scenario         | Kịch bản trả lời chuẩn: keyword → câu trả lời cố định, AI bám theo khi khớp, fallback khi AI lỗi                                                |
| Shared Rules        | Cấm emoji, cấm tự xưng AI/bot, 4-bước self-check trước mọi tin, whitelist câu tự giới thiệu chuẩn                                                |
| Audit AI            | Mỗi tin AI gửi đều ghi cờ IsAiGenerated + AiPersonaVersion để truy vết                                                                                 |

---

### Module 5: AI Learning & KB Curate (AI tự học & bồi đắp kiến thức)

| Chức năng                 | Mô tả chi tiết                                                                                                                                     |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| AI Learning                 | AI quét lịch sử hội thoại → trích xuất thông tin khách: tên, SĐT, địa chỉ, nhu cầu, sản phẩm quan tâm → lưu CustomerLearningNote |
| Cấu hình Learning         | Số ngày quét lại (lookback), số tin tối thiểu mỗi hội thoại, daily cap token                                                                |
| AI KB Curate                | AI tự gợi ý kiến thức mới từ thực tế chat → KnowledgeCandidate → admin duyệt HITL                                                         |
| Category phân loại        | B1-skill (kỹ năng tư vấn), B2-place (vị trí/khu vực), B3-script (kịch bản mẫu), B4-product-faq (FAQ sản phẩm)                             |
| Quy trình duyệt           | Chờ duyệt → ✓ Áp dụng (sửa trước khi ghi vào file persona) / ✕ Từ chối / 🚫 Đánh dấu spam                                             |
| Tracking batch run          | Ghi log mỗi lần quét: conversations scanned, candidates generated, token cost, thời gian                                                          |
| Giới hạn chi phí         | Cost cap USD/lần chạy (VD: $0.50/ngày), vượt thì skip                                                                                           |
| Chạy tự động/thủ công | Cron chạy hằng ngày (23:00) hoặc nút "Chạy ngay"                                                                                                |
| Exemplar                    | Mẫu hội thoại hay để AI tham khảo khi tư vấn                                                                                                  |

---

### Module 6: Customer & CRM (Quản lý khách hàng)

| Chức năng          | Mô tả chi tiết                                                                                        |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| Danh sách khách    | Bảng với các tab lọc theo giai đoạn, tìm kiếm theo tên/SĐT, lọc theo nhãn và kênh          |
| Hồ sơ khách       | Avatar, tên, UID kênh, SĐT, giới tính, ngày sinh, ngày tạo, kênh nguồn                         |
| Pipeline Kanban      | 6 giai đoạn: Mới → Đã liên hệ → Quan tâm → Đã báo giá → Chốt → Mất KH, kéo-thả thẻ |
| Giá trị dự tính  | Mỗi khách có EstimatedValue (VND), mỗi cột pipeline hiện tổng giá trị                           |
| Gắn nhãn           | Thêm/xóa nhãn cho khách (VIP, Đã chốt, Bảo hành…) với màu tùy chọn                         |
| Ghi chú nội bộ    | Viết ghi chú (VD: "khách hẹn lắp thứ 7"), lưu người viết + thời gian, sửa/xóa               |
| Phân công NV       | Gán nhân viên phụ trách cho từng khách                                                            |
| Phân quyền KH      | Siết quyền đến từng khách (không chỉ theo kênh) — AssignmentCustomer                           |
| Cập nhật từ kênh | Lấy thông tin mới nhất từ kênh (Zalo avatar, tên, SĐT) — cache ~30 ngày                        |
| Friend status        | Theo dõi trạng thái bạn bè trên Zalo (friend_request, outgoing)                                    |
| Normalize phone      | Chuẩn hoá SĐT theo định dạng +84                                                                   |
| Audience List        | Tạo danh sách đối tượng (segment) từ bộ lọc KH cho chiến dịch broadcast                       |

---

### Module 7: Order (Tạo đơn hàng từ chat)

| Chức năng               | Mô tả chi tiết                                                                                                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cấu hình endpoint       | Admin cấu hình hệ thống đơn hàng đích: Name, Base URL, Auth type (None/Bearer/ApiKey/Header), đường dẫn tạo đơn, đường dẫn lấy SP/ngân hàng |
| Liên kết kênh-endpoint | Gắn endpoint cho từng kênh (VD: kênh "Khoá cửa 99" → khoacua99.com)                                                                                         |
| Tạo đơn từ chat       | Mở form trong khung chat → AI điền sẵn: tên, SĐT, địa chỉ, sản phẩm, ghi chú (từ AI Learning)                                                        |
| Form đa loại            | Tuỳ theo loại TK: khoá cửa (gọn), két sắt (đầy đủ: SĐT phụ, tiền cọc, PTTT, COD, VAT 8%)                                                            |
| Ngày giờ lắp đặt     | Mặc định = now + 1h, làm tròn 5 phút, nút "Lắp luôn"                                                                                                      |
| Định vị Google Maps    | Field định vị + auto-append " - Xem định vị" vào địa chỉ                                                                                                 |
| Order confirmation        | Template xác nhận đơn (Markdown), render/clean/normalize, gửi khách sau khi tạo                                                                             |
| Lịch sử đơn           | Lưu ExternalOrder: payload đã gửi, response, trạng thái (pending/sent/confirmed/failed/cancelled), NV tạo (manual/ai-hybrid/ai-auto)                        |
| Đồng bộ giá DB        | Nút sync giá từ DB bên ngoài (SQL Server), tự download ảnh SP                                                                                               |
| Cache TK ngân hàng      | Cache danh sách TK ngân hàng (JSON, refresh mỗi 24h)                                                                                                           |

---

### Module 8: Product (Sản phẩm & Media)

| Chức năng         | Mô tả chi tiết                                                                                           |
| ------------------- | ----------------------------------------------------------------------------------------------------------- |
| Featured Product    | Danh mục sản phẩm nổi bật (JSON): mã, tên, giá, ảnh, cờ featured — AI ưu tiên gợi ý          |
| Product CRUD        | Nhập/sửa/xóa sản phẩm thủ công (cho hệ thống không có API đồng bộ)                            |
| Thư viện Media    | Upload ảnh/video SP lên Cloudflare R2, quy ước tên file`{Mã}-{Số}.{ext}`, gọi nhanh `/sp <mã>` |
| Chia sẻ thư viện | Chia sẻ danh mục SP từ 1 kênh gốc cho các kênh khác dùng chung                                     |
| Product Attributes  | Thuộc tính sản phẩm mở rộng                                                                           |
| ShareScope          | Phạm vi chia sẻ: 'account' (riêng kênh) hoặc 'tenant' (cả công ty)                                   |

---

### Module 9: Content Studio (Đăng nội dung đa kênh)

| Chức năng              | Mô tả chi tiết                                                                                    |
| ------------------------ | ---------------------------------------------------------------------------------------------------- |
| Tạo bài đăng         | Soạn bài (caption + ảnh/video) từ nhiều nguồn: sản phẩm, chat, Telegram, upload              |
| Đa nền tảng đích    | Đăng lên: Facebook Page, Google Business, YouTube (TikTok — sau)                                 |
| Caption riêng/kênh     | Mỗi nền tảng có caption tuỳ chỉnh (chống spam duplicate content)                              |
| AI tạo caption          | AI tự sinh caption phù hợp với từng nền tảng                                                  |
| Watermark ảnh           | Đóng dấu watermark (logo/text) lên ảnh trước khi đăng: vị trí, opacity, scale, margin     |
| Lịch đăng tự động  | PublishSchedule: chọn nguồn SP, page đích, khung giờ (9h/14h/20h), số bài/lần, dedup N ngày |
| Duyệt bài từ Telegram | Gửi preview bài lên nhóm Telegram → admin bấm nút Duyệt/Từ chối/Sửa                       |
| Trạng thái bài        | draft → pending_approval → scheduled → publishing → published / failed / discarded               |
| Schedule multipage       | Một lịch đăng tới nhiều page cùng lúc                                                        |
| Template caption         | Template caption có placeholder cho SP                                                              |

---

### Module 10: Broadcast & Remarketing (Gửi tin hàng loạt)

| Chức năng            | Mô tả chi tiết                                                                             |
| ---------------------- | --------------------------------------------------------------------------------------------- |
| Chiến dịch broadcast | Tạo chiến dịch gửi tin hàng loạt: tên, nội dung (text + ảnh), kênh đích (Zalo/FB) |
| Bộ lọc đối tượng | AudienceJson: lọc theo tagIds, nameContains, stages, onlyFriends                             |
| Giới hạn số lượng | MaxCount: cap số KH gửi (0 = không giới hạn)                                             |
| Đặt lịch gửi       | ScheduledAt: gửi tự động vào thời điểm đặt trước                                  |
| Kind                   | Loại chiến dịch: remarketing (nhắc lại) hoặc promo (khuyến mãi)                       |
| Tracking chi tiết     | Mỗi target: trạng thái pending/sent/failed/skipped_24h, thời gian gửi, lý do lỗi       |
| Thống kê             | Tổng target, đã gửi, thất bại, đang chạy                                              |

---

### Module 11: Follow-up & Birthday (Chăm sóc tự động)

| Chức năng        | Mô tả chi tiết                                                                                                 |
| ------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Follow-up rule     | Quy tắc nhắc tự động: trigger (khách im lặng / ta chưa rep), delay (giờ), max follow-ups, template text  |
| Loại trừ         | Loại trừ theo nhãn/giai đoạn (VD: không nhắc khách "Đã chốt")                                          |
| Drip sequence      | Nhiều bước follow-up liên tiếp (FollowUpCount, FollowUpLastAt)                                               |
| Birthday greeting  | Chúc mừng sinh nhật tự động: template có placeholder`{ten}`, gửi vào giờ đặt trước (VD: 8h sáng) |
| Chống gửi trùng | LastBirthdayGreetedYear — mỗi KH chỉ nhận 1 lần/năm                                                         |
| Cấu hình         | Bật/tắt, khung năm (yearFrom-yearTo), chọn kênh gửi                                                         |

---

### Module 12: Appointment (Lịch hẹn)

| Chức năng           | Mô tả chi tiết                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------------------- |
| Tạo lịch hẹn       | Chọn khách, tiêu đề, mô tả, ngày giờ bắt đầu/kết thúc, địa điểm, NV phụ trách |
| Trạng thái          | scheduled → completed / cancelled / no_show                                                      |
| Lọc hiển thị       | Hôm nay / Sắp tới / Đã qua                                                                   |
| Nhắc nhở tự động | Job AppointmentReminderJob gửi nhắc trước giờ hẹn                                           |
| Gắn với khách      | FK tới Customer, hiển thị trong hồ sơ khách                                                 |

---

### Module 13: Quick Reply & Tag (Trả lời nhanh & Nhãn)

| Chức năng     | Mô tả chi tiết                                                                      |
| --------------- | -------------------------------------------------------------------------------------- |
| Trả lời nhanh | Shortcut (VD:`/baogia`), tiêu đề, nội dung — trong chat gõ shortcut để chèn |
| Scope           | Phân quyền quick reply theo kênh (QuickReply.AccountScope)                          |
| Nhãn (Tag)     | Tạo nhãn phân loại khách (VIP, Bảo hành, Hot…) với màu tuỳ chọn            |
| Tag đa kênh   | Nhãn gắn theo kênh hoặc toàn tenant (multi-account scope)                         |
| Sticker         | Quản lý sticker tùy chỉnh (upload, default pack)                                   |

---

### Module 14: Report & Dashboard (Báo cáo & Tổng quan)

| Chức năng             | Mô tả chi tiết                                                               |
| ----------------------- | ------------------------------------------------------------------------------- |
| Dashboard 6 KPI         | TK kênh, đang kết nối, khách hàng, hội thoại, tin hôm nay, chưa đọc |
| Biểu đồ 7 ngày      | So sánh tin nhận vs tin gửi theo ngày (DailyMessageStat)                    |
| Pipeline KH             | Số khách ở mỗi giai đoạn + tổng giá trị dự tính                      |
| Cảnh báo              | "X hội thoại chưa trả lời quá 30 phút" — bấm nhảy thẳng tới Inbox   |
| KH chat mới            | Danh sách khách hàng mới chat trong ngày                                   |
| Hoạt động gần đây | Feed hoạt động: tin nhắn, đơn hàng, thay đổi pipeline                  |
| Báo cáo NV            | Response time, tỷ lệ chốt theo nhãn, số tin xử lý                        |

---

### Module 15: Rate Limit & Anti-ban (Chống khóa tài khoản)

| Chức năng               | Mô tả chi tiết                                                       |
| ------------------------- | ----------------------------------------------------------------------- |
| Giới hạn tin/ngày      | MaxOutPerDay — ngưỡng số tin gửi tối đa mỗi ngày               |
| Khoảng cách tối thiểu | MinIntervalSec — giây tối thiểu giữa 2 tin                         |
| Warmup                    | Tài khoản mới: giới hạn thấp trong những ngày đầu, nâng dần |
| Chống burst              | Phát hiện gửi tin dồn dập (> N tin trong M giây) → throttle      |
| Chống trùng lặp        | Phát hiện nội dung tin giống nhau gửi liên tiếp                  |
| Giờ làm việc           | Bật/tắt giới hạn theo khung giờ                                    |
| AntiSpamGuard             | Guard middleware kiểm tra trước mỗi lần gửi                       |

---

### Module 16: Multi-tenant & Billing (Đa tenant & Thanh toán)

| Chức năng        | Mô tả chi tiết                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------ |
| Tenant (tổ chức) | Mỗi tenant là 1 tổ chức độc lập: cách ly dữ liệu bằng TenantId trên mọi bảng       |
| Gói dịch vụ     | 4 gói: Trial (14 ngày, free), Starter (299k/tháng), Pro (699k/tháng), Enterprise (liên hệ) |
| Feature flags      | Mỗi gói bật/tắt feature: AI, order, broadcast, follow-up, report, OA                         |
| Giới hạn         | MaxZaloAccounts, MaxStaff — kiểm tra PlanGuard trước mỗi thao tác vượt quota             |
| TenantSetting      | Cấu hình per-tenant: AI key, model, persona, khung giờ…                                      |
| Thanh toán        | VNPAY, MoMo, chuyển khoản VietQR (SePay webhook)                                               |
| PaymentOrder       | Lịch sử thanh toán: tenant, package, months, amount, method, status, txnRef                   |
| PaidUntil          | Theo dõi hạn sử dụng gói, SubscriptionExpiryJob cảnh báo/tắt khi hết hạn               |
| Kích hoạt email  | Đăng ký → email kích hoạt (ActivationToken) → ActivatedAt → TrialEndsAt                  |

---

### Module 17: Notification (Thông báo)

| Chức năng          | Mô tả chi tiết                                                    |
| -------------------- | -------------------------------------------------------------------- |
| Nháy tiêu đề tab | Khi có tin mới, tiêu đề tab nhấp nháy                         |
| Badge favicon        | Hiển thị số tin chưa đọc trên favicon                         |
| Âm thanh ping       | Phát âm thanh khi có tin nhắn mới                               |
| Browser push         | Popup thông báo hệ điều hành (Web Notification API)            |
| Test noti            | Nút test thử thông báo ngay                                      |
| Dark mode            | Chế độ tối/sáng                                                 |
| System notice        | Admin gửi thông báo hệ thống đến tất cả user (SystemNotice) |

---

### Module 18: Landing & Public (Trang công khai)

| Chức năng            | Mô tả chi tiết                                                                      |
| ---------------------- | -------------------------------------------------------------------------------------- |
| Landing page           | Trang giới thiệu sản phẩm VieChat                                                  |
| Bảng giá             | Hiển thị 4 gói dịch vụ (đọc từ bảng Package)                                  |
| Tin tức/Blog          | Quản lý bài viết marketing (Article): slug, SEO title/desc, cover image, body HTML |
| Hướng dẫn sử dụng | Trang hướng dẫn (Guide)                                                             |
| Site Content           | Quản lý nội dung tĩnh trang web (SiteContentService)                               |

---

### Module 19: Webhook & API (Tích hợp bên ngoài)

| Chức năng      | Mô tả chi tiết                                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------------------- |
| Webhook inbound  | Nhận tin từ bridge (HMAC-SHA256 ký), Facebook webhook (verify + dedup), Telegram webhook, SePay (bank txn) |
| Webhook outbound | Đẩy sự kiện (tin mới, đơn tạo) cho n8n / Zapier (WebhookSubscription)                                 |
| Public API       | RESTful API cho bên thứ ba (ApiKey + scope phân quyền)                                                    |
| Webhook dedup    | FbWebhookDedup — chống xử lý trùng (Meta retry cùng 'mid')                                              |

---

### Module 20: Google Business & YouTube & Social

| Chức năng     | Mô tả chi tiết                                                                                |
| --------------- | ------------------------------------------------------------------------------------------------ |
| Google Business | OAuth liên kết → đăng bài lên Google Business Profile                                     |
| YouTube         | Upload video lên YouTube (OAuth kênh)                                                          |
| Social Account  | Bảng SocialAccount (OAuth token mã hoá) cho các nền tảng: google_business, youtube, tiktok |

## 8. Mô hình dữ liệu tổng quát

### Các bảng chính (50+ bảng)

| Nhóm                 | Bảng                                                                                                                                      | Mô tả                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| **Auth & User** | Role, User                                                                                                                                 | Vai trò RBAC (admin, orgadmin, manager, staff) và người dùng                                               |
| **Tenant**      | Tenant, TenantSetting, Package, PaymentOrder                                                                                               | Multi-tenant, gói dịch vụ, cấu hình per-tenant, thanh toán                                                |
| **Channel**     | ZaloAccount (→ Channel), AccountAssignment                                                                                                | Tài khoản kênh đa nền tảng (Platform: zalo/fb_official/fb_cookie/telegram), phân quyền NV               |
| **Inbox**       | Conversation, Message, ConvMute, AccountMute, ScheduledMessage                                                                             | Hội thoại, tin nhắn, mute, hẹn giờ gửi                                                                    |
| **Customer**    | Customer, CustomerTag, CustomerNote, CustomerLearningNote, PipelineStage                                                                   | Khách hàng, nhãn, ghi chú, thông tin AI trích xuất, pipeline                                             |
| **AI**          | AiPersona, AiDraft, AiScenario, KnowledgeCandidate, KbCurateRun, AppSetting                                                                | Persona, bản nháp AI, kịch bản, bồi đắp KB, cấu hình                                                   |
| **Order**       | OrderEndpoint, ExternalOrder                                                                                                               | Cấu hình endpoint đích, lịch sử đơn hàng                                                               |
| **Product**     | Product, FeaturedProduct (JSON)                                                                                                            | Sản phẩm, danh mục nổi bật                                                                                 |
| **Content**     | ContentPost, ContentPostMedia, ContentPostTarget, PublishSchedule, Watermark                                                               | Bài đăng, media, đích đăng, lịch tự động, watermark                                                  |
| **Broadcast**   | BroadcastCampaign, BroadcastTarget, AudienceList                                                                                           | Chiến dịch gửi hàng loạt, target, danh sách đối tượng                                                 |
| **Follow-up**   | FollowUpRule                                                                                                                               | Quy tắc nhắc tự động                                                                                       |
| **Social**      | SocialAccount, TelegramBinding, FbComment, FbWebhookDedup                                                                                  | Tài khoản OAuth, binding Telegram, comment FB, chống trùng                                                  |
| **Other**       | Tag, QuickReply, Appointment, DailyMessageStat, Sticker, Article, SystemNotice, ApiKey, BankTransaction, Notification, WebhookSubscription | Nhãn, trả lời nhanh, lịch hẹn, thống kê, sticker, tin tức, thông báo, API key, giao dịch ngân hàng |

### Các nguyên tắc dữ liệu cốt lõi

- **Multi-tenant isolation**: Mọi bảng nghiệp vụ có cột `TenantId` — query luôn lọc theo tenant hiện tại.
- **Platform abstraction**: Cột `Platform` (zalo/fb_official/fb_cookie/telegram) trên Channel, Conversation, Customer, Message — tái sử dụng toàn bộ FK và logic.
- **Mã hóa nhạy cảm**: Cookie kênh, Page Token, OAuth Token đều mã hóa AES-256-GCM trước khi lưu DB.
- **Audit trail**: Tin AI gửi có cờ `IsAiGenerated` + `AiPersonaVersion`; mọi thay đổi pipeline/note ghi người thực hiện + thời gian.
- **Idempotent migration**: Mọi SQL migration đều IF NOT EXISTS — chạy lại không lỗi.

## 9. Các quyết định kiến trúc quan trọng (ADR)

| Mã     | Quyết định                                                                                | Lý do                                                                                                                                             |
| ------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| ADR-001 | Modular Monolith thay vì Microservice                                                       | Đội nhỏ, cùng domain, deploy đơn giản; module boundary rõ ràng cho phép tách sau; NestJS Module system hỗ trợ tốt                    |
| ADR-002 | Multi-channel bằng mở rộng cùng bảng (Platform column) thay vì bảng riêng mỗi kênh | Tái sử dụng toàn bộ FK, logic phân quyền, query sẵn có; thêm kênh mới chỉ cần thêm giá trị Platform + bridge mới                 |
| ADR-003 | AI Human-in-the-Loop (HITL) 2 cấp (L1/L2)                                                   | L1 an toàn cho khách quan trọng; L2 tăng tốc cho câu hỏi phổ biến; người dùng tự quyết định mức rủi ro                           |
| ADR-004 | Bridge pattern (sidecar Node.js) cho Zalo/Telegram                                           | Cô lập logic đặc thù kênh (zca-js, cookie-based); crash bridge không ảnh hưởng hệ thống chính; dễ update protocol riêng             |
| ADR-005 | Persona dạng Markdown + version                                                             | Dễ đọc/sửa cho người không biết code; version cho phép audit (tin AI gửi bằng persona nào); fallback từ per-account → global → file |
| ADR-006 | AI KB Curate với quy trình duyệt HITL                                                     | AI đề xuất kiến thức mới → admin duyệt trước khi ghi → tránh AI tự "ô nhiễm" knowledge base; cost cap tránh tốn token             |
| ADR-007 | PostgreSQL thay SQL Server                                                                   | Open-source, JSON/JSONB native, full-text search, extension ecosystem, phổ biến trong SaaS, chi phí thấp                                       |
| ADR-008 | Cloudflare R2 thay MinIO/local storage                                                       | Không egress fee, S3-compatible, CDN toàn cầu, managed service không cần vận hành                                                           |
| ADR-009 | TenantId trên mọi bảng (shared database, shared schema)                                   | Đơn giản vận hành; dễ query cross-tenant cho super admin; hiệu quả chi phí với SMB                                                       |
| ADR-010 | Gói dịch vụ với FeatureFlags JSON                                                        | Linh hoạt bật/tắt feature theo gói mà không cần sửa code; PlanGuard middleware kiểm tra runtime                                           |

## 10. Kết quả mong đợi và đóng góp của đề tài

## 10.1 Kết quả (Sản phẩm)

- 1. Một nền tảng web SaaS VieChat chạy được end-to-end theo luồng: Đăng ký → Kích hoạt → Liên kết kênh → Unified Inbox → AI tư vấn (L1/L2) → CRM Pipeline → Tạo đơn → Broadcast → Follow-up → Thanh toán gói.
- 2. Module hợp nhất đa kênh (Zalo + Facebook + Telegram) vào một inbox duy nhất với realtime WebSocket.
- 3. Module AI tư vấn HITL đa nhà cung cấp (Claude/OpenAI/Gemini) với persona tùy chỉnh và cơ chế tự học từ hội thoại.
- 4. Module CRM hoàn chỉnh: pipeline Kanban, khách hàng, nhãn, ghi chú, phân quyền 4 cấp.
- 5. Module tạo đơn hàng từ chat tích hợp hệ thống bán hàng bên ngoài (API endpoint tùy chỉnh).
- 6. Module Content Studio đăng nội dung đa nền tảng (Facebook, Google Business, YouTube).
- 7. Module Broadcast & Follow-up gửi tin hàng loạt và chăm sóc tự động.
- 8. Hệ thống multi-tenant hoàn chỉnh với 4 gói dịch vụ và tích hợp thanh toán (VNPAY, MoMo, VietQR).

## 10.2 Đóng góp

- **Về mặt học thuật**: Ứng dụng và đánh giá mô hình kiến trúc Modular Monolith trong NestJS cho hệ thống SaaS; thiết kế mô hình AI tư vấn Human-in-the-Loop (HITL) kết hợp cơ chế tự bồi đắp kiến thức; đề xuất pattern Platform Abstraction để hợp nhất đa kênh chat vào cùng schema dữ liệu.
- **Về mặt thực tiễn**: Cung cấp giải pháp All-in-one cho doanh nghiệp bán hàng trực tuyến tại Việt Nam — giảm thời gian phản hồi khách (AI tự trả lời 24/7), tăng tỷ lệ chốt đơn (AI điền sẵn thông tin), chuẩn hóa quy trình CSKH, và giảm chi phí vận hành (1 nền tảng thay nhiều công cụ rời rạc).

## 11. Kế hoạch thực hiện (đề xuất)

| Giai đoạn | Nội dung                                                                                                       | Thời gian dự kiến |
| ----------- | --------------------------------------------------------------------------------------------------------------- | -------------------- |
| 1           | Tổng quan tài liệu, phân tích hệ thống tham khảo (CODE_HATENA), thiết kế kiến trúc Modular Monolith | …                   |
| 2           | Thiết kế CSDL (PostgreSQL), ERD, cấu trúc module NestJS + Next.js                                           | …                   |
| 3           | Cài đặt module Auth + Tenant + User + Channel (Zalo Bridge)                                                  | …                   |
| 4           | Cài đặt module Inbox + Realtime (WebSocket) + Customer CRM                                                   | …                   |
| 5           | Cài đặt module AI Assistant (L1/L2) + AI Learning + KB Curate                                                | …                   |
| 6           | Cài đặt module Order + Product + Content Studio                                                              | …                   |
| 7           | Cài đặt module Broadcast + Follow-up + Birthday + Appointment                                                | …                   |
| 8           | Cài đặt module Billing (VNPAY, MoMo) + Landing + Public pages                                                | …                   |
| 9           | Tích hợp Facebook Messenger + Telegram + kiểm thử tích hợp                                                | …                   |
| 10          | Đánh giá, đo lường chỉ số, viết báo cáo khóa luận                                                  | …                   |

## 12. Tài liệu tham khảo (khởi tạo)

- 1. NestJS Documentation — https://docs.nestjs.com/
- 2. Next.js Documentation — https://nextjs.org/docs
- 3. PostgreSQL 16 Documentation — https://www.postgresql.org/docs/16/
- 4. Prisma ORM Documentation — https://www.prisma.io/docs
- 5. Cloudflare R2 Documentation — https://developers.cloudflare.com/r2/
- 6. Socket.IO Documentation — https://socket.io/docs/
- 7. BullMQ Documentation — https://docs.bullmq.io/
- 8. Anthropic Claude API Reference — https://docs.anthropic.com/
- 9. OpenAI API Reference — https://platform.openai.com/docs/
- 10. Google Gemini API — https://ai.google.dev/docs
- 11. zca-js (Zalo Client API) — GitHub repository
- 12. Facebook Messenger Platform — https://developers.facebook.com/docs/messenger-platform/
- 13. Telegram Bot API — https://core.telegram.org/bots/api
- 14. VNPAY Integration Guide — https://sandbox.vnpayment.vn/
- 15. MoMo Payment Gateway — https://developers.momo.vn/
- 16. Kamil Grzybek — Modular Monolith with DDD (2019) — Tham khảo pattern Modular Monolith.
- 17. Sam Newman — Building Microservices (O'Reilly, 2021) — Chương Monolith First + Decomposition Patterns.
