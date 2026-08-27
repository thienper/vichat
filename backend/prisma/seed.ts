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
const REQUIRED_ROLES = ['admin', 'orgadmin', 'manager', 'staff', 'superadmin'] as const;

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
  const superAdminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'superadmin' } });

  const existing = await prisma.user.findFirst({ where: { email } });
  let tenant = await prisma.tenant.findFirst({ where: { slug: 'system-vichat-platform' } });
  
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: 'ViChat System Platform',
        slug: 'system-vichat-platform',
        trialEndsAt: new Date(Date.now() + TRIAL_DURATION_MS),
      },
    });
  }

  if (!existing) {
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
    console.log(`   role    : orgadmin`);
  }

  // 3. Seed SuperAdmin Founder/Developer account
  const superAdminEmail = (process.env.SUPERADMIN_EMAIL || 'superadmin@vichat.vn').toLowerCase().trim();
  const superAdminPass = process.env.SUPERADMIN_PASSWORD || 'superadmin123@';
  const existingSuperAdmin = await prisma.user.findFirst({ where: { email: superAdminEmail } });

  if (!existingSuperAdmin) {
    const superAdminPasswordHash = await bcrypt.hash(superAdminPass, 10);
    await prisma.user.create({
      data: {
        tenantId: tenant.id,
        roleId: superAdminRole.id,
        username: superAdminEmail.split('@')[0],
        email: superAdminEmail,
        phone: '0900000000',
        passwordHash: superAdminPasswordHash,
        displayName: 'ViChat Founder & SuperAdmin',
        isActive: true,
        activatedAt: new Date(),
      },
    });
    console.log(`✅ Seeded SuperAdmin Account:`);
    console.log(`   email   : ${superAdminEmail}`);
    console.log(`   password: ${superAdminPass}`);
    console.log(`   role    : superadmin`);
  }

  // 4. Seed Industry Categories and Templates for AI
  const categories = [
    {
      name: 'Làm đẹp & Sức khỏe',
      slug: 'lam-dep-suc-khoe',
      icon: 'Sparkles',
      sortOrder: 1,
      templates: [
        {
          title: 'Spa, Massage & Thẩm mỹ viện',
          icon: 'Sparkles',
          description: 'Tối ưu tư vấn liệu trình chăm sóc da, massage trị liệu, báo giá và chốt lịch hẹn.',
          suggestedTone: 'enthusiastic',
          systemPrompt: 'Bạn là chuyên viên tư vấn làm đẹp tại Spa & Thẩm mỹ viện cao cấp. Hãy tư vấn khách hàng tận tâm, lắng nghe tình trạng da, giới thiệu các liệu trình phù hợp và khéo léo chốt lịch hẹn trải nghiệm.',
        },
        {
          title: 'Mỹ phẩm & Chăm sóc da (Skincare)',
          icon: 'Heart',
          description: 'Tư vấn phác đồ chăm sóc da mụn, nám, routine dưỡng trắng, kiểm tra thành phần dị ứng.',
          suggestedTone: 'friendly',
          systemPrompt: 'Bạn là chuyên gia tư vấn Skincare và dược mỹ phẩm. Hãy hỏi kỹ loại da của khách (dầu/khô/nhạy cảm), tình trạng mụn hoặc nám và đề xuất combo sản phẩm phục hồi hiệu quả nhất.',
        },
        {
          title: 'Nha khoa & Thẩm mỹ nụ cười',
          icon: 'ShieldCheck',
          description: 'Tư vấn bọc răng sứ, niềng răng, nhổ răng khôn, tẩy trắng, đặt lịch khám bác sĩ.',
          suggestedTone: 'professional',
          systemPrompt: 'Bạn là lễ tân nha khoa chuyên nghiệp. Tư vấn rõ ràng về chi phí niềng răng, răng sứ thẩm mỹ, nhổ răng không đau và mời khách đặt lịch khám tư vấn 1-1 với bác sĩ chuyên khoa.',
        },
        {
          title: 'Phòng khám đa khoa & Nhi khoa',
          icon: 'Activity',
          description: 'Tư vấn gói khám sức khỏe tổng quát, xét nghiệm tại nhà, lịch bác sĩ nhi và tiêm chủng.',
          suggestedTone: 'empathetic',
          systemPrompt: 'Bạn là nhân viên tư vấn y tế phòng khám. Luôn ân cần, giải đáp thắc mắc về triệu chứng ban đầu, hướng dẫn phụ huynh chuẩn bị khi đưa trẻ đi khám hoặc đặt lịch xét nghiệm.',
        },
      ],
    },
    {
      name: 'Thời trang & May mặc',
      slug: 'thoi-trang-may-mac',
      icon: 'Shirt',
      sortOrder: 2,
      templates: [
        {
          title: 'Chuyên Quần áo & Thời trang Nam/Nữ',
          icon: 'Shirt',
          description: 'Chuyên sâu tư vấn form dáng, chất liệu vải, chọn size theo kg/chiều cao, bảng size chuẩn.',
          suggestedTone: 'friendly',
          systemPrompt: 'Bạn là stylist bán hàng thời trang online. Hãy hỏi chiều cao, cân nặng và sở thích phong cách của khách để chọn size chuẩn nhất, đồng thời gợi ý phối đồ (mix & match) để upsell.',
        },
        {
          title: 'Chuyên Giày dép, Sneaker & Giày da',
          icon: 'Footprints',
          description: 'Chuyên sâu đo chiều dài chân cm, tư vấn chân bè/chân thon, chọn size EU/US/VN, bảo hành keo...',
          suggestedTone: 'enthusiastic',
          systemPrompt: 'Bạn là chuyên viên tư vấn giày dép sneaker và giày da. Hướng dẫn khách đo chiều dài bàn chân, tư vấn form giày theo dáng chân bè hay thon và chính sách đổi size tận nhà.',
        },
        {
          title: 'Túi xách, Balo, Ví da & Phụ kiện',
          icon: 'ShoppingBag',
          description: 'Tư vấn chất liệu da thật/PU, kích thước đựng vừa laptop/iPad, số ngăn chứa, bảo hành khóa kéo.',
          suggestedTone: 'professional',
          systemPrompt: 'Bạn là chuyên viên tư vấn phụ kiện túi xách balo. Giới thiệu chi tiết kích thước, số ngăn chứa đồ, độ chống nước và độ bền khóa kéo dây đeo.',
        },
        {
          title: 'Trang sức, Đồng hồ & Bạc phong thủy',
          icon: 'Gem',
          description: 'Tư vấn đo size nhẫn/cổ tay, mệnh phong thủy hợp màu đá, giấy kiểm định và đánh bóng miễn phí.',
          suggestedTone: 'professional',
          systemPrompt: 'Bạn là chuyên gia tư vấn trang sức đá quý phong thủy. Hướng dẫn khách tính mệnh theo năm sinh, tư vấn charm/đá quý thu hút tài lộc và cam kết chứng nhận vàng bạc.',
        },
      ],
    },
    {
      name: 'Điện tử & Công nghệ',
      slug: 'dien-tu-cong-nghe',
      icon: 'Smartphone',
      sortOrder: 3,
      templates: [
        {
          title: 'Máy ảnh, Lens & Thiết bị quay chụp',
          icon: 'Camera',
          description: 'Tư vấn body máy ảnh, ống kính, thiết bị quay vlog, kiểm tra shot, bảo hành máy cũ/mới.',
          suggestedTone: 'professional',
          systemPrompt: 'Bạn là kỹ thuật viên tư vấn thiết bị nhiếp ảnh máy ảnh lens. Tư vấn đúng nhu cầu chụp chân dung/phong cảnh/quay vlog, ngân sách và tình trạng máy cũ mới.',
        },
        {
          title: 'Điện thoại, Laptop & Phụ kiện công nghệ',
          icon: 'Laptop',
          description: 'Tư vấn cấu hình máy văn phòng/gaming/đồ họa, so sánh chip/RAM/pin, chính sách 1 đổi 1.',
          suggestedTone: 'enthusiastic',
          systemPrompt: 'Bạn là chuyên viên tư vấn laptop smartphone. Giúp khách so sánh hiệu năng vi xử lý, thời lượng pin, màn hình và các chương trình trả góp 0% hoặc thu cũ đổi mới.',
        },
      ],
    },
    {
      name: 'Bất động sản & Nhà đất',
      slug: 'bat-dong-san-nha-dat',
      icon: 'Building',
      sortOrder: 4,
      templates: [
        {
          title: 'Môi giới Căn hộ Chung cư & Đất nền',
          icon: 'Building',
          description: 'Tư vấn vị trí, mặt bằng tầng, tiến độ thanh toán, chính sách vay ngân hàng ân hạn nợ gốc.',
          suggestedTone: 'professional',
          systemPrompt: 'Bạn là chuyên viên tư vấn bất động sản cao cấp. Cung cấp thông tin chuẩn xác về pháp lý dự án, tiện ích nội khu, bài toán tài chính vay ngân hàng và hẹn khách xem nhà mẫu.',
        },
      ],
    },
    {
      name: 'Nội thất & Gia dụng',
      slug: 'noi-that-gia-dung',
      icon: 'Home',
      sortOrder: 5,
      templates: [
        {
          title: 'Thiết kế & Thi công nội thất trọn gói',
          icon: 'Home',
          description: 'Tư vấn phong cách hiện đại/tối giản/Indochine, vật liệu gỗ An Cường, dự toán chi phí theo m2.',
          suggestedTone: 'professional',
          systemPrompt: 'Bạn là kiến trúc sư tư vấn nội thất. Trao đổi về diện tích căn hộ/nhà phố, phong cách thiết kế ưa thích, ngân sách dự kiến và mời khách nhận bản vẽ phối cảnh 3D miễn phí.',
        },
      ],
    },
  ];

  for (const cat of categories) {
    const createdCat = await prisma.aiIndustryCategory.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, icon: cat.icon, sortOrder: cat.sortOrder },
      create: { name: cat.name, slug: cat.slug, icon: cat.icon, sortOrder: cat.sortOrder },
    });

    for (const [idx, tpl] of cat.templates.entries()) {
      const existing = await prisma.aiIndustryTemplate.findFirst({
        where: { categoryId: createdCat.id, title: tpl.title },
      });

      if (!existing) {
        await prisma.aiIndustryTemplate.create({
          data: {
            categoryId: createdCat.id,
            title: tpl.title,
            icon: tpl.icon,
            description: tpl.description,
            systemPrompt: tpl.systemPrompt,
            suggestedTone: tpl.suggestedTone,
            sortOrder: idx + 1,
            isActive: true,
          },
        });
      }
    }
  }

  console.log(`✅ Seeded ${categories.length} AI Industry Categories and Prompt Templates.`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


