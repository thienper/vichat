#!/bin/bash
# ════════════════════════════════════════════════════════════════════════
# Restore Supabase backup into Docker PostgreSQL
# Run AFTER docker compose is up and postgres is healthy.
# ════════════════════════════════════════════════════════════════════════
set -euo pipefail

BACKUP_DIR="/home/vichat/backups"
COMPOSE_FILE="/home/vichat/docker-compose.prod.yml"
ENV_FILE="/home/vichat/.env.production"

# Find the latest backup file
BACKUP_FILE=$(ls -t "${BACKUP_DIR}"/supabase_backup_*.sql 2>/dev/null | head -1)
if [ -z "${BACKUP_FILE}" ]; then
  echo "✘ No backup file found in ${BACKUP_DIR}"
  exit 1
fi

echo "╔════════════════════════════════════════════╗"
echo "║  Restore Database to Docker PostgreSQL     ║"
echo "╚════════════════════════════════════════════╝"
echo ""
echo "→ Backup file: ${BACKUP_FILE}"
echo "→ Target: vichat-postgres container"
echo ""

# Load env vars
source <(grep -E '^(POSTGRES_DB|POSTGRES_USER|POSTGRES_PASSWORD)=' "${ENV_FILE}")

# Wait for postgres to be healthy
echo "▸ Waiting for PostgreSQL container to be healthy..."
for i in $(seq 1 30); do
  if docker exec vichat-postgres pg_isready -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" &>/dev/null; then
    echo "  ✔ PostgreSQL is ready"
    break
  fi
  if [ $i -eq 30 ]; then
    echo "  ✘ PostgreSQL did not become ready in time"
    exit 1
  fi
  sleep 2
done

# Ensure pgvector extension exists
echo "▸ Ensuring pgvector extension..."
docker exec vichat-postgres psql -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" -c "CREATE EXTENSION IF NOT EXISTS vector;" 2>/dev/null
echo "  ✔ pgvector extension ready"

# Restore backup
echo "▸ Restoring backup..."
docker exec -i vichat-postgres psql \
  -U "${POSTGRES_USER}" \
  -d "${POSTGRES_DB}" \
  --set ON_ERROR_STOP=off \
  < "${BACKUP_FILE}" 2>&1 | tail -5

echo ""
echo "▸ Verifying restore..."

# Count tables and rows
TABLE_COUNT=$(docker exec vichat-postgres psql -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" -t -c \
  "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';")
echo "  ✔ Tables: ${TABLE_COUNT}"

# Show top tables by row count
echo ""
echo "▸ Top tables by row count:"
docker exec vichat-postgres psql -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" -c \
  "SELECT schemaname, relname AS table_name, n_live_tup AS row_count FROM pg_stat_user_tables ORDER BY n_live_tup DESC LIMIT 15;"

# Check pgvector
echo ""
echo "▸ pgvector extension check:"
docker exec vichat-postgres psql -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" -c \
  "SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';"

echo ""
echo "✔ Database restore completed!"
