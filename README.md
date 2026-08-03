# VieChat — Unified Inbox & AI Sales Assistant

> Nền tảng SaaS hợp nhất đa kênh chat tích hợp AI tư vấn tự động, tạo đơn hàng và chăm sóc khách hàng cho doanh nghiệp bán hàng trực tuyến tại Việt Nam.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | NestJS (Modular Monolith) |
| Frontend | Next.js 14+ (App Router) |
| Database | PostgreSQL 16 |
| ORM | Prisma |
| Cache/Queue | Redis 7 + BullMQ |
| File Storage | Cloudflare R2 |
| AI | Claude / OpenAI / Gemini |
| Realtime | Socket.IO |

## Quick Start

```bash
# 1. Clone & install
cd VieChat

# 2. Backend
cd backend
npm install
cp .env.example .env
npm run start:dev

# 3. Frontend
cd ../frontend
npm install
cp .env.local.example .env.local
npm run dev

# 4. Docker (alternative)
docker-compose up -d
```

## Project Structure

```
VieChat/
├── backend/              ← NestJS Backend (Modular Monolith)
├── frontend/             ← Next.js Frontend (App Router)
├── docker-compose.yml    ← PostgreSQL + Redis + Services
└── README.md
```

## License

Private — Khóa luận tốt nghiệp.
