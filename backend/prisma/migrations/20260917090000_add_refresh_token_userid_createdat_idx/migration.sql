-- Performance fix for GET /user/me/sessions
--
-- listSessions() filters by userId and orders by createdAt DESC.
-- Without this composite index Postgres uses @@index([userId]) for the
-- WHERE clause, then performs an explicit Sort over all matching rows.
-- Once any user accumulates a large rotation history (revoked but
-- un-purged refresh tokens), that Sort becomes the dominant cost.
--
-- The new index supports WHERE userId = $1 ORDER BY createdAt DESC
-- in a single descending B-tree scan — no Sort node.

CREATE INDEX IF NOT EXISTS "RefreshToken_userId_createdAt_idx"
  ON "RefreshToken" ("userId", "createdAt" DESC);
