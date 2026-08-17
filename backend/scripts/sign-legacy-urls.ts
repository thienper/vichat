/**
 * One-shot script: Re-sign tất cả URL R2 trong DB (Channel/Customer/Conversation/User/Message)
 * với HMAC signature mới từ MediaSignService.
 *
 * Tại sao cần: Trước fix batch 2026-08, URL R2 được lưu trong DB không có chữ ký.
 * Sau fix, endpoint /api/v1/inbox/media/* yêu cầu `?exp=&sig=` — URL cũ sẽ 401.
 * Chạy script này MỘT LẦN sau khi deploy để re-sign mọi URL đã tồn tại.
 *
 * Usage:
 *   cd backend
 *   npx ts-node scripts/sign-legacy-urls.ts
 *
 * Idempotent: chỉ update rows chưa có `sig=` trong URL. Re-run không gây side-effect.
 *
 * Env required: MEDIA_SIGNING_KEY, DATABASE_URL, DIRECT_URL (giống dev/prod runtime).
 */

import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import * as crypto from 'crypto';

const SIGNED_TTL_SECONDS = 30 * 24 * 3600; // 30 ngày — đủ cho cache + lưu lại lâu dài

function loadSecret(): Buffer {
  const raw = process.env.MEDIA_SIGNING_KEY;
  if (!raw || raw.length < 32) {
    throw new Error('MEDIA_SIGNING_KEY is required (>=32 chars). Generate with `openssl rand -hex 32`.');
  }
  return Buffer.from(raw, 'utf8');
}

function extractKey(url: string): string | null {
  const idx = url.indexOf('/inbox/media/');
  if (idx < 0) return null;
  const after = url.substring(idx + '/inbox/media/'.length);
  const q = after.indexOf('?');
  return q >= 0 ? after.substring(0, q) : after;
}

function computeSig(secret: Buffer, key: string, exp: number): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`${key}:${exp}`)
    .digest('hex')
    .slice(0, 32);
}

interface SignTarget {
  id: string;
  url: string;
}

/** Returns true nếu URL cần re-sign (chứa /inbox/media/ và chưa có sig=) */
function needsSigning(url: string): boolean {
  return !!url && url.includes('/inbox/media/') && !url.includes('sig=');
}

async function processTable(
  prisma: PrismaClient,
  tableName: 'Channel' | 'Customer' | 'Conversation' | 'User' | 'Message',
  columnName: string,
  secret: Buffer,
  stats: { total: number; updated: number },
): Promise<void> {
  console.log(`\n[${tableName}] Scanning ${columnName}...`);

  // Pagination vì có thể có hàng triệu rows
  const PAGE_SIZE = 500;
  let cursor: string | undefined = undefined;
  let scannedInTable = 0;

  while (true) {
    // Raw query để handle JSON columns (User.avatarUrl) và bigint (Message.id) — TS types OK
    const rows: SignTarget[] = await (prisma as any)[tableName.toLowerCase()].findMany({
      where: { [columnName]: { contains: '/inbox/media/' } },
      select: { id: true, [columnName]: true },
      take: PAGE_SIZE,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: { id: 'asc' },
    });

    if (rows.length === 0) break;

    for (const row of rows) {
      scannedInTable++;
      stats.total++;
      const url = (row as any)[columnName];
      if (!url || !needsSigning(url)) continue;

      const key = extractKey(url);
      if (!key) continue;

      const exp = Math.floor(Date.now() / 1000) + SIGNED_TTL_SECONDS;
      const sig = computeSig(secret, key, exp);
      const signedUrl = `${url}?exp=${exp}&sig=${sig}`;

      await (prisma as any)[tableName.toLowerCase()].update({
        where: { id: row.id },
        data: { [columnName]: signedUrl },
      });
      stats.updated++;
    }

    cursor = rows[rows.length - 1].id;
    if (rows.length < PAGE_SIZE) break;
  }

  console.log(`[${tableName}] Scanned ${scannedInTable} rows, updated ${stats.updated} URLs.`);
}

async function main() {
  const secret = loadSecret();
  console.log('✓ Loaded MEDIA_SIGNING_KEY.');

  const prisma = new PrismaClient();
  try {
    await prisma.$connect();
    console.log('✓ Connected to DB.');

    const stats = { total: 0, updated: 0 };

    // Channel.avatarUrl
    await processTable(prisma, 'Channel', 'avatarUrl', secret, stats);
    // Customer.avatarUrl
    await processTable(prisma, 'Customer', 'avatarUrl', secret, stats);
    // Conversation.avatarUrl (group avatar)
    await processTable(prisma, 'Conversation', 'avatarUrl', secret, stats);
    // User.avatarUrl (staff avatar — may be R2 for Telegram channel owners)
    await processTable(prisma, 'User', 'avatarUrl', secret, stats);
    // Message.mediaUrl — quét cả 2 columns phổ biến
    await processTable(prisma, 'Message', 'mediaUrl', secret, stats);

    console.log(`\n✅ Done. Total scanned: ${stats.total}, total updated: ${stats.updated}.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Backfill failed:', err);
  process.exit(1);
});
