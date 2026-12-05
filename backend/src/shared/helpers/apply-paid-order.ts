import { Prisma } from '@prisma/client';
import { Logger } from '@nestjs/common';

/**
 * Helper dùng chung cho cả webhook Sepay lẫn admin manual confirm.
 * Đảm bảo 2 luồng "đơn được thanh toán" có cùng side-effects:
 *  - update PaymentOrder → paid (+ txnRef/sepayTxnId/paidAt do caller set)
 *  - cộng dồn paidUntil của tenant, cộng dồn không giới hạn
 *  - set hasUsedTrial=true
 *  - tạo Subscription row (active, endDate=newEndDate)
 *  - expire các Subscription active đã quá hạn
 *  - cancel các PaymentOrder pending khác của cùng tenant
 *
 * Lưu ý: helper này PHẢI được gọi bên trong `prisma.$transaction(async tx => ...)`
 * do caller quản lý — đây là transactional client, không phải PrismaService global.
 */
export interface PaidOrderInput {
  id: string;
  tenantId: string;
  packageId: number;
  months: number | null;
}

export interface PaidOrderResult {
  newEndDate: Date;
  tenant: { id: string; paidUntil: Date | null; packageId: number | null };
}

export async function applyPaidOrder(
  tx: Prisma.TransactionClient,
  order: PaidOrderInput,
  now: Date = new Date(),
): Promise<PaidOrderResult> {
  const log = new Logger('applyPaidOrder');
  const months = order.months && order.months > 0 ? order.months : 1;

  const tenant = await tx.tenant.findUnique({ where: { id: order.tenantId } });
  if (!tenant) {
    throw new Error(`Tenant not found for paid order ${order.id}`);
  }

  // Tính baseDate: ưu tiên paidUntil còn hạn, fallback trialEndsAt (chỉ khi
  // chưa dùng trial), cuối cùng mới lấy now.
  const currentEnd =
    tenant.paidUntil && tenant.paidUntil > now
      ? tenant.paidUntil
      : tenant.trialEndsAt &&
        tenant.trialEndsAt > now &&
        !tenant.hasUsedTrial
      ? tenant.trialEndsAt
      : now;

  const targetEnd = new Date(currentEnd);
  targetEnd.setMonth(targetEnd.getMonth() + months);

  // Không còn trần 90 ngày: cho phép mua 6/12 tháng và cộng dồn thời hạn.
  const newEndDate = targetEnd;

  // 1. Update Tenant (package + paidUntil + hasUsedTrial)
  const updatedTenant = await tx.tenant.update({
    where: { id: order.tenantId },
    data: {
      packageId: order.packageId,
      paidUntil: newEndDate,
      hasUsedTrial: true,
    },
  });

  // 2. Tạo Subscription row mới
  await tx.subscription.create({
    data: {
      tenantId: order.tenantId,
      packageId: order.packageId,
      status: 'active',
      startDate: now,
      endDate: newEndDate,
    },
  });

  // 3. Expire các Subscription active đã qua hạn (cleanup)
  await tx.subscription.updateMany({
    where: {
      tenantId: order.tenantId,
      status: 'active',
      endDate: { lt: now },
    },
    data: { status: 'expired' },
  });

  // 4. Cancel các PaymentOrder pending khác của cùng tenant (chống cộng dồn)
  await tx.paymentOrder.updateMany({
    where: {
      tenantId: order.tenantId,
      status: 'pending',
      id: { not: order.id },
    },
    data: { status: 'cancelled' },
  });

  return {
    newEndDate,
    tenant: {
      id: updatedTenant.id,
      paidUntil: updatedTenant.paidUntil,
      packageId: updatedTenant.packageId,
    },
  };
}
