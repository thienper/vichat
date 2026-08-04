# syntax=docker/dockerfile:1
# VieChat Backend — NestJS + Prisma, production multi-stage build.
# Runs `prisma migrate deploy` on startup, then `node dist/main`.

# ─── deps: install all deps (incl. native build of bcrypt) ────────────────
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat python3 make g++
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

# ─── builder: generate Prisma client + compile TS ─────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build
# Drop dev tooling (nest cli, eslint, typescript...). Prisma CLI stays because
# it lives in `dependencies` — needed for `migrate deploy` at runtime.
RUN npm prune --omit=dev

# ─── dev: bind-mounted source, hot reload ─────────────────────────────────
FROM node:20-alpine AS dev
# openssl = libssl 3.x (Alpine 3 ships 3.x; Prisma's linux-musl-openssl-3.0.x
# engine links against it). libc6-compat + python3/make/g++ cover bcrypt native
# build in case prebuilt binaries don't ship for musl.
RUN apk add --no-cache libc6-compat openssl python3 make g++
WORKDIR /app
# Install all deps (incl. dev: nest cli, ts-node, typescript, eslint...)
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci
# Generate Prisma client. binaryTargets in schema.prisma covers both the host
# (native) and the Alpine runtime (linux-musl-openssl-3.0.x).
RUN npx prisma generate
EXPOSE 3001
# nest start --watch handles its own restart on file changes inside /app.
CMD ["npm", "run", "start:dev"]

# ─── runner: minimal production image ─────────────────────────────────────
FROM node:20-alpine AS runner
ENV NODE_ENV=production
WORKDIR /app

RUN apk add --no-cache libc6-compat openssl tini

# Non-root user
RUN addgroup -g 1001 -S nodejs && adduser -S -u 1001 -G nodejs nestjs

COPY --from=builder --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/dist ./dist
COPY --from=builder --chown=nestjs:nodejs /app/package.json ./package.json
COPY --from=builder --chown=nestjs:nodejs /app/prisma ./prisma

USER nestjs
EXPOSE 3001

# tini → PID 1 for proper SIGTERM / graceful shutdown
ENTRYPOINT ["/sbin/tini", "--"]
# Apply pending migrations, then boot the API
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && node dist/main"]
