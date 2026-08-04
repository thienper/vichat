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

async function main() {
  const email = (process.env.SEED_EMAIL || 'admin@viechat.vn').toLowerCase().trim();
  const password = process.env.SEED_PASSWORD || '123456';
  const fullName = process.env.SEED_FULLNAME || 'Quản trị viên';
  const companyName = process.env.SEED_COMPANY || 'VieChat Store';
  const phone = process.env.SEED_PHONE || '0987654321';

  const role = await prisma.role.upsert({
    where: { name: 'orgadmin' },
    update: {},
    create: { name: 'orgadmin' },
  });

  const existing = await prisma.user.findFirst({ where: { email } });
  if (existing) {
    console.log(`ℹ️  Seed user ${email} already exists — skipping.`);
    return;
  }

  const tenant = await prisma.tenant.create({
    data: {
      name: companyName,
      slug: `viechat-store-${Math.floor(1000 + Math.random() * 9000)}`,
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
