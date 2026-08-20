// Load .env (DATABASE_URL, SEED_*) so this script works standalone via ts-node,
// e.g. `npm run seed` — the Nest app gets these via @nestjs/config, but this
// script does not.
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

/**
 * Creates the first Role + Tenant + User so login is possible after the
 * auto-create-on-login behaviour was removed.
 *
 * Configurable via env:
 *   SEED_EMAIL, SEED_PASSWORD, SEED_FULLNAME, SEED_COMPANY, SEED_PHONE
 *
 * Run with:  npm run seed
 */
const prisma = new PrismaClient();

const TRIAL_DURATION_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

// Toàn bộ role hệ thống cần có mặt để StaffService.getRoleByName() hoạt động.
// Upsert trước khi check user để re-run seed không phá vỡ luồng.
const REQUIRED_ROLES = ['admin', 'orgadmin', 'manager', 'staff'] as const;

async function ensureRoles() {
  for (const name of REQUIRED_ROLES) {
    await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }
  console.log(`✅ Ensured roles: ${REQUIRED_ROLES.join(', ')}`);
}

// Gói dịch vụ chuẩn — upsert theo id để re-run an toàn.
const PACKAGES = [
  {
    id: 1,
    name: 'free',
    priceMonthly: 0,
    maxZaloAccounts: 1,
    maxStaff: 1,
    featureFlags: { ai: true, aiMessagesLimit: 100, antiban: 'basic', broadcast: false },
  },
  {
    id: 2,
    name: 'pro',
    priceMonthly: 2000,
    maxZaloAccounts: 5,
    maxStaff: -1,
    featureFlags: { ai: true, aiMessagesLimit: 5000, antiban: 'advanced', broadcast: true, crm: true },
  },
  {
    id: 3,
    name: 'enterprise',
    priceMonthly: 0, // Liên hệ tư vấn — giá riêng
    maxZaloAccounts: -1,
    maxStaff: -1,
    featureFlags: { ai: true, aiMessagesLimit: -1, antiban: 'advanced', broadcast: true, crm: true, custom: true },
  },
] as const;

async function ensurePackages() {
  for (const pkg of PACKAGES) {
    await prisma.package.upsert({
      where: { id: pkg.id },
      update: {
        name: pkg.name,
        priceMonthly: pkg.priceMonthly,
        maxZaloAccounts: pkg.maxZaloAccounts,
        maxStaff: pkg.maxStaff,
        featureFlags: pkg.featureFlags,
      },
      create: pkg,
    });
  }
  console.log(`✅ Ensured packages: ${PACKAGES.map((p) => p.name).join(', ')}`);
}

async function main() {
  // 1. Đảm bảo đủ role trước — re-runnable an toàn.
  await ensureRoles();

  // 2. Đảm bảo đủ gói dịch vụ.
  await ensurePackages();

  const email = (process.env.SEED_EMAIL || 'admin@vichat.vn').toLowerCase().trim();
  const password = process.env.SEED_PASSWORD || '123456';
  const fullName = process.env.SEED_FULLNAME || 'Quản trị viên';
  const companyName = process.env.SEED_COMPANY || 'ViChat Store';
  const phone = process.env.SEED_PHONE || '0987654321';

  const role = await prisma.role.findUniqueOrThrow({ where: { name: 'orgadmin' } });

  const existing = await prisma.user.findFirst({ where: { email } });
  if (existing) {
    console.log(`ℹ️  Seed user ${email} already exists — skipping.`);
    return;
  }

  const tenant = await prisma.tenant.create({
    data: {
      name: companyName,
      slug: `vichat-store-${Math.floor(1000 + Math.random() * 9000)}`,
      trialEndsAt: new Date(Date.now() + TRIAL_DURATION_MS),
    },
  });

  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: {
      tenantId: tenant.id,
      roleId: role.id,
      username: email.split('@')[0],
      email,
      phone,
      passwordHash,
      displayName: fullName,
      isActive: true,
      activatedAt: new Date(),
    },
  });

  console.log(`✅ Seeded tenant "${companyName}" and user:`);
  console.log(`   email   : ${email}`);
  console.log(`   password: ${password}`);
  console.log(`   role    : orgadmin`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
