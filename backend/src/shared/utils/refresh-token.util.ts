import * as crypto from 'crypto';
import type { PrismaService } from '../../infra/prisma.service';

/**
 * Shared refresh-token helpers used by both user (`auth.service.ts`) and
 * super-admin (`admin-auth.service.ts`) login flows so they mint, lookup,
 * and persist RefreshToken rows through one entry point.
 *
 * Centralising this logic eliminated the previous divergence where auth.service
 * minted a UUID on every rotation (causing 1 device to look like many) and
 * admin-auth reimplemented the same create-on-login pattern from scratch.
 */

export interface RefreshTokenMeta {
  userAgent?: string;
  ip?: string;
}

export interface RefreshTokenRecord {
  id: string;
  raw: string;
  sessionId: string;
  tokenHash: string;
}

export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

/** Hashes a raw opaque refresh token for at-rest storage (sha256). */
export function hashRefreshToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

/**
 * Look up the active (non-revoked, non-expired) RefreshToken for the same
 * (userId, userAgent, ip) triple. Returns the latest sessionId if one exists.
 *
 * Used to keep a stable sessionId across rotations AND to make repeat logins
 * from the same browser not bloat the security screen with duplicates.
 */
export async function findReusableSessionId(
  prisma: PrismaService,
  userId: string,
  meta: RefreshTokenMeta,
): Promise<string | null> {
  const existing = await prisma.refreshToken.findFirst({
    where: {
      userId,
      userAgent: meta.userAgent ?? null,
      ip: meta.ip ?? null,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
    select: { sessionId: true },
  });
  return existing?.sessionId ?? null;
}

/**
 * Mint a new RefreshToken row. Caller MUST pass an explicit sessionId to keep
 * session identity stable across rotations — prefer findReusableSessionId().
 */
export async function createRefreshTokenRecord(
  prisma: PrismaService,
  userId: string,
  meta: RefreshTokenMeta,
  sessionId: string,
  ttlMs: number = REFRESH_TOKEN_TTL_MS,
): Promise<RefreshTokenRecord> {
  const raw = crypto.randomBytes(48).toString('base64url');
  const tokenHash = hashRefreshToken(raw);
  const created = await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash,
      sessionId,
      expiresAt: new Date(Date.now() + ttlMs),
      userAgent: meta.userAgent,
      ip: meta.ip,
    },
    select: { id: true },
  });
  return { id: created.id, raw, sessionId, tokenHash };
}

/**
 * Revoke every still-valid RefreshToken belonging to a user. Used by
 * refresh-reuse theft detection and the "logout all other devices" endpoint.
 */
export async function revokeAllUserTokens(
  prisma: PrismaService,
  userId: string,
): Promise<number> {
  const result = await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return result.count;
}

/**
 * Revoke all active RefreshToken rows for a user EXCEPT the supplied sessionId
 * (the one currently authenticated). Used by the "sign out other devices" UI.
 */
export async function revokeAllOtherTokens(
  prisma: PrismaService,
  userId: string,
  keepSessionId: string,
): Promise<number> {
  const result = await prisma.refreshToken.updateMany({
    where: {
      userId,
      sessionId: { not: keepSessionId },
      revokedAt: null,
    },
    data: { revokedAt: new Date() },
  });
  return result.count;
}
