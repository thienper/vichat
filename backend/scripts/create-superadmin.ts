import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Creating / Updating SuperAdmin Account ---');

  // 1. Ensure superadmin role exists
  const superAdminRole = await prisma.role.upsert({
    where: { name: 'superadmin' },
    update: {},
    create: { name: 'superadmin' },
  });
  console.log(`✅ Role 'superadmin' verified: ${superAdminRole.id}`);

  // 2. Ensure system tenant exists
  let tenant = await prisma.tenant.findFirst({
    where: { slug: 'system-vichat-platform' },
  });

  if (!tenant) {
    tenant = await prisma.tenant.findFirst();
  }

  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: 'ViChat System Platform',
        slug: 'system-vichat-platform',
        trialEndsAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      },
    });
    console.log(`✅ Created system tenant: ${tenant.name}`);
  } else {
    console.log(`✅ Using tenant: ${tenant.name} (${tenant.id})`);
  }

  const email = 'superadmin@vichat.vn'.toLowerCase().trim();
  const rawPassword = 'superadmin123@';
  const passwordHash = await bcrypt.hash(rawPassword, 10);

  const existing = await prisma.user.findFirst({
    where: { email },
  });

  if (existing) {
    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: {
        roleId: superAdminRole.id,
        passwordHash,
        isActive: true,
        displayName: 'Super Admin',
      },
    });
    console.log(`✅ Updated existing user to SuperAdmin: ${updated.email}`);
  } else {
    const created = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        roleId: superAdminRole.id,
        username: 'superadmin',
        email,
        phone: '0900000000',
        passwordHash,
        displayName: 'Super Admin',
        isActive: true,
        activatedAt: new Date(),
      },
    });
    console.log(`✅ Created new SuperAdmin user: ${created.email}`);
  }

  console.log('--------------------------------------------------');
  console.log('SuperAdmin Credentials:');
  console.log(`Email:    ${email}`);
  console.log(`Password: ${rawPassword}`);
  console.log('--------------------------------------------------');
}

main()
  .catch((e) => {
    console.error('❌ Error creating superadmin:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
