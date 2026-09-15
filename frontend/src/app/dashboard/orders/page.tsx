'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Topbar from '@/components/layout/Topbar';
import {
  ShoppingBag,
  Search,
  RefreshCw,
  Plus,
  Clock,
  CheckCircle2,
  Truck,
  Package,
  XCircle,
  Bot,
  User,
  ExternalLink,
  MessageSquare,
  Eye,
  Trash2,
  DollarSign,
  AlertCircle,
  Filter,
  Phone,
  MapPin,
  Calendar,
  CreditCard,
  Check,
  ChevronRight,
  ArrowUpDown,
  Sparkles,
  Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  OrderService,
  Order,
  OrderStats,
  OrderStatus,
  OrderSource,
} from '@/services/order.service';
import { CreateOrderModal } from '@/components/inbox/CreateOrderModal';
import { toast } from 'react-hot-toast';

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; bg: string; text: string; border: string; icon: React.ElementType }
> = {
  PENDING: {
    label: 'Chờ tiếp nhận',
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    text: 'text-amber-700 dark:text-amber-400',
    border: 'border-amber-300 dark:border-amber-700/60',
    icon: Clock,
  },
  PROCESSING: {
    label: 'Đang xử lý',
    bg: 'bg-blue-50 dark:bg-blue-950/40',
    text: 'text-blue-700 dark:text-blue-400',
    border: 'border-blue-300 dark:border-blue-700/60',
    icon: Package,
  },
  SHIPPING: {
    label: 'Đang giao hàng',
    bg: 'bg-purple-50 dark:bg-purple-950/40',
    text: 'text-purple-700 dark:text-purple-400',
    border: 'border-purple-300 dark:border-purple-700/60',
    icon: Truck,
  },
  COMPLETED: {
    label: 'Hoàn thành',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    text: 'text-emerald-700 dark:text-emerald-400',
    border: 'border-emerald-300 dark:border-emerald-700/60',
    icon: CheckCircle2,
  },
  CANCELLED: {
    label: 'Đã hủy',
    bg: 'bg-rose-50 dark:bg-rose-950/40',
    text: 'text-rose-700 dark:text-rose-400',
    border: 'border-rose-300 dark:border-rose-700/60',
    icon: XCircle,
  },
};

function getOrderItems(order: Order | null): any[] {
  if (!order || !order.items) return [];
  if (Array.isArray(order.items)) return order.items;
  if (typeof order.items === 'string') {
    try {
      return JSON.parse(order.items);
    } catch {
      return [];
    }
  }
  return [];
}

export default function OrdersPage() {
  const router = useRouter();

  // Danh sách và phân trang
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalOrders, setTotalOrders] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);

  // Thống kê đơn hàng
  const [stats, setStats] = useState<OrderStats>({
    total: 0,
    pending: 0,
    processing: 0,
    shipping: 0,
    completed: 0,
    cancelled: 0,
    totalRevenue: 0,
  });

  // Bộ lọc
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedSource, setSelectedSource] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Modal chi tiết đơn
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Modal tạo đơn hàng mới
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Trạng thái cập nhật nhanh
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Tải thống kê
  const loadStats = useCallback(async () => {
    try {
      const res = await OrderService.getOrderStats();
      setStats(res);
    } catch (err) {
      console.error('Failed to load order stats:', err);
    }
  }, []);

  // Tải danh sách đơn hàng
  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      const res = await OrderService.getOrders({
        page,
        limit,
        search: debouncedSearch.trim() || undefined,
        status: selectedStatus !== 'all' ? (selectedStatus as OrderStatus) : undefined,
        source: selectedSource !== 'all' ? (selectedSource as OrderSource) : undefined,
      });

      const orderList = res.items || res.data || [];
      const totalCount = res.total ?? res.meta?.total ?? 0;
      const totalP = res.totalPages ?? res.meta?.totalPages ?? 1;

      setOrders(orderList);
      setTotalOrders(totalCount);
      setTotalPages(totalP);
    } catch (err: any) {
      console.error('Failed to load orders:', err);
      toast.error('Không thể tải danh sách đơn hàng');
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, selectedStatus, selectedSource]);

  // Đọc query param status từ URL (vd: ?status=PENDING)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const s = params.get('status');
      if (s && ['PENDING', 'PROCESSING', 'SHIPPING', 'COMPLETED', 'CANCELLED', 'all'].includes(s)) {
        setSelectedStatus(s);
      }
    }
  }, []);

  useEffect(() => {
    loadStats();
    loadOrders();
  }, [loadStats, loadOrders]);

  // Nhanh: Nhân viên tiếp nhận đơn (PENDING -> PROCESSING)
  const handleQuickAccept = async (orderId: string) => {
    try {
      setUpdatingOrderId(orderId);
      const updated = await OrderService.updateOrderStatus(orderId, {
        status: 'PROCESSING',
      });
      toast.success(`Đã tiếp nhận đơn hàng [${updated.orderCode}]!`);

      // Cập nhật state nội bộ
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: 'PROCESSING' } : o)));
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, status: 'PROCESSING' } : null));
      }
      loadStats();

      // Thông báo cho Sidebar cập nhật badge
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('order_updated'));
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể tiếp nhận đơn hàng');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // Cập nhật trạng thái trong Modal chi tiết
  const handleUpdateStatus = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      setUpdatingOrderId(orderId);
      const updated = await OrderService.updateOrderStatus(orderId, {
        status: nextStatus,
      });
      toast.success(`Đã chuyển đơn sang trạng thái: ${STATUS_CONFIG[nextStatus].label}`);

      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o)));
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, status: nextStatus } : null));
      }
      loadStats();

      // Thông báo cho Sidebar cập nhật badge
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('order_updated'));
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể cập nhật trạng thái đơn');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // Xóa đơn hàng
  const handleDeleteOrder = async (orderId: string, orderCode: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa đơn hàng [${orderCode}] không?`)) return;

    try {
      await OrderService.deleteOrder(orderId);
      toast.success(`Đã xóa đơn hàng [${orderCode}]`);
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      if (selectedOrder?.id === orderId) {
        setIsDetailModalOpen(false);
      }
      loadStats();

      // Thông báo cho Sidebar cập nhật badge
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('order_updated'));
      }
    } catch (err: any) {
      toast.error('Không thể xóa đơn hàng');
    }
  };

  // Định dạng tiền tệ VND
  const formatVND = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  // Định dạng ngày giờ
  const formatDateTime = (iso: string) => {
    if (!iso) return '';
    return new Date(iso).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50/50 dark:bg-slate-950">
      <Topbar title="Quản lý Đơn hàng" />

      <main className="flex-1 p-3.5 sm:p-5 md:p-6 lg:p-8 space-y-4 sm:space-y-6 max-w-7xl mx-auto w-full">
        {/* Header Title & CTA Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20 shadow-xs shrink-0">
                <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl md:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                  Quản Lý Đơn Hàng
                </h1>
                <p className="text-[11px] sm:text-xs md:text-sm text-slate-500 dark:text-slate-400">
                  Theo dõi và xử lý đơn hàng do AI tự động chốt và nhân viên tạo
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                loadStats();
                loadOrders();
              }}
              disabled={loading}
              className="h-8 sm:h-9 gap-1.5 text-xs cursor-pointer flex-1 sm:flex-none"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Làm mới
            </Button>

            <Button
              onClick={() => setIsCreateModalOpen(true)}
              className="h-8 sm:h-9 gap-1.5 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-xs cursor-pointer flex-1 sm:flex-none"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo đơn hàng</span>
              <span className="hidden sm:inline">mới</span>
            </Button>
          </div>
        </div>

        {/* Thống kê Metrics Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5 md:gap-4">
          {/* Tổng đơn */}
          <Card
            onClick={() => { setSelectedStatus('all'); setPage(1); }}
            className={`cursor-pointer transition hover:shadow-md border ${
              selectedStatus === 'all'
                ? 'ring-2 ring-primary/40 border-primary/50'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <CardContent className="p-4 space-y-1">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Tổng đơn</span>
                <ShoppingBag className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-slate-100">
                {stats.total}
              </div>
              <div className="text-[11px] text-slate-400">Tất cả đơn hàng</div>
            </CardContent>
          </Card>

          {/* Chờ tiếp nhận — Nổi bật cam có chấm pulse */}
          <Card
            onClick={() => { setSelectedStatus('PENDING'); setPage(1); }}
            className={`cursor-pointer transition hover:shadow-md border ${
              selectedStatus === 'PENDING'
                ? 'ring-2 ring-amber-500 border-amber-500 bg-amber-50/40 dark:bg-amber-950/20'
                : 'border-amber-200 dark:border-amber-900/50 bg-amber-50/20 dark:bg-amber-950/10'
            }`}
          >
            <CardContent className="p-4 space-y-1">
              <div className="flex items-center justify-between text-amber-700 dark:text-amber-400 text-xs font-bold">
                <span className="flex items-center gap-1.5">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                  </span>
                  Chờ tiếp nhận
                </span>
                <Clock className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
                {stats.pending}
              </div>
              <div className="text-[11px] text-amber-600/80 font-medium">Cần nhân viên xử lý</div>
            </CardContent>
          </Card>

          {/* Đang xử lý */}
          <Card
            onClick={() => { setSelectedStatus('PROCESSING'); setPage(1); }}
            className={`cursor-pointer transition hover:shadow-md border ${
              selectedStatus === 'PROCESSING'
                ? 'ring-2 ring-blue-500 border-blue-500 bg-blue-50/40 dark:bg-blue-950/20'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <CardContent className="p-4 space-y-1">
              <div className="flex items-center justify-between text-blue-600 dark:text-blue-400 text-xs font-medium">
                <span>Đang xử lý</span>
                <Package className="w-4 h-4 text-blue-500" />
              </div>
              <div className="text-2xl font-black text-blue-600 dark:text-blue-400">
                {stats.processing}
              </div>
              <div className="text-[11px] text-slate-400">Đã tiếp nhận</div>
            </CardContent>
          </Card>

          {/* Đang giao hàng */}
          <Card
            onClick={() => { setSelectedStatus('SHIPPING'); setPage(1); }}
            className={`cursor-pointer transition hover:shadow-md border ${
              selectedStatus === 'SHIPPING'
                ? 'ring-2 ring-purple-500 border-purple-500 bg-purple-50/40 dark:bg-purple-950/20'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <CardContent className="p-4 space-y-1">
              <div className="flex items-center justify-between text-purple-600 dark:text-purple-400 text-xs font-medium">
                <span>Đang giao</span>
                <Truck className="w-4 h-4 text-purple-500" />
              </div>
              <div className="text-2xl font-black text-purple-600 dark:text-purple-400">
                {stats.shipping}
              </div>
              <div className="text-[11px] text-slate-400">Đang vận chuyển</div>
            </CardContent>
          </Card>

          {/* Hoàn thành */}
          <Card
            onClick={() => { setSelectedStatus('COMPLETED'); setPage(1); }}
            className={`cursor-pointer transition hover:shadow-md border ${
              selectedStatus === 'COMPLETED'
                ? 'ring-2 ring-emerald-500 border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20'
                : 'border-slate-200 dark:border-slate-800'
            }`}
          >
            <CardContent className="p-4 space-y-1">
              <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 text-xs font-medium">
                <span>Hoàn thành</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {stats.completed}
              </div>
              <div className="text-[11px] text-slate-400">Giao thành công</div>
            </CardContent>
          </Card>

          {/* Doanh thu hoàn thành */}
          <Card className="border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-emerald-500/10 via-transparent to-transparent">
            <CardContent className="p-4 space-y-1">
              <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 text-xs font-bold">
                <span>Doanh thu</span>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-lg font-black text-emerald-700 dark:text-emerald-400 truncate" title={formatVND(stats.totalRevenue)}>
                {formatVND(stats.totalRevenue)}
              </div>
              <div className="text-[11px] text-emerald-600/80">Từ đơn hoàn thành</div>
            </CardContent>
          </Card>
        </div>

        {/* Thanh tìm kiếm & Bộ lọc Tab */}
        <div className="bg-white dark:bg-slate-900 p-3 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-3 sm:space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3">
            {/* Search Input */}
            <div className="relative w-full sm:w-72 md:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm mã đơn, tên khách, SĐT..."
                className="pl-9 h-9 text-xs"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <XCircle className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter by Source */}
            <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
              <span className="text-xs text-slate-500 font-medium shrink-0 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" /> Nguồn đơn:
              </span>
              <select
                value={selectedSource}
                onChange={(e) => { setSelectedSource(e.target.value); setPage(1); }}
                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium flex-1 sm:flex-none"
              >
                <option value="all">Tất cả nguồn</option>
                <option value="AI">🤖 AI chốt đơn</option>
                <option value="STAFF">👤 Nhân viên tạo</option>
              </select>
            </div>
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-t border-slate-100 dark:border-slate-800 pt-3">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'PENDING', label: 'Chờ tiếp nhận', badge: stats.pending },
              { id: 'PROCESSING', label: 'Đang xử lý', badge: stats.processing },
              { id: 'SHIPPING', label: 'Đang giao', badge: stats.shipping },
              { id: 'COMPLETED', label: 'Hoàn thành', badge: stats.completed },
              { id: 'CANCELLED', label: 'Đã hủy', badge: stats.cancelled },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setSelectedStatus(tab.id); setPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                  selectedStatus === tab.id
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      selectedStatus === tab.id
                        ? 'bg-white/20 text-white'
                        : tab.id === 'PENDING'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Bảng danh sách đơn hàng */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-xs">
          {loading ? (
            <div className="py-20 text-center space-y-3">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto text-amber-500 opacity-80" />
              <p className="text-xs text-slate-500 font-medium">Đang tải danh sách đơn hàng...</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 mx-auto flex items-center justify-center">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Không tìm thấy đơn hàng nào
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                Khi AI chốt đơn với khách qua chat hoặc nhân viên bấm "Tạo đơn hàng", toàn bộ đơn sẽ hiển thị tại đây.
              </p>
              <Button
                onClick={() => setIsCreateModalOpen(true)}
                size="sm"
                className="mt-2 text-xs bg-amber-500 hover:bg-amber-600 text-white"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Tạo đơn hàng đầu tiên
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 text-slate-500 uppercase tracking-wider text-[11px] font-bold">
                  <tr>
                    <th className="py-3.5 px-4">Mã đơn & Nguồn</th>
                    <th className="py-3.5 px-4">Khách hàng</th>
                    <th className="py-3.5 px-4">Sản phẩm</th>
                    <th className="py-3.5 px-4 text-right">Tổng thanh toán</th>
                    <th className="py-3.5 px-4 text-center">Trạng thái</th>
                    <th className="py-3.5 px-4 text-center">Hội thoại</th>
                    <th className="py-3.5 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {orders.map((order) => {
                    const statusCfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.PENDING;
                    const StatusIcon = statusCfg.icon;

                    return (
                      <tr
                        key={order.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition group"
                      >
                        {/* Mã đơn & Nguồn */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                            <span>{order.orderCode}</span>
                          </div>

                          <div className="flex items-center gap-1.5 mt-1">
                            {order.source === 'AI' ? (
                              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 flex items-center gap-1">
                                <Bot className="w-3 h-3" /> AI Chốt đơn
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 flex items-center gap-1">
                                <User className="w-3 h-3" /> Nhân viên
                              </span>
                            )}
                          </div>

                          <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDateTime(order.createdAt)}
                          </div>
                        </td>

                        {/* Khách hàng */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="font-bold text-slate-800 dark:text-slate-200">
                            {order.customerName}
                          </div>
                          <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5 font-medium">
                            <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{order.customerPhone}</span>
                          </div>
                          {order.customerAddress && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-1 mt-0.5 max-w-xs truncate" title={order.customerAddress}>
                              <MapPin className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                              <span className="truncate">{order.customerAddress}</span>
                            </div>
                          )}
                        </td>

                        {/* Sản phẩm */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="space-y-1 max-w-sm">
                            {getOrderItems(order).slice(0, 2).map((it, idx) => (
                              <div key={idx} className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                                <span className="font-bold text-amber-600 dark:text-amber-400 shrink-0">
                                  {it.quantity}x
                                </span>
                                <span className="truncate font-medium" title={it.productName}>
                                  {it.productName}
                                </span>
                              </div>
                            ))}
                            {getOrderItems(order).length > 2 && (
                              <div className="text-[10px] text-slate-400 italic">
                                + thêm {getOrderItems(order).length - 2} sản phẩm khác...
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Tổng tiền */}
                        <td className="py-3.5 px-4 align-top text-right">
                          <div className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">
                            {formatVND(order.finalAmount)}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {order.paymentMethod === 'COD' ? 'Thanh toán COD' : order.paymentMethod}
                          </div>
                        </td>

                        {/* Trạng thái */}
                        <td className="py-3.5 px-4 align-top text-center">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
                          >
                            <StatusIcon className="w-3.5 h-3.5" />
                            {statusCfg.label}
                          </span>
                        </td>

                        {/* Kênh & Xem Chat */}
                        <td className="py-3.5 px-4 align-top text-center">
                          {order.conversationId ? (
                            <button
                              onClick={() => router.push(`/dashboard/inbox?convId=${order.conversationId}`)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-primary hover:bg-primary/10 border border-primary/20 transition cursor-pointer"
                              title="Bấm để chuyển ngay tới cuộc trò chuyện của đơn hàng này"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              Xem chat
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">Thủ công</span>
                          )}
                        </td>

                        {/* Thao tác */}
                        <td className="py-3.5 px-4 align-top text-right space-x-1.5">
                          {/* Nút Tiếp nhận nhanh — dành cho đơn PENDING */}
                          {order.status === 'PENDING' && (
                            <Button
                              size="sm"
                              onClick={() => handleQuickAccept(order.id)}
                              disabled={updatingOrderId === order.id}
                              className="h-7 px-2.5 text-[11px] font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-xs cursor-pointer"
                              title="Nhân viên bấm để tiếp nhận xử lý đơn hàng này ngay"
                            >
                              <Check className="w-3 h-3 mr-1" />
                              Tiếp nhận
                            </Button>
                          )}

                          {/* Nút Xem chi tiết */}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedOrder(order);
                              setIsDetailModalOpen(true);
                            }}
                            className="h-7 px-2 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                            title="Xem chi tiết đơn hàng"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Button>

                          {/* Nút Xóa */}
                          <button
                            onClick={() => handleDeleteOrder(order.id, order.orderCode)}
                            className="p-1 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/50 transition cursor-pointer"
                            title="Xóa đơn hàng"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Phân trang */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-xs">
              <span className="text-slate-500">
                Hiển thị trang <strong>{page}</strong> / <strong>{totalPages}</strong> (Tổng {totalOrders} đơn)
              </span>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="h-7 text-xs"
                >
                  Trước
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="h-7 text-xs"
                >
                  Sau
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Chi tiết đơn hàng */}
        <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
          <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto w-[94vw] sm:w-full p-4 sm:p-6 rounded-2xl">
            {selectedOrder && (
              <>
                <DialogHeader>
                  <div className="flex items-center justify-between">
                    <DialogTitle className="text-base font-extrabold flex items-center gap-2">
                      <span>Chi tiết Đơn hàng #{selectedOrder.orderCode}</span>
                      {selectedOrder.source === 'AI' ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 flex items-center gap-1">
                          <Bot className="w-3 h-3" /> AI chốt đơn
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 flex items-center gap-1">
                          <User className="w-3 h-3" /> Nhân viên tạo
                        </span>
                      )}
                    </DialogTitle>
                  </div>
                  <DialogDescription className="text-xs">
                    Khởi tạo lúc {formatDateTime(selectedOrder.createdAt)}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2 text-xs">
                  {/* Trạng thái hiện tại & Chuyển trạng thái */}
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                    <div>
                      <span className="text-slate-500 font-medium">Trạng thái đơn hàng:</span>
                      <div className="mt-1">
                        {(() => {
                          const cfg = STATUS_CONFIG[selectedOrder.status] || STATUS_CONFIG.PENDING;
                          return (
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${cfg.bg} ${cfg.text} ${cfg.border}`}
                            >
                              {cfg.label}
                            </span>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Bộ chuyển trạng thái nhanh */}
                    <div className="flex items-center gap-1.5">
                      {selectedOrder.status === 'PENDING' && (
                        <Button
                          size="sm"
                          onClick={() => handleUpdateStatus(selectedOrder.id, 'PROCESSING')}
                          className="h-8 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold"
                        >
                          Tiếp nhận đơn
                        </Button>
                      )}
                      {selectedOrder.status === 'PROCESSING' && (
                        <Button
                          size="sm"
                          onClick={() => handleUpdateStatus(selectedOrder.id, 'SHIPPING')}
                          className="h-8 text-xs bg-purple-600 hover:bg-purple-700 text-white font-bold"
                        >
                          Giao hàng
                        </Button>
                      )}
                      {selectedOrder.status === 'SHIPPING' && (
                        <Button
                          size="sm"
                          onClick={() => handleUpdateStatus(selectedOrder.id, 'COMPLETED')}
                          className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                        >
                          Hoàn tất
                        </Button>
                      )}
                      {selectedOrder.status !== 'CANCELLED' && selectedOrder.status !== 'COMPLETED' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleUpdateStatus(selectedOrder.id, 'CANCELLED')}
                          className="h-8 text-xs text-rose-600 hover:bg-rose-50"
                        >
                          Hủy đơn
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Thông tin khách hàng & Giao nhận */}
                  <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div>
                      <div className="text-slate-400 font-semibold mb-1 uppercase text-[10px] tracking-wider">
                        Người nhận hàng
                      </div>
                      <div className="font-bold text-slate-800 dark:text-slate-200">
                        {selectedOrder.customerName}
                      </div>
                      <div className="text-slate-600 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {selectedOrder.customerPhone}
                      </div>
                    </div>

                    <div>
                      <div className="text-slate-400 font-semibold mb-1 uppercase text-[10px] tracking-wider">
                        Địa chỉ giao hàng
                      </div>
                      <div className="text-slate-700 dark:text-slate-300 font-medium">
                        {selectedOrder.customerAddress || 'Chưa cung cấp địa chỉ'}
                      </div>
                    </div>
                  </div>

                  {/* Danh sách sản phẩm */}
                  <div>
                    <div className="text-slate-500 font-bold mb-2 uppercase text-[10px] tracking-wider">
                      Danh sách sản phẩm ({getOrderItems(selectedOrder).length})
                    </div>
                    <div className="border border-slate-200 dark:border-slate-700 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                      {getOrderItems(selectedOrder).map((it, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 flex items-center justify-between gap-3 bg-white dark:bg-slate-900"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            {it.imageUrl ? (
                              <img
                                src={it.imageUrl}
                                alt={it.productName}
                                className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                                <Package className="w-4 h-4" />
                              </div>
                            )}
                            <div className="truncate">
                              <div className="font-bold text-slate-800 dark:text-slate-200 truncate">
                                {it.productName}
                              </div>
                              <div className="text-[10px] text-slate-400">Mã: {it.productCode}</div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="font-bold text-slate-800 dark:text-slate-200">
                              {formatVND(it.price * it.quantity)}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {it.quantity} x {formatVND(it.price)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Thanh toán & Ghi chú */}
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                      <span>Tạm tính tiền hàng:</span>
                      <span className="font-semibold">{formatVND(selectedOrder.totalAmount)}</span>
                    </div>
                    {selectedOrder.shippingFee > 0 && (
                      <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                        <span>Phí vận chuyển:</span>
                        <span className="font-semibold">{formatVND(selectedOrder.shippingFee)}</span>
                      </div>
                    )}
                    {selectedOrder.discountAmount > 0 && (
                      <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                        <span>Chiết khấu / Giảm giá:</span>
                        <span className="font-semibold text-rose-600">-{formatVND(selectedOrder.discountAmount)}</span>
                      </div>
                    )}
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between font-bold text-sm">
                      <span className="text-slate-800 dark:text-slate-200">Tổng thanh toán:</span>
                      <span className="text-amber-600 dark:text-amber-400 font-black text-base">
                        {formatVND(selectedOrder.finalAmount)}
                      </span>
                    </div>
                  </div>

                  {selectedOrder.note && (
                    <div className="p-3 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-xl">
                      <span className="text-amber-700 dark:text-amber-400 font-bold uppercase text-[10px]">
                        Ghi chú của khách:
                      </span>
                      <p className="mt-0.5 text-slate-700 dark:text-slate-300">{selectedOrder.note}</p>
                    </div>
                  )}

                  {selectedOrder.conversationId && (
                    <div className="pt-2 flex justify-end">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setIsDetailModalOpen(false);
                          router.push(`/dashboard/inbox?convId=${selectedOrder.conversationId}`);
                        }}
                        className="text-xs text-primary gap-1"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Chuyển đến cuộc trò chuyện
                      </Button>
                    </div>
                  )}
                </div>

                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setIsDetailModalOpen(false)}
                    className="text-xs"
                  >
                    Đóng
                  </Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Modal Tạo Đơn Hàng Mới */}
        <CreateOrderModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onOrderCreated={() => {
            loadStats();
            loadOrders();
          }}
        />
      </main>
    </div>
  );
}
