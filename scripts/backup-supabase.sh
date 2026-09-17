#!/bin/bash
# ════════════════════════════════════════════════════════════════════════
# Backup Supabase PostgreSQL to local file
# Uses Docker postgres:16-alpine for pg_dump (no need to install on host)
# ════════════════════════════════════════════════════════════════════════
set -euo pipefail

BACKUP_DIR="/home/vichat/backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/supabase_backup_${TIMESTAMP}.sql"

# Supabase DIRECT_URL (port 5432, not pgbouncer 6543)
# Format: postgresql://user:pass@host:port/db
SUPABASE_HOST="aws-0-ap-southeast-1.pooler.supabase.com"
SUPABASE_PORT="5432"
SUPABASE_USER="postgres.cbffgnedzrhirvhltjwh"
SUPABASE_PASS="vTneLzYx3PP2ZIbe"
SUPABASE_DB="postgres"

echo "╔════════════════════════════════════════════╗"
echo "║  Supabase Database Backup                  ║"
echo "╚════════════════════════════════════════════╝"
echo ""
echo "→ Host: ${SUPABASE_HOST}:${SUPABASE_PORT}"
echo "→ Database: ${SUPABASE_DB}"
echo "→ Output: ${BACKUP_FILE}"
echo ""

# Use Docker postgres image for pg_dump (avoids installing postgres-client on host)
echo "▸ Pulling postgres:16-alpine image..."
docker pull postgres:17-alpine --quiet

echo "▸ Running pg_dump..."
docker run --rm \
  -e PGPASSWORD="${SUPABASE_PASS}" \
  -v "${BACKUP_DIR}:/backups" \
  postgres:17-alpine \
  pg_dump \
    --host="${SUPABASE_HOST}" \
    --port="${SUPABASE_PORT}" \
    --username="${SUPABASE_USER}" \
    --dbname="${SUPABASE_DB}" \
    --no-owner \
    --no-privileges \
    --no-comments \
    --clean \
    --if-exists \
    --schema=public \
    --schema=extensions \
    --file="/backups/supabase_backup_${TIMESTAMP}.sql"

FILESIZE=$(du -h "${BACKUP_FILE}" | cut -f1)
echo ""
echo "✔ Backup completed: ${BACKUP_FILE} (${FILESIZE})"
echo ""
echo "▸ Verifying backup file..."
# Quick sanity check: file exists and has content
if [ -s "${BACKUP_FILE}" ]; then
  LINE_COUNT=$(wc -l < "${BACKUP_FILE}")
  echo "✔ Backup file has ${LINE_COUNT} lines"
  echo ""
  echo "▸ Tables found in backup:"
  grep -c "^CREATE TABLE" "${BACKUP_FILE}" || echo "  (tables may use IF NOT EXISTS syntax)"
  grep "^CREATE TABLE" "${BACKUP_FILE}" | head -20 || true
else
  echo "✘ ERROR: Backup file is empty!"
  exit 1
fi
