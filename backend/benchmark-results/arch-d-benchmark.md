# BÁO CÁO THỰC NGHIỆM ARCH-D TRÊN DỮ LIỆU THẬT VICHAT

- **Thời gian chạy:** 2026-11-24T15:04:43.423Z
- **Tenant kiểm thử:** `a0f9aa14-a8c6-4546-8dfd-03beef870677` (88 DocumentChunks)
- **Số câu truy vấn:** 17 truy vấn (5 nhóm nghiệp vụ)
- **Reranker (Tầng 4):** `jina` / `jina-reranker-v2-base-multilingual`
- **Kiểm thử cô lập Tenant (4 chế độ):** ✅ PASS (0 bản ghi rò rỉ)

## 1. Bảng so sánh độ chính xác truy xuất (ARCH-A / B / C / D)

| Kiến trúc | Hit@1 | Hit@5 | Hit@10 | P@5 | MRR@10 | nDCG@10 |
|---|---:|---:|---:|---:|---:|---:|
| **ARCH-A** | 82.4% | 82.4% | 94.1% | 0.383 | 0.843 | 0.838 |
| **ARCH-B** | 76.5% | 82.4% | 82.4% | 0.522 | 0.794 | 0.802 |
| **ARCH-C** | 82.4% | 88.2% | 94.1% | 0.422 | 0.853 | 0.846 |
| **ARCH-D** | 88.2% | 100% | 100% | 0.35 | 0.926 | 0.938 |

## 2. Bảng độ trễ thực tế từng tầng (ms)

| Kiến trúc | Filter (ms) | Dense (ms) | Sparse (ms) | RRF (ms) | Rerank (ms) | Avg Total (ms) | P50 (ms) | P95 (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **ARCH-A** | 0.47 | 526.76 | 0 | 0 | 0 | 527.29 | 524 | 777 |
| **ARCH-B** | 0.18 | 0 | 33.18 | 0 | 0 | 33.59 | 30 | 91 |
| **ARCH-C** | 0.41 | 483.47 | 54 | 0.35 | 0 | 538.29 | 555 | 826 |
| **ARCH-D** | 0.29 | 507.35 | 47.76 | 0.18 | 578.88 | 1086.82 | 1048 | 1966 |
