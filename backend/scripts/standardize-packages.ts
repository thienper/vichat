import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Chuẩn hóa các gói cước trong Database ---');

  // 1. Cập nhật Gói Free (id: 1, slug: 'free')
  await prisma.package.updateMany({
    where: { slug: 'free' },
    data: {
      name: 'Gói Miễn Phí',
      description: 'Gói miễn phí cho người mới — đủ dùng các tính năng cơ bản.',
      sortOrder: 1,
      isActive: true,
      badge: 'none',
      priceMonthly: 0,
      trialDurationDays: 0,
      maxZaloAccounts: 1,
      maxFacebookAccounts: 0,
      maxTelegramAccounts: 0,
      maxTiktokAccounts: 0,
      aiMonthlyQuota: 0,
      maxStaff: 1,
      featureFlags: {
        inbox: true,
        dashboard: true,
        channels: true,
        quickReplies: true,
        tags: true,
        customers: true,
        ai: false,
        aiMessagesLimit: 0,
        antiban: 'none',
        broadcast: false,
        automation: false,
        businessHours: false,
        reminders: false,
        sla: false,
        taskAssignment: false,
        trash: false,
        crm: false,
        advancedStaff: false,
        products: false,
        inventory: false,
        scanDocument: false,
        contentStudio: false,
        watermark: false,
        googleBusiness: false,
        youtubeAuto: false,
        analytics: false,
      },
    },
  });
  console.log('✅ Đã cập nhật Gói Miễn Phí (slug: free)');

  // 2. Cập nhật Gói PRO (id: 2, slug: 'pro')
  await prisma.package.updateMany({
    where: { slug: 'pro' },
    data: {
      name: 'Gói PRO Doanh Nghiệp',
      description: 'Tối ưu cho đội bán hàng & CSKH đa kênh tăng trưởng doanh số.',
      sortOrder: 2,
      isActive: true,
      badge: 'recommended',
      priceMonthly: 2000,
      trialDurationDays: 14,
    },
  });
  console.log('✅ Đã cập nhật Gói PRO Doanh Nghiệp (slug: pro, trialDurationDays: 14)');

  // 3. Cập nhật Gói Enterprise (id: 3, slug: 'enterprise')
  await prisma.package.updateMany({
    where: { slug: 'enterprise' },
    data: {
      name: 'Gói Doanh Nghiệp (Enterprise)',
      description: 'Không giới hạn kết nối + AI không giới hạn cho doanh nghiệp lớn.',
      sortOrder: 3,
      isActive: true,
      badge: 'saver',
      priceMonthly: 99000,
      trialDurationDays: 0,
    },
  });
  console.log('✅ Đã cập nhật Gói Enterprise (slug: enterprise)');

  // 4. Xử lý package thừa (slug: 'trial')
  const trialPkg = await prisma.package.findFirst({ where: { slug: 'trial' } });
  if (trialPkg) {
    const proPkg = await prisma.package.findFirst({ where: { slug: 'pro' } });
    if (proPkg) {
      // Reassign bất kỳ tenant nào đang gắn với packageId = trialPkg.id sang proPkg.id
      await prisma.tenant.updateMany({
        where: { packageId: trialPkg.id },
        data: { packageId: proPkg.id },
      });
      await prisma.subscription.updateMany({
        where: { packageId: trialPkg.id },
        data: { packageId: proPkg.id },
      });
      await prisma.paymentOrder.updateMany({
        where: { packageId: trialPkg.id },
        data: { packageId: proPkg.id },
      });
    }
    // Xóa row package 'trial'
    await prisma.package.delete({ where: { id: trialPkg.id } });
    console.log('✅ Đã xóa gói thừa "trial" khỏi database');
  }

  // Hiển thị danh sách gói cước sau khi chuẩn hóa
  const allPackages = await prisma.package.findMany({
    orderBy: { sortOrder: 'asc' },
    select: { id: true, name: true, slug: true, priceMonthly: true, trialDurationDays: true, isActive: true },
  });
  console.log('Danh sách gói cước hiện tại:');
  console.log(JSON.stringify(allPackages, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
