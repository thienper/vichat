import { ApiService } from './api.service';

export interface OverviewKpiData {
  tenantName: string;
  channelsSummary: {
    total: number;
    connected: number;
    zalo: number;
    facebook: number;
    telegram: number;
  };
  totalCustomers: number;
  totalConversations: number;
  todayMessagesCount: number;
  unreadConversationsCount: number;
  newChatCustomersCount: number;
  unrepliedCount: number;
  chartData: Array<{
    date: string;
    inbound: number;
    outbound: number;
  }>;
  pipelineData: Array<{
    stage: string;
    label: string;
    count: number;
    color: string;
  }>;
  unrepliedCustomers: Array<{
    id: string;
    conversationId: string;
    name: string;
    channel: string;
    duration: string;
    time: string;
    avatarUrl?: string | null;
    initial: string;
  }>;
  newCustomers: Array<{
    id: string;
    conversationId: string;
    name: string;
    phone: string;
    channel: string;
    platform: string;
    time: string;
    avatarUrl?: string | null;
    initial: string;
    pipelineStage: string;
  }>;
  automationSummary: {
    aiEnabled: boolean;
    scheduledCount: number;
    tasksPendingCount: number;
  };
}

export interface PerformanceReportData {
  tenantName: string;
  dateRange: {
    from: string;
    to: string;
    days: number;
  };
  kpiCards: {
    inboundMessages: number;
    outboundMessages: number;
    aiMessages: number;
    manualMessages: number;
    callbacksCount: number;
    revenue: number;
    closeRate: number;
    unrepliedCount: number;
    avgResponseTime: string;
  };
  staffPerformance: Array<{
    id: string;
    name: string;
    username: string;
    role: string;
    avatar: string;
    avatarUrl?: string | null;
    crown: boolean;
    color: string;
    sentManual: number;
    responseTime: string;
    orders: number;
    revenue: string;
    assigned: number;
    closed: number;
    closeRate: string;
  }>;
  channelFeedback: Array<{
    id: string;
    name: string;
    platform: string;
    avatar: string;
    avatarUrl?: string | null;
    color: string;
    sentManual: number;
    unreplied: number;
    responseTime: string;
    inboundCount: number;
  }>;
  unrepliedBreakdown: Array<{
    label: string;
    value: number;
    percent: number;
    color: string;
  }>;
  responseSpeedData: Array<{
    label: string;
    value: number;
    percent: number;
    color: string;
  }>;
  pipelineDistribution: Array<{
    label: string;
    value: number;
    percent: number;
    color: string;
  }>;
}

export class ReportService {
  /**
   * Lấy dữ liệu KPI tổng quan cho trang Dashboard (100% từ Database)
   */
  static async getOverview(rangeDays: number = 7): Promise<OverviewKpiData> {
    return ApiService.get<OverviewKpiData>(`/report/overview?range=${rangeDays}`);
  }

  /**
   * Lấy dữ liệu Báo cáo hiệu suất theo khoảng thời gian
   */
  static async getPerformance(params?: {
    range?: number;
    startDate?: string;
    endDate?: string;
  }): Promise<PerformanceReportData> {
    const qs = new URLSearchParams();
    if (params?.range) qs.set('range', String(params.range));
    if (params?.startDate) qs.set('startDate', params.startDate);
    if (params?.endDate) qs.set('endDate', params.endDate);
    const query = qs.toString();
    return ApiService.get<PerformanceReportData>(`/report/performance${query ? `?${query}` : ''}`);
  }
}
