import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../infra/prisma.service';

@Injectable()
export class AdminDashboardService {
  private readonly logger = new Logger(AdminDashboardService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const [
      totalTenants,
      activeTenants,
      trialTenants,
      totalUsers,
      totalChannels,
      totalConversations,
      messagesToday,
      monthlyPaidOrders,
      allTimePaidOrders,
      aiRequestsToday,
      aiLogsAgg,
    ] = await Promise.all([
      this.prisma.tenant.count(),
      this.prisma.tenant.count({ where: { isActive: true } }),
      this.prisma.tenant.count({
        where: {
          trialEndsAt: { gte: today },
          OR: [{ packageId: 1 }, { packageId: null }],
        },
      }),

      this.prisma.user.count(),
      this.prisma.channel.count({ where: { isConnected: true } }),
      this.prisma.conversation.count(),
      this.prisma.message.count({
        where: { createdAt: { gte: today } },
      }),
      this.prisma.paymentOrder.aggregate({
        where: {
          status: 'paid',
          paidAt: { gte: firstDayOfMonth },
        },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.paymentOrder.aggregate({
        where: { status: 'paid' },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.aiAuditLog.count({
        where: { createdAt: { gte: today } },
      }),
      this.prisma.aiAuditLog.aggregate({
        _sum: { totalCostUsd: true, promptTokens: true, completionTokens: true },
      }),
    ]);

    return {
      tenants: {
        total: totalTenants,
        active: activeTenants,
        trial: trialTenants,
      },
      users: {
        total: totalUsers,
      },
      channels: {
        totalConnected: totalChannels,
      },
      conversations: {
        total: totalConversations,
        messagesToday,
      },
      revenue: {
        monthly: monthlyPaidOrders._sum.amount || 0,
        monthlyOrdersCount: monthlyPaidOrders._count || 0,
        allTime: allTimePaidOrders._sum.amount || 0,
        allTimeOrdersCount: allTimePaidOrders._count || 0,
      },
      ai: {
        requestsToday: aiRequestsToday,
        totalCostUsd: Number((aiLogsAgg._sum.totalCostUsd || 0).toFixed(4)),
        totalTokens: (aiLogsAgg._sum.promptTokens || 0) + (aiLogsAgg._sum.completionTokens || 0),
      },
    };
  }

  async getCharts() {
    const now = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    // 1. Package distribution
    const packages = await this.prisma.package.findMany({
      include: {
        _count: {
          select: { tenants: true },
        },
      },
    });

    const packageDistribution = packages.map((pkg) => ({
      name: pkg.name,
      count: pkg._count.tenants,
    }));

    // 2. Channel platform distribution
    const channels = await this.prisma.channel.groupBy({
      by: ['platform'],
      _count: { id: true },
    });

    const channelDistribution = channels.map((c) => ({
      platform: c.platform,
      count: c._count.id,
    }));

    // 3. 30 days growth & messages (mocked/bucketed aggregation)
    const recentTenants = await this.prisma.tenant.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      select: { createdAt: true },
    });

    // Bucket by day (YYYY-MM-DD)
    const dailyRegistrations: Record<string, number> = {};
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      dailyRegistrations[key] = 0;
    }

    recentTenants.forEach((t) => {
      const key = t.createdAt.toISOString().split('T')[0];
      if (dailyRegistrations[key] !== undefined) {
        dailyRegistrations[key]++;
      }
    });

    const registrationTrend = Object.entries(dailyRegistrations).map(([date, count]) => ({
      date,
      count,
    }));

    return {
      packageDistribution,
      channelDistribution,
      registrationTrend,
    };
  }

  async getRecentActivity() {
    const [recentTenants, recentPayments, recentAuditLogs] = await Promise.all([
      this.prisma.tenant.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { package: true, _count: { select: { users: true } } },
      }),

      this.prisma.paymentOrder.findMany({
        where: { status: 'paid' },
        orderBy: { paidAt: 'desc' },
        take: 5,
      }),
      this.prisma.adminAuditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ]);

    return {
      recentTenants,
      recentPayments,
      recentAuditLogs,
    };
  }
}
