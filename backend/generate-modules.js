// Script to generate NestJS module stubs
const fs = require('fs');
const path = require('path');

const modules = [
  { name: 'tenant', desc: 'Multi-tenant, gói dịch vụ, billing' },
  { name: 'user', desc: 'Quản lý user, staff, phân quyền' },
  { name: 'channel', desc: 'Quản lý kênh chat (Zalo, FB, Telegram)' },
  { name: 'inbox', desc: 'Unified Inbox (hội thoại, tin nhắn, realtime)' },
  { name: 'customer', desc: 'CRM: khách hàng, pipeline, ghi chú, nhãn' },
  { name: 'ai', desc: 'AI engine: reply, learning, KB curate, sandbox' },
  { name: 'order', desc: 'Tạo đơn hàng, endpoint ngoài, lịch sử' },
  { name: 'product', desc: 'Sản phẩm, danh mục, media, đồng bộ giá' },
  { name: 'content', desc: 'Content Studio: bài đăng, lịch, duyệt' },
  { name: 'broadcast', desc: 'Gửi hàng loạt, remarketing, drip' },
  { name: 'follow-up', desc: 'Follow-up tự động theo kịch bản' },
  { name: 'birthday', desc: 'Chúc mừng sinh nhật tự động' },
  { name: 'appointment', desc: 'Lịch hẹn lắp đặt/tư vấn' },
  { name: 'quick-reply', desc: 'Mẫu trả lời nhanh' },
  { name: 'tag', desc: 'Nhãn phân loại khách hàng' },
  { name: 'notification', desc: 'Thông báo hệ thống, browser push' },
  { name: 'report', desc: 'Báo cáo, thống kê, dashboard KPI' },
  { name: 'rate-limit', desc: 'Anti-ban, warmup, throttle' },
  { name: 'payment', desc: 'Thanh toán gói: VNPAY, MoMo, VietQR' },
  { name: 'watermark', desc: 'Đóng dấu watermark ảnh' },
  { name: 'landing', desc: 'Trang giới thiệu sản phẩm, bảng giá' },
  { name: 'article', desc: 'Tin tức, blog marketing' },
  { name: 'webhook', desc: 'Webhook inbound/outbound' },
];

const toPascalCase = (str) => {
  return str
    .split('-')
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join('');
};

const toCamelCase = (str) => {
  const pascal = toPascalCase(str);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
};

const baseDir = path.join(__dirname, 'src', 'modules');

modules.forEach(({ name, desc }) => {
  const dir = path.join(baseDir, name);
  fs.mkdirSync(dir, { recursive: true });

  const pascal = toPascalCase(name);
  const camel = toCamelCase(name);

  // Module file
  const moduleContent = `import { Module } from '@nestjs/common';
import { ${pascal}Controller } from './${name}.controller';
import { ${pascal}Service } from './${name}.service';

/**
 * ${desc}
 */
@Module({
  controllers: [${pascal}Controller],
  providers: [${pascal}Service],
  exports: [${pascal}Service],
})
export class ${pascal}Module {}
`;
  const modulePath = path.join(dir, `${name}.module.ts`);
  if (!fs.existsSync(modulePath)) {
    fs.writeFileSync(modulePath, moduleContent);
  }

  // Controller file
  const controllerContent = `import { Controller } from '@nestjs/common';
import { ${pascal}Service } from './${name}.service';

/**
 * ${desc}
 */
@Controller('${name}')
export class ${pascal}Controller {
  constructor(private readonly ${camel}Service: ${pascal}Service) {}

  // TODO: Implement endpoints
}
`;
  const controllerPath = path.join(dir, `${name}.controller.ts`);
  if (!fs.existsSync(controllerPath)) {
    fs.writeFileSync(controllerPath, controllerContent);
  }

  // Service file
  const serviceContent = `import { Injectable } from '@nestjs/common';

/**
 * ${desc}
 */
@Injectable()
export class ${pascal}Service {
  // TODO: Implement business logic
}
`;
  const servicePath = path.join(dir, `${name}.service.ts`);
  if (!fs.existsSync(servicePath)) {
    fs.writeFileSync(servicePath, serviceContent);
  }
});

// Create AI sub-modules
const aiSubModules = ['providers', 'persona', 'scenario', 'draft'];
aiSubModules.forEach((sub) => {
  const dir = path.join(baseDir, 'ai', sub);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, '.gitkeep'), '');
});

// Create Channel sub-modules
const channelSubModules = ['zalo-bridge', 'fb-bridge', 'telegram-bridge'];
channelSubModules.forEach((sub) => {
  const dir = path.join(baseDir, 'channel', sub);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, '.gitkeep'), '');
});

// Create infra directory
const infraDir = path.join(__dirname, 'src', 'infra');
fs.mkdirSync(infraDir, { recursive: true });
fs.writeFileSync(
  path.join(infraDir, 'prisma.service.ts'),
  `import { Injectable, OnModuleInit } from '@nestjs/common';
// import { PrismaClient } from '@prisma/client';

/**
 * Prisma Service — Database connection management
 * Uncomment PrismaClient after running prisma generate
 */
@Injectable()
export class PrismaService /* extends PrismaClient */ implements OnModuleInit {
  async onModuleInit() {
    // await this.$connect();
  }
}
`
);

console.log(`✅ Generated ${modules.length} module stubs successfully!`);
console.log(`✅ AI sub-modules: ${aiSubModules.join(', ')}`);
console.log(`✅ Channel bridges: ${channelSubModules.join(', ')}`);
