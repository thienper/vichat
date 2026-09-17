#!/bin/bash
# ════════════════════════════════════════════════════════════════════════
# ViChat — Full Docker deployment script
# Migrates from PM2 to Docker Compose production stack.
# ════════════════════════════════════════════════════════════════════════
set -euo pipefail

COMPOSE_FILE="/home/vichat/docker-compose.prod.yml"
ENV_FILE="/home/vichat/.env.production"
PROJECT_DIR="/home/vichat"

echo "╔════════════════════════════════════════════════════════════════╗"
echo "║           ViChat — Docker Production Deployment              ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""

# ─── Pre-flight checks ───────────────────────────────────────────────
echo "▸ Pre-flight checks..."
if ! command -v docker &>/dev/null; then
  echo "  ✘ Docker not installed. Run: curl -fsSL https://get.docker.com | sh"
  exit 1
fi
echo "  ✔ Docker: $(docker --version | cut -d' ' -f3)"

if [ ! -f "${ENV_FILE}" ]; then
  echo "  ✘ ${ENV_FILE} not found. Copy from .env.production.example and fill in values."
  exit 1
fi
echo "  ✔ .env.production exists"

if [ ! -f "${COMPOSE_FILE}" ]; then
  echo "  ✘ ${COMPOSE_FILE} not found."
  exit 1
fi
echo "  ✔ docker-compose.prod.yml exists"
echo ""

# ─── Step 1: Stop PM2 ────────────────────────────────────────────────
echo "▸ Step 1: Stopping PM2 processes..."
if command -v pm2 &>/dev/null; then
  pm2 stop all 2>/dev/null || true
  echo "  ✔ PM2 processes stopped"
else
  echo "  ⊘ PM2 not found (already using Docker?)"
fi
echo ""

# ─── Step 2: Build & Start Docker Stack ──────────────────────────────
echo "▸ Step 2: Building & starting Docker stack..."
echo "  This will take a few minutes on first build..."
cd "${PROJECT_DIR}"
docker compose -f "${COMPOSE_FILE}" --env-file "${ENV_FILE}" -p vichat-prod up -d --build 2>&1

echo ""
echo "▸ Step 3: Waiting for services to be healthy..."

# Wait for all services
SERVICES=("vichat-postgres" "vichat-redis" "vichat-backend" "vichat-frontend" "vichat-admin")
MAX_WAIT=180  # 3 minutes max
ELAPSED=0

for svc in "${SERVICES[@]}"; do
  echo "  Waiting for ${svc}..."
  while true; do
    STATUS=$(docker inspect --format='{{.State.Health.Status}}' "${svc}" 2>/dev/null || echo "not-found")
    if [ "${STATUS}" = "healthy" ]; then
      echo "    ✔ ${svc} is healthy"
      break
    elif [ "${STATUS}" = "not-found" ]; then
      echo "    ✘ ${svc} container not found"
      break
    fi
    if [ $ELAPSED -ge $MAX_WAIT ]; then
      echo "    ⚠ Timeout waiting for ${svc} (status: ${STATUS})"
      break
    fi
    sleep 5
    ELAPSED=$((ELAPSED + 5))
  done
done

echo ""

# ─── Step 4: Show status ─────────────────────────────────────────────
echo "▸ Step 4: Container status:"
docker compose -f "${COMPOSE_FILE}" --env-file "${ENV_FILE}" -p vichat-prod ps
echo ""

# ─── Step 5: Quick health checks ─────────────────────────────────────
echo "▸ Step 5: Health checks..."

# Redis
if docker exec vichat-redis redis-cli ping | grep -q PONG; then
  echo "  ✔ Redis: PONG"
else
  echo "  ✘ Redis: not responding"
fi

# Postgres
if docker exec vichat-postgres pg_isready -U vichat -d vichat &>/dev/null; then
  echo "  ✔ PostgreSQL: ready"
else
  echo "  ✘ PostgreSQL: not ready"
fi

# pgvector
PGVECTOR=$(docker exec vichat-postgres psql -U vichat -d vichat -t -c "SELECT extname FROM pg_extension WHERE extname='vector';" 2>/dev/null | tr -d ' ')
if [ "${PGVECTOR}" = "vector" ]; then
  echo "  ✔ pgvector: installed"
else
  echo "  ⊘ pgvector: not found (will be created on init)"
fi

# API
sleep 2
if curl -sf http://localhost:3101 >/dev/null 2>&1; then
  echo "  ✔ Backend API: responding on port 3101"
else
  echo "  ⊘ Backend API: not responding yet (may still be starting)"
fi

# Frontend
if curl -sf http://localhost:3000 >/dev/null 2>&1; then
  echo "  ✔ Frontend: responding on port 3000"
else
  echo "  ⊘ Frontend: not responding yet (may still be starting)"
fi

# Admin
if curl -sf http://localhost:3002 >/dev/null 2>&1; then
  echo "  ✔ Admin: responding on port 3002"
else
  echo "  ⊘ Admin: not responding yet (may still be starting)"
fi

echo ""
echo "════════════════════════════════════════════════════════════════"
echo "  Deployment complete!"
echo ""
echo "  Next steps:"
echo "    1. Restore database: bash scripts/restore-to-docker.sh"
echo "    2. Check logs:       docker compose -f docker-compose.prod.yml logs -f api"
echo "    3. Cleanup PM2:      pm2 delete all"
echo "════════════════════════════════════════════════════════════════"
