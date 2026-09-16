'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Image as ImageIcon,
  Plus,
  Edit2,
  Trash2,
  Eye,
  MousePointerClick,
  TrendingUp,
  Layers,
  Sparkles,
  X,
  CheckCircle2,
  Zap,
  Maximize2,
  Play,
  PauseCircle,
} from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
import { usePaginatedList } from '@/hooks/usePaginatedList';
import { Pagination } from '@/components/common/Pagination';
import toast from 'react-hot-toast';

export interface AdminBanner {
  id: string;
  title: string;
  description?: string;
  type: 'image_gif' | 'running_text' | 'rich_content' | 'image_slider';
  imageUrl?: string;
  fallbackImageUrl?: string;
  sliderImages?: Array<{ imageUrl: string; title?: string; description?: string; linkUrl?: string; ctaText?: string }>;
  sliderInterval?: number;
  marqueeText?: string;
  marqueeSpeed?: number;
  backgroundColor?: string;
  textColor?: string;
  ctaText?: string;
  ctaLink?: string;
  linkUrl?: string;
  position: 'top_header' | 'popup_modal' | 'dashboard_inline' | 'login' | 'landing' | string;
  modalLayout?: 'standard_card' | 'image_only' | 'split_horizontal' | 'bottom_sheet' | string;
  modalSize?: 'compact' | 'standard' | 'large' | 'wide' | string;
  imageFit?: 'contain' | 'cover' | string;
  mobileLayout?: 'responsive_card' | 'bottom_sheet' | string;
  targetAudience: string;
  priority: number;
  isActive: boolean;
  closeable: boolean;
  autoCloseSeconds?: number;
  appearanceDelaySeconds?: number;
  dismissPolicy?: string;
  dismissCooldownMinutes?: number;
  startDate?: string;
  endDate?: string;
  displayTimeRange?: string;
  daysOfWeek?: number[];
  impressions: number;
  clicks: number;
  ctr: number;
  createdAt: string;
}

interface BannerStats {
  total: number;
  active: number;
  impressions: number;
  clicks: number;
  ctr: number;
}

export default function AdminBannersPage() {
  const router = useRouter();
  const [selectedPosition, setSelectedPosition] = useState<string>('all');
  const [previewPlacementBanner, setPreviewPlacementBanner] = useState<AdminBanner | null>(null);
  const [bannerStats, setBannerStats] = useState<BannerStats | null>(null);

  // KPI cards hiển thị số liệu toàn hệ thống — phải fetch riêng, không phụ
  // thuộc vào trang danh sách đang phân trang (nếu không card "Tổng Banner"
  // sẽ chỉ đếm 20 banner của trang hiện tại → sai lệch).
  useEffect(() => {
    let cancelled = false;
    const loadStats = async () => {
      try {
        const res = await AdminApiService.get<BannerStats>('/admin/banners/stats');
        if (!cancelled) setBannerStats(res);
      } catch {
        // Không làm phiền user với toast — card KPI không critical.
      }
    };
    loadStats();
    return () => {
      cancelled = true;
    };
  }, []);

  const {
    items: banners,
    loading,
    page,
    totalPages,
    total,
    setPage,
    refresh: loadBanners,
  } = usePaginatedList<AdminBanner>('/admin/banners', {
    pageSize: 20,
    params: { position: selectedPosition !== 'all' ? selectedPosition : undefined },
    errorMessage: 'Không thể tải danh sách banner',
  });

  const handleToggleActive = async (banner: AdminBanner) => {
    try {
      await AdminApiService.patch(`/admin/banners/${banner.id}/toggle`, {});
      toast.success(`Đã ${banner.isActive ? 'tắt' : 'bật'} hiển thị banner`);
      loadBanners();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi đổi trạng thái');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa banner quảng cáo này không?')) return;
    try {
      await AdminApiService.delete(`/admin/banners/${id}`);
      toast.success('Đã xóa banner thành công');
      loadBanners();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi xóa banner');
    }
  };

  const getPositionLabel = (pos: string) => {
    switch (pos) {
      case 'top_header':
        return 'Thanh Trên Cùng (Top Header)';
      case 'popup_modal':
      case 'popup':
        return 'Popup Quảng Cáo (Popup Modal)';
      case 'dashboard_inline':
      case 'dashboard_top':
        return 'Trang Tổng Quan (Dashboard Inline)';
      case 'login':
        return 'Trang Đăng Nhập';
      default:
        return pos;
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'image_slider':
        return { label: 'Cuộn Ảnh / Carousel', color: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300' };
      case 'running_text':
        return { label: 'Chữ chạy Marquee', color: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' };
      case 'rich_content':
        return { label: 'Thẻ Khuyến Mãi / Voucher', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' };
      default:
        return { label: 'Ảnh GIF / Tĩnh', color: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' };
    }
  };

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto animate-in fade-in duration-200">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <ImageIcon className="w-6 h-6 text-purple-600" />
            Quản Lý Banner & Popup Quảng Cáo
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Điều phối thanh banner trên cùng (Top Header), popup modal khi vào web và banner trang tổng quan theo thời gian thực.
          </p>
        </div>

        <Link
          href="/admin/banners/new"
          className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-md shadow-purple-600/20 transition-all shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tạo Banner Mới (20+ Mẫu)
        </Link>
      </div>

      {/* ── KPI Stat Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Tổng Banner</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {bannerStats ? bannerStats.total.toLocaleString() : '—'}
            </p>
            <span className="text-[11px] text-purple-600 font-medium">Toàn hệ thống</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center">
            <ImageIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Đang Hiển Thị</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">
              {bannerStats ? bannerStats.active.toLocaleString() : '—'}
            </p>
            <span className="text-[11px] text-emerald-500 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Trực tiếp trên Client
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
            <Zap className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Lượt Hiển Thị</p>
            <p className="text-2xl font-black text-blue-600 mt-1">
              {bannerStats ? bannerStats.impressions.toLocaleString() : '—'}
            </p>
            <span className="text-[11px] text-slate-400 font-medium">Impressions</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
            <Eye className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Lượt Nhấp & CTR</p>
            <p className="text-2xl font-black text-amber-600 mt-1">
              {bannerStats ? bannerStats.clicks.toLocaleString() : '—'}
            </p>
            <span className="text-[11px] text-amber-500 font-semibold flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              CTR: {bannerStats ? `${bannerStats.ctr.toFixed(2)}%` : '—'}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
            <MousePointerClick className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ── Position Filters & Tabs ── */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {[
          { id: 'all', label: 'Tất Cả Vị Trí' },
          { id: 'top_header', label: 'Thanh Trên Cùng (Top Header)' },
          { id: 'popup_modal', label: 'Popup Quảng Cáo (Popup Modal)' },
          { id: 'dashboard_inline', label: 'Trang Tổng Quan (Dashboard)' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSelectedPosition(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition shrink-0 cursor-pointer ${
              selectedPosition === tab.id
                ? 'bg-purple-600 text-white shadow-sm shadow-purple-600/20'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Banner Grid List ── */}
      {loading ? (
        <div className="p-16 text-center text-xs text-slate-400">Đang tải danh sách banner...</div>
      ) : banners.length === 0 ? (
        <div className="p-16 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
          <ImageIcon className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
            Chưa có banner nào ở vị trí này
          </h3>
          <p className="text-xs text-slate-400">Nhấn nút "Tạo Banner Mới" để thiết lập hiển thị quảng cáo.</p>
          <div className="pt-2">
            <Link
              href="/admin/banners/new"
              className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              Tạo Banner Ngay
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {banners.map((banner) => {
            const typeBadge = getTypeBadge(banner.type);

            return (
              <div
                key={banner.id}
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden flex flex-col justify-between group hover:border-purple-300 dark:hover:border-purple-700 transition"
              >
                <div>
                  {/* Top Preview Banner Visual Box */}
                  <div
                    className="h-36 relative overflow-hidden flex items-center justify-center p-4"
                    style={{ backgroundColor: banner.backgroundColor || '#0F172A' }}
                  >
                    {banner.type === 'running_text' ? (
                      <div className="w-full text-center space-y-1 overflow-hidden">
                        <div
                          className="font-bold text-xs uppercase tracking-wider truncate"
                          style={{ color: banner.textColor || '#FFFFFF' }}
                        >
                          ⚡ {banner.title}
                        </div>
                        <p
                          className="text-[11px] line-clamp-2 opacity-90 italic font-mono"
                          style={{ color: banner.textColor || '#FFFFFF' }}
                        >
                          {banner.marqueeText || banner.description}
                        </p>
                        {banner.ctaText && (
                          <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white text-purple-900 shadow-sm">
                            {banner.ctaText} →
                          </span>
                        )}
                      </div>
                    ) : banner.type === 'image_slider' && banner.sliderImages && banner.sliderImages.length > 0 ? (
                      <div className="w-full h-full relative group">
                        <img
                          src={banner.sliderImages[0].imageUrl}
                          alt={banner.title}
                          className="w-full h-full object-cover rounded-xl transition group-hover:scale-105"
                        />
                        <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/70 text-white text-[9px] font-bold backdrop-blur-xs flex items-center gap-1">
                          <Layers className="w-2.5 h-2.5" />
                          <span>{banner.sliderImages.length} ảnh ({banner.sliderInterval || 4}s)</span>
                        </div>
                      </div>
                    ) : banner.imageUrl ? (
                      <img
                        src={banner.imageUrl}
                        alt={banner.title}
                        className="w-full h-full object-cover rounded-xl transition group-hover:scale-105"
                      />
                    ) : (
                      <div className="text-center text-white space-y-1">
                        <span className="font-bold text-sm">{banner.title}</span>
                        <p className="text-xs text-slate-300">{banner.description}</p>
                      </div>
                    )}

                    {/* Active State Overlay Badge */}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold shadow-md flex items-center gap-1.5 backdrop-blur-md ${
                          banner.isActive
                            ? 'bg-emerald-500/95 text-white ring-1 ring-white/30'
                            : 'bg-slate-950/90 text-slate-300 border border-slate-700'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            banner.isActive ? 'bg-white animate-ping' : 'bg-slate-500'
                          }`}
                        />
                        <span>{banner.isActive ? '🟢 ĐANG HIỂN THỊ' : '⏸️ ĐANG TẠM DỪNG'}</span>
                      </span>
                    </div>

                    <div className="absolute top-2.5 right-2.5 z-10">
                      <button
                        onClick={() => setPreviewPlacementBanner(banner)}
                        className="p-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white text-xs backdrop-blur-md shadow-sm transition cursor-pointer"
                        title="Xem trước vị trí hiển thị"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] uppercase font-extrabold ${typeBadge.color}`}
                      >
                        {typeBadge.label}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">
                        Ưu tiên: <strong>#{banner.priority}</strong>
                      </span>
                    </div>

                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">
                        {banner.title}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                        {banner.description || banner.marqueeText || 'Chưa có mô tả chi tiết.'}
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-[11px] space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Vị trí:</span>
                        <strong className="text-purple-600 dark:text-purple-400">
                          {getPositionLabel(banner.position)}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Đối tượng:</span>
                        <span className="text-slate-700 dark:text-slate-300 font-medium capitalize">
                          {banner.targetAudience === 'all'
                            ? 'Tất cả khách hàng'
                            : banner.targetAudience.replace('_', ' ')}
                        </span>
                      </div>
                      {banner.displayTimeRange && (
                        <div className="flex justify-between">
                          <span className="text-slate-400">Khung giờ:</span>
                          <span className="text-slate-700 dark:text-slate-300 font-mono">
                            {banner.displayTimeRange}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Stats Footer */}
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-3">
                        <span className="text-slate-400 flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5" />
                          <span>{banner.impressions || 0}</span>
                        </span>
                        <span className="text-slate-400 flex items-center gap-1">
                          <MousePointerClick className="w-3.5 h-3.5" />
                          <span>{banner.clicks || 0}</span>
                        </span>
                      </div>
                      <span className="font-mono text-xs font-bold text-emerald-600">
                        CTR: {banner.ctr || 0}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(banner)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer ${
                      banner.isActive
                        ? 'bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                    title={banner.isActive ? 'Bấm để tạm dừng hiển thị banner này' : 'Bấm để kích hoạt hiển thị banner này trên web'}
                  >
                    {banner.isActive ? (
                      <>
                        <PauseCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        <span>Bấm để Tạm Dừng</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Bấm để Kích Hoạt</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/admin/banners/${banner.id}/edit`}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-purple-600 hover:bg-white dark:hover:bg-slate-800 transition"
                      title="Chỉnh sửa banner"
                    >
                      <Edit2 className="w-4 h-4" />
                    </Link>
                    <button
                      onClick={() => handleDelete(banner.id)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 hover:bg-white dark:hover:bg-slate-800 transition cursor-pointer"
                      title="Xóa banner"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        total={total}
        onChange={setPage}
        label="banner"
      />

      {/* ── PLACEMENT PREVIEW MODAL ── */}
      {previewPlacementBanner && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 text-white rounded-3xl max-w-3xl w-full p-6 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h4 className="text-sm font-bold">{previewPlacementBanner.title}</h4>
                <p className="text-xs text-slate-400">
                  Vị trí: {getPositionLabel(previewPlacementBanner.position)}
                </p>
              </div>
              <button
                onClick={() => setPreviewPlacementBanner(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-black/40 rounded-2xl min-h-[220px] flex items-center justify-center">
              {previewPlacementBanner.type === 'running_text' ? (
                <div
                  className="w-full p-3 rounded-xl text-center space-y-1"
                  style={{
                    backgroundColor: previewPlacementBanner.backgroundColor || '#0F172A',
                    color: previewPlacementBanner.textColor || '#FFFFFF',
                  }}
                >
                  <p className="text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>{previewPlacementBanner.marqueeText || previewPlacementBanner.title}</span>
                  </p>
                  {previewPlacementBanner.ctaText && (
                    <span className="inline-block mt-2 px-3 py-1 bg-white text-slate-900 text-xs font-bold rounded-full">
                      {previewPlacementBanner.ctaText} →
                    </span>
                  )}
                </div>
              ) : previewPlacementBanner.type === 'rich_content' ? (
                <div
                  className="w-full p-6 rounded-2xl text-center space-y-3"
                  style={{
                    backgroundColor: previewPlacementBanner.backgroundColor || '#6D28D9',
                    color: previewPlacementBanner.textColor || '#FFFFFF',
                  }}
                >
                  <Sparkles className="w-8 h-8 text-amber-300 mx-auto" />
                  <h4 className="text-base font-bold uppercase">{previewPlacementBanner.title}</h4>
                  <p className="text-xs opacity-90">{previewPlacementBanner.description}</p>
                  {previewPlacementBanner.marqueeText && (
                    <div className="inline-block px-4 py-1.5 rounded-xl border border-dashed border-white/60 bg-white/10 font-mono text-sm font-bold">
                      MÃ: {previewPlacementBanner.marqueeText}
                    </div>
                  )}
                  {previewPlacementBanner.ctaText && (
                    <div>
                      <span className="inline-block px-4 py-2 bg-white text-slate-900 text-xs font-bold rounded-xl shadow-md">
                        {previewPlacementBanner.ctaText} →
                      </span>
                    </div>
                  )}
                </div>
              ) : previewPlacementBanner.imageUrl ? (
                <img
                  src={previewPlacementBanner.imageUrl}
                  alt={previewPlacementBanner.title}
                  className="max-h-72 object-contain rounded-xl"
                />
              ) : (
                <p className="text-xs text-slate-400">Không có hình ảnh</p>
              )}
            </div>


            <div className="flex justify-end">
              <button
                onClick={() => setPreviewPlacementBanner(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
