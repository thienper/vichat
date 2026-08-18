/**
 * One-shot CHẨN ĐOÁN (read-only, không sửa dữ liệu): liệt kê các nhóm Customer/Conversation
 * bị trùng theo (tenantId, platform, remoteId) / (tenantId, channelId, remoteId).
 *
 * Tại sao cần: migration 20260818000000_add_customer_conversation_unique_constraints thêm
 * @@unique cho 2 cặp cột này để chặn race condition trong receiveInboundMessage() (2 tin
 * nhắn đến gần như đồng thời cho cùng 1 khách/hội thoại MỚI có thể cùng tạo mới → duplicate
 * row). Nếu DB hiện tại đã có duplicate từ trước, migration sẽ FAIL — chạy script này trước
 * để biết cần merge thủ công những gì.
 *
 * Script này KHÔNG tự động xóa/merge — chỉ in ra danh sách để bạn quyết định cách xử lý
 * (thường là: giữ row cũ nhất, chuyển Conversation/Message/Tag liên quan sang row đó, xóa
 * row thừa).
 *
 * Usage:
 *   cd backend
 *   npx ts-node scripts/check-duplicate-customers-conversations.ts
 */

import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const duplicateCustomers = await prisma.$queryRaw<
    Array<{ tenantId: string; platform: string; remoteId: string; count: bigint; ids: string[] }>
  >`
    SELECT "tenantId", "platform", "remoteId", COUNT(*) as count, ARRAY_AGG("id" ORDER BY "createdAt") as ids
    FROM "Customer"
    WHERE "platform" IS NOT NULL AND "remoteId" IS NOT NULL
    GROUP BY "tenantId", "platform", "remoteId"
    HAVING COUNT(*) > 1
  `;

  const duplicateConversations = await prisma.$queryRaw<
    Array<{ tenantId: string; channelId: string; remoteId: string; count: bigint; ids: string[] }>
  >`
    SELECT "tenantId", "channelId", "remoteId", COUNT(*) as count, ARRAY_AGG("id" ORDER BY "createdAt") as ids
    FROM "Conversation"
    GROUP BY "tenantId", "channelId", "remoteId"
    HAVING COUNT(*) > 1
  `;

  console.log(`\n=== Duplicate Customer (tenantId, platform, remoteId) ===`);
  if (duplicateCustomers.length === 0) {
    console.log('Không có — an toàn để chạy migration.');
  } else {
    for (const row of duplicateCustomers) {
      console.log(
        `  tenant=${row.tenantId} platform=${row.platform} remoteId=${row.remoteId} ` +
        `→ ${row.count} rows: [${row.ids.join(', ')}] (row đầu = cũ nhất, nên giữ lại)`,
      );
    }
  }

  console.log(`\n=== Duplicate Conversation (tenantId, channelId, remoteId) ===`);
  if (duplicateConversations.length === 0) {
    console.log('Không có — an toàn để chạy migration.');
  } else {
    for (const row of duplicateConversations) {
      console.log(
        `  tenant=${row.tenantId} channel=${row.channelId} remoteId=${row.remoteId} ` +
        `→ ${row.count} rows: [${row.ids.join(', ')}] (row đầu = cũ nhất, nên giữ lại)`,
      );
    }
  }

  const totalDuplicateGroups = duplicateCustomers.length + duplicateConversations.length;
  console.log(
    totalDuplicateGroups === 0
      ? '\n✓ Không phát hiện duplicate nào. Có thể chạy migration ngay.'
      : `\n✗ Phát hiện ${totalDuplicateGroups} nhóm duplicate. Cần merge thủ công trước khi chạy migration ` +
        `20260818000000_add_customer_conversation_unique_constraints (nếu không migration sẽ fail).`,
  );
}

main()
  .catch((err) => {
    console.error('Lỗi khi chạy script:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
