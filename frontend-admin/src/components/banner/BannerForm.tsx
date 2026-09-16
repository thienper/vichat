'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Image as ImageIcon,
  Type,
  Eye,
  Sparkles,
  ArrowLeft,
  Save,
  Check,
  X,
  Laptop,
  Smartphone,
  Calendar,
  Clock,
  Zap,
  Sliders,
  Maximize2,
  HelpCircle,
  ExternalLink,
  Layers,
  ArrowRight,
  ShieldCheck,
  Globe,
  Plus,
  Compass,
  CheckCircle2,
  PanelTop,
  AppWindow,
  LayoutDashboard,
  MoveHorizontal,
  Ticket,
  Tag,
  Gift,
  Copy,
  Flame,
  Gem,
  Bot,
  PartyPopper,
  AlertTriangle,
  RotateCcw,
  Timer,
  DoorClosed,
  Ban,
  Home,
  LayoutGrid,
  Lock,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  PlusCircle,
  Target,
  MousePointerClick,
} from 'lucide-react';

import { BANNER_TEMPLATES, BannerTemplate, BannerSlideItem } from '@/lib/banner-templates';
import { AdminApiService } from '@/services/admin-api.service';
import BannerSchedulePicker from './BannerSchedulePicker';
import BannerImageUploader from './BannerImageUploader';
import toast from 'react-hot-toast';

export interface BannerFormData {
  title: string;
  description: string;
  type: 'image_gif' | 'running_text' | 'rich_content' | 'image_slider';
  imageUrl: string;
  fallbackImageUrl: string;
  sliderImages: BannerSlideItem[];
  sliderInterval: number;
  marqueeText: string;
  marqueeSpeed: number;
  backgroundColor: string;
  textColor: string;
  ctaText: string;
  ctaLink: string;
  linkUrl: string;
  position: 'top_header' | 'popup_modal' | 'dashboard_inline' | 'login';
  modalLayout?: 'standard_card' | 'image_only' | 'split_horizontal' | 'bottom_sheet';
  modalSize?: 'compact' | 'standard' | 'large' | 'wide' | 'cinema';
  imageFit?: 'contain' | 'cover';
  mobileLayout?: 'responsive_card' | 'bottom_sheet';
  appearanceDelaySeconds?: number;
  targetAudience: string;
  priority: number;
  isActive: boolean;
  closeable: boolean;
  autoCloseSeconds: number;
  dismissPolicy: 'always_reload' | 'session_only' | 'time_interval' | 'never_again';
  dismissCooldownMinutes: number;
  targetPagesMode: 'all' | 'landing_only' | 'dashboard_all' | 'auth_pages' | 'specific_urls';
  targetUrls: string[];
  startDate: string;
  endDate: string;
  displayTimeRange: string;
  daysOfWeek: number[];
}

interface BannerFormProps {
  initialData?: BannerFormData;
  bannerId?: string;
}

const colorPresets = [
  { name: 'Tím Gradient ViChat', bg: '#6D28D9', text: '#FFFFFF' },
  { name: 'Đỏ Hot Sale', bg: '#DC2626', text: '#FFFFFF' },
  { name: 'Xanh Điện Máy', bg: '#0068FF', text: '#FFFFFF' },
  { name: 'Xanh Navy Luxury', bg: '#0F172A', text: '#FFFFFF' },
  { name: 'Cam Shopee Flash', bg: '#EA580C', text: '#FFFFFF' },
  { name: 'Đen Hoàng Gia', bg: '#18181B', text: '#FBBF24' },
  { name: 'Xanh Ngọc Emerald', bg: '#047857', text: '#FFFFFF' },
  { name: 'Hồng Fuchsia Neon', bg: '#BE185D', text: '#FFFFFF' },
];

const commonUrlSuggestions = [
  { label: 'Trang chủ (/)', url: '/' },
  { label: 'Hộp thư (/dashboard/inbox)', url: '/dashboard/inbox' },
  { label: 'Khách hàng (/dashboard/customers)', url: '/dashboard/customers' },
  { label: 'Cấu hình AI (/dashboard/settings/ai)', url: '/dashboard/settings/ai' },
  { label: 'Bảng giá (/billing)', url: '/billing' },
  { label: 'Kênh kết nối (/dashboard/settings/channels)', url: '/dashboard/settings/channels' },
];

const defaultSliderPresets: BannerSlideItem[] = [
  {
    imageUrl: 'https://images.unsplash.com/photo-1556742049-0a67e5572293?w=1200&auto=format&fit=crop&q=80',
    title: 'Tự Động Hóa CSKH & Chốt Đơn Đa Kênh 0.5s',
    description: 'Tích hợp Zalo, Facebook, Shopee, Telegram vào 1 luồng duy nhất.',
    linkUrl: '/dashboard/settings/channels',
    ctaText: 'KẾT NỐI NGAY',
  },
  {
    imageUrl: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1200&auto=format&fit=crop&q=80',
    title: 'Voucher 500K Cho Doanh Nghiệp Mới',
    description: 'Giảm ngay 500.000đ khi gia hạn hoặc nâng cấp gói năm.',
    linkUrl: '/billing',
    ctaText: 'LẤY MÃ 500K',
  },
  {
    imageUrl: 'https://images.unsplash.com/photo-1677442136019-21780efad99a?w=1200&auto=format&fit=crop&q=80',
    title: 'Ra Mắt Trợ Lý AI Co-Pilot Đọc Hiểu Ảnh',
    description: 'AI tự tra cứu tồn kho, báo giá và tạo đơn hàng chính xác 100%.',
    linkUrl: '/dashboard/settings/ai',
    ctaText: 'DÙNG THỬ AI',
  },
];

export default function BannerForm({ initialData, bannerId }: BannerFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'editor' | 'targeting' | 'policy' | 'templates'>('editor');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTemplate, setSearchTemplate] = useState<string>('');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [testClosed, setTestClosed] = useState(false);
  const [copiedPreview, setCopiedPreview] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [previewSlideIdx, setPreviewSlideIdx] = useState<number>(0);
  const [showCta, setShowCta] = useState<boolean>(
    Boolean(initialData ? initialData.ctaText && initialData.ctaText.trim() !== '' : true),
  );

  const [form, setForm] = useState<BannerFormData>(
    initialData
      ? {
          ...initialData,
          appearanceDelaySeconds: initialData.appearanceDelaySeconds ?? 1,
        }
      : {
          title: 'Tặng Voucher 500K Cho Doanh Nghiệp Mới',
          description: 'Nhận ngay mã giảm giá 500.000đ khi gia hạn hoặc nâng cấp gói cước năm.',
          type: 'rich_content',
          imageUrl: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1200&auto=format&fit=crop&q=80',
          fallbackImageUrl: '',
          sliderImages: defaultSliderPresets,
          sliderInterval: 4,
          marqueeText: 'VICHAT500K',
          marqueeSpeed: 22,
          backgroundColor: '#6D28D9',
          textColor: '#FFFFFF',
          ctaText: 'LẤY MÃ NGAY',
          ctaLink: '/billing',
          linkUrl: '/billing',
          position: 'top_header',
          modalLayout: 'image_only',
          modalSize: 'standard',
          imageFit: 'contain',
          mobileLayout: 'responsive_card',
          appearanceDelaySeconds: 1,
          targetAudience: 'all',
          priority: 10,
          isActive: true,
          closeable: true,
          autoCloseSeconds: 0,
          dismissPolicy: 'always_reload',
          dismissCooldownMinutes: 1440,
          targetPagesMode: 'all',
          targetUrls: [],
          startDate: '',
          endDate: '',
          displayTimeRange: '08:00-22:00',
          daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        },
  );

  // Auto rotate preview mockup for image slider
  React.useEffect(() => {
    if (form.type !== 'image_slider' || !form.sliderImages || form.sliderImages.length <= 1) return;
    const intervalSec = Math.max(form.sliderInterval || 4, 2);
    const timer = setInterval(() => {
      setPreviewSlideIdx((prev) => (prev + 1) % form.sliderImages.length);
    }, intervalSec * 1000);
    return () => clearInterval(timer);
  }, [form.type, form.sliderImages, form.sliderInterval]);

  const handleChangePosition = (newPos: 'top_header' | 'popup_modal' | 'dashboard_inline') => {
    setTestClosed(false);
    setForm((prev) => {
      const updated = { ...prev, position: newPos };
      if (newPos === 'popup_modal') {
        if (!prev.modalLayout) updated.modalLayout = 'image_only';
        if (!prev.modalSize) updated.modalSize = 'large';
        if (!prev.imageFit) updated.imageFit = 'contain';
        if (!prev.mobileLayout) updated.mobileLayout = 'responsive_card';
        if (!prev.imageUrl) {
          updated.imageUrl = 'https://images.unsplash.com/photo-1607083206869-4c7672e72a8a?w=1000&auto=format&fit=crop&q=80';
        }
      }
      return updated;
    });
  };

  const handleChangeType = (newType: 'running_text' | 'image_gif' | 'rich_content' | 'image_slider') => {
    setTestClosed(false);
    setPreviewSlideIdx(0);
    setForm((prev) => {
      const updated = { ...prev, type: newType };
      if (newType === 'running_text' && (!prev.marqueeText || prev.marqueeText === 'VICHAT500K')) {
        updated.marqueeText = '🔥 HOT SALE ĐỘC QUYỀN: Nhập mã VICHAT500K để giảm ngay 500.000đ khi gia hạn gói cước bất kỳ!';
      } else if (newType === 'rich_content' && (!prev.marqueeText || prev.marqueeText.includes('🔥'))) {
        updated.marqueeText = 'VICHAT500K';
      }
      if (newType === 'image_gif' && !prev.imageUrl) {
        updated.imageUrl = 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1200&auto=format&fit=crop&q=80';
      }
      if (newType === 'image_slider' && (!prev.sliderImages || prev.sliderImages.length === 0)) {
        updated.sliderImages = defaultSliderPresets;
      }
      return updated;
    });
  };

  const handleApplyTemplate = (tmpl: BannerTemplate) => {
    const hasCta = Boolean(tmpl.ctaText && tmpl.ctaText.trim() !== '');
    setShowCta(hasCta);
    setPreviewSlideIdx(0);
    setForm((prev) => ({
      ...prev,
      title: tmpl.title,
      description: tmpl.description,
      type: tmpl.type,
      position: tmpl.position,
      modalLayout: tmpl.modalLayout || (tmpl.position === 'popup_modal' ? 'image_only' : 'standard_card'),
      modalSize: tmpl.modalSize || 'standard',
      imageFit: tmpl.imageFit || 'contain',
      mobileLayout: tmpl.mobileLayout || 'responsive_card',
      appearanceDelaySeconds: tmpl.appearanceDelaySeconds ?? 1,
      imageUrl: tmpl.imageUrl || 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1200&auto=format&fit=crop&q=80',
      sliderImages: tmpl.sliderImages || defaultSliderPresets,
      sliderInterval: tmpl.sliderInterval || 4,
      marqueeText: tmpl.marqueeText || (tmpl.type === 'rich_content' ? 'VICHAT500K' : '🔥 SIÊU ƯU ĐÃI: Nhận ngay quà tặng độc quyền khi nâng cấp gói hôm nay!'),
      marqueeSpeed: tmpl.marqueeSpeed || 22,
      backgroundColor: tmpl.backgroundColor,
      textColor: tmpl.textColor,
      ctaText: tmpl.ctaText || '',
      ctaLink: tmpl.ctaLink || '',
      linkUrl: tmpl.linkUrl || '',
      priority: tmpl.priority,
    }));
    setActiveTab('editor');
    setTestClosed(false);
    toast.success(`Đã áp dụng mẫu: "${tmpl.name}"`);
  };

  const handleAddCustomUrl = (urlToAdd?: string) => {
    const raw = (urlToAdd || customUrlInput).trim();
    if (!raw) return;
    const formatted = raw.startsWith('/') ? raw : `/${raw}`;
    if (!form.targetUrls.includes(formatted)) {
      setForm({ ...form, targetUrls: [...form.targetUrls, formatted] });
      toast.success(`Đã thêm URL: ${formatted}`);
    }
    setCustomUrlInput('');
  };

  const handleRemoveUrl = (urlToRemove: string) => {
    setForm({ ...form, targetUrls: form.targetUrls.filter((u) => u !== urlToRemove) });
  };

  const handleAddSlide = () => {
    const nextIdx = (form.sliderImages?.length || 0) + 1;
    const newSlide: BannerSlideItem = {
      imageUrl: 'https://images.unsplash.com/photo-1556742049-0a67e5572293?w=1200&auto=format&fit=crop&q=80',
      title: `Slide Tiêu Đề #${nextIdx}`,
      description: 'Mô tả chi tiết ưu đãi hoặc tính năng nổi bật...',
      linkUrl: '/billing',
      ctaText: 'XEM NGAY',
    };
    setForm((prev) => ({
      ...prev,
      sliderImages: [...(prev.sliderImages || []), newSlide],
    }));
    toast.success(`Đã thêm Slide #${nextIdx}`);
  };

  const handleRemoveSlide = (index: number) => {
    if ((form.sliderImages?.length || 0) <= 1) {
      toast.error('Cần giữ ít nhất 1 slide ảnh');
      return;
    }
    setForm((prev) => ({
      ...prev,
      sliderImages: prev.sliderImages.filter((_, i) => i !== index),
    }));
    if (previewSlideIdx >= (form.sliderImages?.length || 1) - 1) {
      setPreviewSlideIdx(0);
    }
    toast.success(`Đã xóa Slide #${index + 1}`);
  };

  const handleMoveSlide = (index: number, direction: 'up' | 'down') => {
    const slides = [...(form.sliderImages || [])];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= slides.length) return;
    const temp = slides[index];
    slides[index] = slides[targetIdx];
    slides[targetIdx] = temp;
    setForm((prev) => ({ ...prev, sliderImages: slides }));
    setPreviewSlideIdx(targetIdx);
  };

  const handleUpdateSlide = (index: number, field: keyof BannerSlideItem, value: string) => {
    setForm((prev) => {
      const slides = [...(prev.sliderImages || [])];
      slides[index] = { ...slides[index], [field]: value };
      return { ...prev, sliderImages: slides };
    });
  };

  const handleLoadSampleSlides = () => {
    setForm((prev) => ({ ...prev, sliderImages: defaultSliderPresets }));
    setPreviewSlideIdx(0);
    toast.success('Đã nạp 3 slide ảnh mẫu');
  };

  const handleCopyPreviewCode = (code: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code);
      setCopiedPreview(true);
      setTimeout(() => setCopiedPreview(false), 2000);
      toast.success(`Đã sao chép mã: ${code}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title) {
      toast.error('Vui lòng nhập tiêu đề banner');
      return;
    }

    setSubmitting(true);
    try {
      if (bannerId) {
        await AdminApiService.patch(`/admin/banners/${bannerId}`, form);
        toast.success('Cập nhật banner thành công!');
      } else {
        await AdminApiService.post('/admin/banners', form);
        toast.success('Tạo banner mới thành công!');
      }
      router.push('/admin/banners');
      router.refresh();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lỗi khi lưu banner');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredTemplates = BANNER_TEMPLATES.filter((t) => {
    const matchCategory = selectedCategory === 'all' || t.category === selectedCategory;
    const matchSearch =
      t.name.toLowerCase().includes(searchTemplate.toLowerCase()) ||
      t.title.toLowerCase().includes(searchTemplate.toLowerCase()) ||
      t.description.toLowerCase().includes(searchTemplate.toLowerCase());
    return matchCategory && matchSearch;
  });

  const voucherCode = form.marqueeText || 'VICHAT500K';

  return (
    <div className="space-y-6 max-w-[1700px] mx-auto animate-in fade-in duration-200">
      {/* ── Top Action Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push('/admin/banners')}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition cursor-pointer"
            title="Quay lại danh sách"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <ImageIcon className="w-6 h-6 text-purple-600" />
              {bannerId ? 'Chỉnh Sửa Banner Quảng Cáo' : 'Tạo Mới Banner Quảng Cáo'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Soạn thảo, phân quyền trang hiển thị và xem trước thời gian thực chuyển động (Live Mockup).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push('/admin/banners')}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition cursor-pointer"
          >
            Hủy Bỏ
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex items-center gap-2 px-5 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-md shadow-purple-600/30 transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{submitting ? 'Đang lưu...' : bannerId ? 'Lưu Thay Đổi' : 'Kích Hoạt Banner'}</span>
          </button>
        </div>
      </div>

      {/* ── Main 2-Column Studio Grid ── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* ================= LEFT COLUMN: Form & Controls (7 cols) ================= */}
        <div className="xl:col-span-7 space-y-6">
          {/* Main Navigation Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
            {[
              { id: 'editor', label: '1. Soạn Thảo & Giao Diện', icon: Sliders },
              { id: 'targeting', label: '2. Trang & Lịch Trình Hiển Thị', icon: Calendar },
              { id: 'policy', label: '3. Hành Vi Tắt [X] & Hạn Giờ', icon: Clock },
              { id: 'templates', label: '4. Kho Mẫu Có Sẵn (20+ Mẫu)', icon: Sparkles },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
                    isActive
                      ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* TAB 1: INTEGRATED EDITOR & VISUAL SELECTORS */}
          {activeTab === 'editor' && (
            <div className="space-y-6 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm animate-in fade-in duration-150">
              {/* SECTION A: VỊ TRÍ BANNER */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-purple-600" />
                  1. Vị Trí Hiển Thị Banner *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'top_header',
                      title: 'Top Header Bar',
                      desc: 'Dải banner ghim trên cùng màn hình',
                      icon: PanelTop,
                      color: 'text-purple-600',
                    },
                    {
                      id: 'popup_modal',
                      title: 'Popup Modal',
                      desc: 'Cửa sổ popup giữa màn hình khi vào web',
                      icon: AppWindow,
                      color: 'text-indigo-600',
                    },
                    {
                      id: 'dashboard_inline',
                      title: 'Dashboard Inline',
                      desc: 'Banner ngay trên đầu trang tổng quan',
                      icon: LayoutDashboard,
                      color: 'text-blue-600',
                    },
                  ].map((pos) => {
                    const Icon = pos.icon;
                    const isSelected = form.position === pos.id;
                    return (
                      <div
                        key={pos.id}
                        onClick={() => handleChangePosition(pos.id as any)}
                        className={`p-4 rounded-2xl border-2 cursor-pointer transition relative flex flex-col justify-between ${
                          isSelected
                            ? 'border-purple-600 bg-purple-50/50 dark:bg-purple-950/30 ring-2 ring-purple-600/20'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/40 dark:bg-slate-800/30'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <div className={`p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs ${pos.color}`}>
                              <Icon className="w-5 h-5" />
                            </div>
                            {isSelected && (
                              <span className="w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center text-[10px]">
                                <Check className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                          <strong className="block text-xs font-bold text-slate-900 dark:text-white mt-2">
                            {pos.title}
                          </strong>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block leading-tight">
                            {pos.desc}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* POPUP MODAL LAYOUT & RESPONSIVE SETTINGS */}
              {form.position === 'popup_modal' && (
                <div className="space-y-4 p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900/50 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between pb-2 border-b border-indigo-200/60 dark:border-indigo-900/50">
                    <div className="flex items-center gap-2 text-indigo-900 dark:text-indigo-300">
                      <div className="p-2 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300">
                        <AppWindow className="w-5 h-5" />
                      </div>
                      <div>
                        <strong className="text-xs font-bold block">Tùy Chọn Bố Cục Popup Modal &amp; Responsive</strong>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          Tối ưu hiển thị cho ảnh poster lớn, chia cột Desktop và hiển thị mượt trên Mobile
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 1. Kiểu Bố Cục (Modal Layout) */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <LayoutGrid className="w-3.5 h-3.5 text-indigo-600" />
                      Kiểu Dáng Hiển Thị Popup (Modal Layout) *
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {[
                        {
                          id: 'image_only',
                          title: 'Poster Độc Quyền (Chỉ Ảnh)',
                          badge: 'Khuyên Dùng',
                          desc: 'Hiển thị 100% hình ảnh không bị cắt mép, nút đóng nổi góc trên, click mở Đặt lịch demo',
                          icon: ImageIcon,
                        },
                        {
                          id: 'split_horizontal',
                          title: 'Chia Đôi 2 Cột Ngang',
                          badge: 'Widescreen',
                          desc: 'Cột trái là ảnh banner, cột phải là tiêu đề, mô tả và nút CTA (Tự cuộn dọc trên mobile)',
                          icon: MoveHorizontal,
                        },
                        {
                          id: 'standard_card',
                          title: 'Thẻ Dọc Tiêu Chuẩn',
                          badge: 'Cơ Bản',
                          desc: 'Ảnh banner ở trên, tiêu đề và nút CTA ở dưới dạng popup thẻ dọc',
                          icon: AppWindow,
                        },
                        {
                          id: 'bottom_sheet',
                          title: 'Trượt Từ Đáy (Bottom Sheet)',
                          badge: 'Mobile App',
                          desc: 'Trượt mượt mà từ cạnh đáy lên trên màn hình điện thoại, dễ chạm bằng ngón cái',
                          icon: ArrowUp,
                        },
                      ].map((item) => {
                        const isSelected = (form.modalLayout || 'standard_card') === item.id;
                        const Icon = item.icon;
                        return (
                          <div
                            key={item.id}
                            onClick={() => {
                              const updates: any = { modalLayout: item.id };
                              if (item.id === 'image_only') {
                                updates.imageFit = 'contain';
                                if (!form.modalSize || form.modalSize === 'compact' || form.modalSize === 'standard') {
                                  updates.modalSize = 'large';
                                }
                              }
                              setForm({ ...form, ...updates });
                            }}
                            className={`p-3 rounded-xl border-2 cursor-pointer transition relative flex flex-col justify-between ${
                              isSelected
                                ? 'border-indigo-600 bg-white dark:bg-slate-900 shadow-md ring-2 ring-indigo-500/20'
                                : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 bg-white/60 dark:bg-slate-900/60'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between mb-1.5">
                                <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                                  <Icon className="w-4 h-4" />
                                </div>
                                {item.badge && (
                                  <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                                    isSelected ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                                  }`}>
                                    {item.badge}
                                  </span>
                                )}
                              </div>
                              <strong className="block text-xs font-bold text-slate-900 dark:text-white">
                                {item.title}
                              </strong>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 block leading-tight mt-1">
                                {item.desc}
                              </span>
                            </div>
                            {isSelected && (
                              <div className="mt-2 pt-1.5 border-t border-indigo-100 dark:border-indigo-900 flex items-center justify-between text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                                <span>Đang chọn</span>
                                <Check className="w-3 h-3" />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Cài đặt chi tiết: Kích thước, Căn chỉnh ảnh & Chế độ Mobile */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    {/* Độ rộng Modal */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                        <Maximize2 className="w-3 h-3 text-indigo-600" />
                        Kích Thước Khung (Desktop Size)
                      </label>
                      <select
                        value={form.modalSize || (form.modalLayout === 'image_only' ? 'large' : 'standard')}
                        onChange={(e) => setForm({ ...form, modalSize: e.target.value as any })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs outline-none focus:border-indigo-500 font-medium"
                      >
                        <option value="compact">Nhỏ gọn (Compact - 600px)</option>
                        <option value="standard">Tiêu chuẩn (Standard - 800px) [Rõ nét, vừa vặn]</option>
                        <option value="large">Rộng lớn (Large - 920px) [Khuyên dùng cho Poster Độc Quyền]</option>
                        <option value="wide">Siêu rộng Widescreen (1060px) [Cho ảnh ngang 16:9]</option>
                        <option value="cinema">Rạp chiếu Cinema (1200px) [Tràn viền màn hình lớn]</option>
                      </select>
                      <span className="text-[10px] text-slate-400 block">
                        Poster ngang nên chọn &apos;Rộng lớn (920px)&apos; hoặc &apos;Siêu rộng (1060px)&apos; để chữ trong ảnh to rõ, không bị bé
                      </span>
                    </div>

                    {/* Căn chỉnh ảnh (Image Fit) */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                        <ImageIcon className="w-3 h-3 text-indigo-600" />
                        Chế Độ Vừa Khung Ảnh (Image Fit)
                      </label>
                      <select
                        value={form.imageFit || 'contain'}
                        onChange={(e) => setForm({ ...form, imageFit: e.target.value as any })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs outline-none focus:border-indigo-500"
                      >
                        <option value="contain">Giữ nguyên tỉ lệ (Contain - Không bị cắt mép/chữ)</option>
                        <option value="cover">Lấp đầy khung (Cover - Có thể crop mép viền)</option>
                      </select>
                      <span className="text-[10px] text-slate-400 block">
                        Khuyên dùng &apos;Contain&apos; cho poster có chữ hoặc infographic
                      </span>
                    </div>

                    {/* Chế độ hiển thị trên Mobile */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                        <Smartphone className="w-3 h-3 text-indigo-600" />
                        Giao Diện Trên Điện Thoại (Mobile Display)
                      </label>
                      <select
                        value={form.mobileLayout || 'responsive_card'}
                        onChange={(e) => setForm({ ...form, mobileLayout: e.target.value as any })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs outline-none focus:border-indigo-500"
                      >
                        <option value="responsive_card">Hộp thoại trung tâm (Center Dialog)</option>
                        <option value="bottom_sheet">Khay trượt từ cạnh đáy (Bottom Sheet)</option>
                      </select>
                      <span className="text-[10px] text-slate-400 block">
                        Trải nghiệm tối ưu cho người dùng smartphone
                      </span>
                    </div>
                  </div>

                  {/* 3. Thời gian chờ xuất hiện (Appearance Delay) */}
                  <div className="mt-3 pt-3 border-t border-indigo-100/60 dark:border-indigo-900/40 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <Timer className="w-3.5 h-3.5 text-indigo-600" />
                        Thời Gian Chờ Xuất Hiện (Appearance Delay)
                      </label>
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                        <span>
                          {form.appearanceDelaySeconds
                            ? `Xuất hiện sau ${form.appearanceDelaySeconds} giây`
                            : 'Xuất hiện ngay lập tức (0s)'}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { label: '0s (Ngay lập tức)', val: 0 },
                        { label: '3 giây', val: 3 },
                        { label: '5 giây (Khuyên dùng)', val: 5 },
                        { label: '10 giây', val: 10 },
                        { label: '15 giây', val: 15 },
                      ].map((preset) => {
                        const isChosen = (form.appearanceDelaySeconds ?? 1) === preset.val;
                        return (
                          <button
                            key={preset.val}
                            type="button"
                            onClick={() => setForm({ ...form, appearanceDelaySeconds: preset.val })}
                            className={`px-2.5 py-1 text-xs rounded-lg font-medium border transition-all ${
                              isChosen
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-3 pt-1">
                      <input
                        type="range"
                        min="0"
                        max="60"
                        step="1"
                        value={form.appearanceDelaySeconds ?? 1}
                        onChange={(e) =>
                          setForm({ ...form, appearanceDelaySeconds: parseInt(e.target.value, 10) || 0 })
                        }
                        className="w-full accent-indigo-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                      />
                      <div className="flex items-center gap-1 w-24">
                        <input
                          type="number"
                          min="0"
                          max="300"
                          value={form.appearanceDelaySeconds ?? 1}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              appearanceDelaySeconds: Math.max(0, parseInt(e.target.value, 10) || 0),
                            })
                          }
                          className="w-14 px-2 py-1 text-xs text-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                        />
                        <span className="text-[11px] text-slate-500 font-medium">giây</span>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 block">
                      Ví dụ: Đặt 5-10 giây giúp khách hàng lướt xem nội dung trang web trước khi banner quảng cáo hoặc popup đặt lịch xuất hiện, tránh gây phiền hà cho người xem.
                    </span>
                  </div>
                </div>
              )}

              {/* SECTION B: ĐỊNH DẠNG BANNER */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 text-purple-600" />
                  2. Định Dạng Banner (Format Type) *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    {
                      id: 'running_text',
                      title: 'Chữ Chạy Marquee',
                      desc: 'Dòng thông báo chuyển động mượt mà',
                      icon: MoveHorizontal,
                      color: 'text-amber-500',
                    },
                    {
                      id: 'image_gif',
                      title: 'Ảnh GIF / Tĩnh',
                      desc: 'Hình ảnh, banner GIF đồ họa sắc nét',
                      icon: ImageIcon,
                      color: 'text-emerald-500',
                    },
                    {
                      id: 'rich_content',
                      title: 'Thẻ Voucher',
                      desc: 'Thẻ coupon chứa mã ưu đãi & nút sao chép',
                      icon: Ticket,
                      color: 'text-rose-500',
                    },
                    {
                      id: 'image_slider',
                      title: 'Cuộn Ảnh / Carousel',
                      desc: 'Tự động cuộn nhiều ảnh chuyển động',
                      icon: Layers,
                      color: 'text-purple-500',
                    },
                  ].map((fmt) => {
                    const Icon = fmt.icon;
                    const isSelected = form.type === fmt.id;
                    return (
                      <div
                        key={fmt.id}
                        onClick={() => handleChangeType(fmt.id as any)}
                        className={`p-4 rounded-2xl border-2 cursor-pointer transition relative flex flex-col justify-between ${
                          isSelected
                            ? 'border-purple-600 bg-purple-50/50 dark:bg-purple-950/30 ring-2 ring-purple-600/20'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/40 dark:bg-slate-800/30'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <div className={`p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs ${fmt.color}`}>
                              <Icon className="w-5 h-5" />
                            </div>
                            {isSelected && (
                              <span className="w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center text-[10px]">
                                <Check className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                          <strong className="block text-xs font-bold text-slate-900 dark:text-white mt-2">
                            {fmt.title}
                          </strong>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block leading-tight">
                            {fmt.desc}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SECTION C: NỘI DUNG CHI TIẾT THEO FORMAT */}
              <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Tiêu Đề Banner *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: Tặng Voucher 500.000đ Khi Nâng Cấp Gói PRO"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold outline-none focus:border-purple-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Mô Tả / Điều Kiện Ưu Đãi
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Chi tiết chương trình hoặc điều kiện áp dụng..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:border-purple-500"
                  />
                </div>

                {/* 1. If RICH_CONTENT (THẺ KHUYẾN MÃI) */}
                {form.type === 'rich_content' && (
                  <div className="p-4 rounded-2xl bg-rose-50/40 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-900/40 space-y-3 animate-in fade-in duration-150">
                    <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300">
                      <Ticket className="w-4 h-4" />
                      <strong className="text-xs font-bold">Cấu Hình Mã Voucher & Thẻ Ưu Đãi</strong>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Mã Giảm Giá / Mã Voucher (Coupon Code) *
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Ví dụ: VICHAT500K, GIAM50, TET2026"
                          value={form.marqueeText}
                          onChange={(e) => setForm({ ...form, marqueeText: e.target.value.toUpperCase() })}
                          className="flex-1 px-3.5 py-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-xs font-mono font-bold tracking-wider outline-none focus:border-rose-500"
                        />
                        <div className="flex items-center gap-1">
                          {['VICHAT500K', 'PROMO50', 'VIP30'].map((sample) => (
                            <button
                              key={sample}
                              type="button"
                              onClick={() => setForm({ ...form, marqueeText: sample })}
                              className="px-2 py-1 rounded-lg text-[10px] font-mono font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-rose-400 text-slate-600 dark:text-slate-300 cursor-pointer"
                            >
                              {sample}
                            </button>
                          ))}
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Khách hàng có thể bấm trực tiếp vào mã trên banner để sao chép vào clipboard.
                      </span>
                    </div>
                  </div>
                )}

                {/* 2. If RUNNING_TEXT (CHỮ CHẠY) */}
                {form.type === 'running_text' && (
                  <div className="p-4 rounded-2xl bg-amber-50/40 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 space-y-3 animate-in fade-in duration-150">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-amber-900 dark:text-amber-300">
                        Nội Dung Dòng Chữ Chạy (Marquee Running Text) *
                      </label>
                      <textarea
                        rows={2}
                        placeholder="SIÊU ƯU ĐÃI: Giảm ngay 50% khi nâng cấp gói PRO trong hôm nay..."
                        value={form.marqueeText}
                        onChange={(e) => setForm({ ...form, marqueeText: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl border border-amber-200 dark:border-amber-900 bg-white dark:bg-slate-900 text-xs outline-none focus:border-amber-500 font-medium"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Tốc Độ Chạy (Giây / Vòng)
                      </label>
                      <div className="flex items-center gap-3">
                        {[
                          { speed: 15, label: 'Nhanh (15s)' },
                          { speed: 22, label: 'Chuẩn (22s)' },
                          { speed: 35, label: 'Chậm rãi (35s)' },
                        ].map((s) => (
                          <button
                            key={s.speed}
                            type="button"
                            onClick={() => setForm({ ...form, marqueeSpeed: s.speed })}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                              form.marqueeSpeed === s.speed
                                ? 'border-amber-500 bg-amber-500 text-white'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. If IMAGE_GIF (ẢNH BANNER) */}
                {form.type === 'image_gif' && (
                  <div className="space-y-4 p-4 rounded-2xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 animate-in fade-in duration-150">
                    <BannerImageUploader
                      label="Đường Dẫn Hình Ảnh / GIF (Image URL) *"
                      value={form.imageUrl}
                      onChange={(url) => setForm({ ...form, imageUrl: url })}
                      accentColor="emerald"
                      placeholder="https://images.unsplash.com/... hoặc bấm Tải ảnh lên"
                      helperText="Ảnh hiển thị chính của banner. Hỗ trợ tải trực tiếp từ máy tính lên Cloudflare R2."
                    />

                    <BannerImageUploader
                      label="Ảnh Dự Phòng (Fallback Image)"
                      value={form.fallbackImageUrl}
                      onChange={(url) => setForm({ ...form, fallbackImageUrl: url })}
                      accentColor="emerald"
                      placeholder="https://images.unsplash.com/... hoặc bấm Tải ảnh lên"
                      helperText="Hiển thị khi ảnh chính bị lỗi tải hoặc đường truyền yếu."
                    />
                  </div>
                )}

                {/* 4. If IMAGE_SLIDER (CUỘN ẢNH / CAROUSEL) */}
                {form.type === 'image_slider' && (
                  <div className="p-5 rounded-2xl bg-purple-50/40 dark:bg-purple-950/20 border border-purple-200/70 dark:border-purple-900/40 space-y-5 animate-in fade-in duration-150">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-purple-200/60 dark:border-purple-800/60">
                      <div className="flex items-center gap-2 text-purple-900 dark:text-purple-300">
                        <div className="p-2 rounded-xl bg-purple-100 dark:bg-purple-900/60 text-purple-600 dark:text-purple-300">
                          <Layers className="w-5 h-5" />
                        </div>
                        <div>
                          <strong className="text-xs font-bold block">Quản Lý Slide Cuộn Ảnh (Carousel Slides)</strong>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            Hỗ trợ 1 hoặc nhiều ảnh, tự động cuộn chuyển động mượt mà
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleLoadSampleSlides}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950 transition cursor-pointer"
                        >
                          Nạp Mẫu 3 Slide
                        </button>
                        <button
                          type="button"
                          onClick={handleAddSlide}
                          className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          <span>Thêm Slide Mới</span>
                        </button>
                      </div>
                    </div>

                    {/* Slider Interval Selector */}
                    <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-purple-100 dark:border-purple-900/40">
                      <div>
                        <strong className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                          Thời Gian Tự Chuyển Slide (Tốc Độ Cuộn)
                        </strong>
                        <span className="text-[11px] text-slate-400">
                          Khoảng thời gian đứng yên trước khi tự động chuyển sang slide kế tiếp
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {[
                          { sec: 3, label: '3 Giây' },
                          { sec: 4, label: '4 Giây (Chuẩn)' },
                          { sec: 6, label: '6 Giây' },
                          { sec: 8, label: '8 Giây' },
                        ].map((item) => (
                          <button
                            key={item.sec}
                            type="button"
                            onClick={() => setForm({ ...form, sliderInterval: item.sec })}
                            className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                              (form.sliderInterval || 4) === item.sec
                                ? 'bg-purple-600 text-white shadow-xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Slides List */}
                    <div className="space-y-4">
                      {form.sliderImages?.map((slide, sIdx) => (
                        <div
                          key={sIdx}
                          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3.5 group hover:border-purple-300 dark:hover:border-purple-700 transition"
                        >
                          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-mono font-bold text-xs flex items-center justify-center">
                                #{sIdx + 1}
                              </span>
                              <strong className="text-xs font-bold text-slate-900 dark:text-white">
                                {slide.title || `Slide Quảng Cáo #${sIdx + 1}`}
                              </strong>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={sIdx === 0}
                                onClick={() => handleMoveSlide(sIdx, 'up')}
                                className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                                title="Đưa lên trên"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={sIdx === (form.sliderImages.length - 1)}
                                onClick={() => handleMoveSlide(sIdx, 'down')}
                                className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                                title="Đưa xuống dưới"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveSlide(sIdx)}
                                className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition cursor-pointer"
                                title="Xóa slide này"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
                            {/* Slide Thumbnail Preview */}
                            <div className="md:col-span-3">
                              <div className="h-24 rounded-xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 relative flex items-center justify-center">
                                {slide.imageUrl ? (
                                  <img
                                    src={slide.imageUrl}
                                    alt={`slide-${sIdx + 1}`}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span className="text-[10px] text-slate-400 italic">Chưa có ảnh</span>
                                )}
                              </div>
                            </div>

                            {/* Slide Form Inputs */}
                            <div className="md:col-span-9 space-y-3">
                              <BannerImageUploader
                                label="Đường Dẫn Hình Ảnh Slide *"
                                value={slide.imageUrl}
                                onChange={(url) => handleUpdateSlide(sIdx, 'imageUrl', url)}
                                accentColor="purple"
                                placeholder="https://images.unsplash.com/... hoặc bấm Tải ảnh lên"
                              />

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div>
                                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-0.5">
                                    Tiêu Đề Slide (Tùy chọn)
                                  </label>
                                  <input
                                    type="text"
                                    placeholder="Tên ưu đãi / tính năng"
                                    value={slide.title || ''}
                                    onChange={(e) => handleUpdateSlide(sIdx, 'title', e.target.value)}
                                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:border-purple-500"
                                  />
                                </div>

                                <div>
                                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-0.5">
                                    Mô Tả Ngắn Slide (Tùy chọn)
                                  </label>
                                  <input
                                    type="text"
                                    placeholder="Nội dung tóm tắt ưu đãi"
                                    value={slide.description || ''}
                                    onChange={(e) => handleUpdateSlide(sIdx, 'description', e.target.value)}
                                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:border-purple-500"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div>
                                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-0.5">
                                    Link Điều Hướng Riêng Cho Slide Này
                                  </label>
                                  <input
                                    type="text"
                                    placeholder="/billing hoặc /dashboard/inbox"
                                    value={slide.linkUrl || ''}
                                    onChange={(e) => handleUpdateSlide(sIdx, 'linkUrl', e.target.value)}
                                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:border-purple-500"
                                  />
                                </div>

                                <div>
                                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-0.5">
                                    Chữ Trên Nút (CTA Text)
                                  </label>
                                  <input
                                    type="text"
                                    placeholder="XEM NGAY, MUA NGAY..."
                                    value={slide.ctaText || ''}
                                    onChange={(e) => handleUpdateSlide(sIdx, 'ctaText', e.target.value)}
                                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs outline-none focus:border-purple-500"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}


                {/* SECTION D: NÚT KÊU GỌI HÀNH ĐỘNG (CTA BUTTON) & LINK CHUYỂN HƯỚNG */}
                <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <MousePointerClick className="w-3.5 h-3.5 text-purple-600" />
                        3. Nút Kêu Gọi Hành Động (CTA Button) & Link Chuyển Hướng
                      </label>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Bật/Tắt nút bấm và đường dẫn chuyển trang khi người dùng tương tác với banner
                      </p>
                    </div>

                    {/* Toggle Switch */}
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showCta}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setShowCta(checked);
                          if (!checked) {
                            setForm((prev) => ({ ...prev, ctaText: '', ctaLink: '', linkUrl: '' }));
                          } else if (!form.ctaText) {
                            setForm((prev) => ({ ...prev, ctaText: 'XEM NGAY', linkUrl: '/billing', ctaLink: '/billing' }));
                          }
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-purple-600"></div>
                      <span className="ml-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {showCta ? 'Đang BẬT' : 'Đang TẮT'}
                      </span>
                    </label>
                  </div>

                  {showCta && (
                    <div className="p-4 rounded-2xl bg-purple-50/40 dark:bg-purple-950/20 border border-purple-200/60 dark:border-purple-900/40 space-y-4 animate-in fade-in duration-150">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Chữ Trên Nút (CTA Text) *
                          </label>
                          <input
                            type="text"
                            placeholder="Ví dụ: XEM NGAY, NHẬN MÃ 500K..."
                            value={form.ctaText}
                            onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
                            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold outline-none focus:border-purple-500"
                          />
                          {/* Quick CTA Samples */}
                          <div className="flex flex-wrap gap-1 pt-1">
                            {['XEM NGAY', 'NHẬN ƯU ĐÃI', 'NÂNG CẤP PRO', 'ĐĂNG KÝ NGAY', 'DÙNG THỬ'].map((sample) => (
                              <button
                                key={sample}
                                type="button"
                                onClick={() => setForm({ ...form, ctaText: sample })}
                                className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-purple-400 cursor-pointer"
                              >
                                {sample}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Đường Dẫn Đích Khi Click (Link URL / CTA Link) *
                          </label>
                          <input
                            type="text"
                            placeholder="/billing hoặc /dashboard/settings/channels hoặc https://..."
                            value={form.linkUrl || form.ctaLink}
                            onChange={(e) => setForm({ ...form, linkUrl: e.target.value, ctaLink: e.target.value })}
                            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono outline-none focus:border-purple-500"
                          />
                          {/* Quick Links */}
                          <div className="flex flex-wrap gap-1 pt-1">
                            {[
                              { label: '📅 Đặt lịch Demo', url: '#demo-booking' },
                              { label: 'Bảng giá', url: '/billing' },
                              { label: 'Hộp thư', url: '/dashboard/inbox' },
                              { label: 'Kênh kết nối', url: '/dashboard/settings/channels' },
                              { label: 'Cài đặt AI', url: '/dashboard/settings/ai' },
                            ].map((lnk) => (
                              <button
                                key={lnk.url}
                                type="button"
                                onClick={() => setForm({ ...form, linkUrl: lnk.url, ctaLink: lnk.url })}
                                className="px-2 py-0.5 rounded-lg text-[10px] font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-purple-400 cursor-pointer"
                              >
                                {lnk.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Color Palettes */}
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Màu Sắc Thiết Kế (Color Palette)
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {colorPresets.map((p) => {
                      const isSelected = form.backgroundColor === p.bg;
                      return (
                        <button
                          key={p.name}
                          type="button"
                          onClick={() => setForm({ ...form, backgroundColor: p.bg, textColor: p.text })}
                          className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition cursor-pointer ${
                            isSelected
                              ? 'border-purple-600 ring-2 ring-purple-600/30'
                              : 'border-slate-200 dark:border-slate-700'
                          }`}
                          style={{ backgroundColor: p.bg }}
                        >
                          <span className="text-[10.5px] font-bold truncate" style={{ color: p.text }}>
                            {p.name}
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={form.backgroundColor}
                        onChange={(e) => setForm({ ...form, backgroundColor: e.target.value })}
                        className="w-8 h-8 rounded-lg cursor-pointer border border-slate-300 shrink-0"
                      />
                      <input
                        type="text"
                        value={form.backgroundColor}
                        onChange={(e) => setForm({ ...form, backgroundColor: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={form.textColor}
                        onChange={(e) => setForm({ ...form, textColor: e.target.value })}
                        className="w-8 h-8 rounded-lg cursor-pointer border border-slate-300 shrink-0"
                      />
                      <input
                        type="text"
                        value={form.textColor}
                        onChange={(e) => setForm({ ...form, textColor: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TARGETING & PAGES */}
          {activeTab === 'targeting' && (
            <div className="space-y-6 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm animate-in fade-in duration-150">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <Globe className="w-4 h-4 text-purple-600" />
                Chọn Trang Hiển Thị (Page / URL Targeting)
              </h3>

              {/* Page targeting mode */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Phạm Vi Trang Áp Dụng (Target Pages) *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      id: 'all',
                      title: 'Toàn Bộ Trang (All Pages)',
                      desc: 'Hiển thị trên tất cả mọi trang của hệ thống ViChat.',
                      icon: Globe,
                      color: 'text-purple-600',
                    },
                    {
                      id: 'landing_only',
                      title: 'Chỉ Trang Chủ (/)',
                      desc: 'Chỉ hiển thị khi khách truy cập vào trang chủ chính.',
                      icon: Home,
                      color: 'text-indigo-600',
                    },
                    {
                      id: 'dashboard_all',
                      title: 'Tất Cả Trang Dashboard (/dashboard/*)',
                      desc: 'Chỉ hiển thị khi người dùng đang ở trong không gian Dashboard.',
                      icon: LayoutGrid,
                      color: 'text-blue-600',
                    },
                    {
                      id: 'auth_pages',
                      title: 'Trang Đăng Nhập / Đăng Ký',
                      desc: 'Chỉ hiển thị ở các trang /login, /register, /forgot-password.',
                      icon: Lock,
                      color: 'text-amber-500',
                    },
                    {
                      id: 'specific_urls',
                      title: 'Đường Dẫn URL Cụ Thể (Custom URLs)',
                      desc: 'Chỉ định 1 hoặc nhiều đường dẫn cụ thể theo ý muốn.',
                      icon: Target,
                      color: 'text-rose-500',
                    },
                  ].map((mode) => {
                    const Icon = mode.icon;
                    const isSelected = form.targetPagesMode === mode.id;
                    return (
                      <div
                        key={mode.id}
                        onClick={() => setForm({ ...form, targetPagesMode: mode.id as any })}
                        className={`p-3.5 rounded-2xl border-2 cursor-pointer transition flex items-start gap-3 ${
                          isSelected
                            ? 'border-purple-600 bg-purple-50/50 dark:bg-purple-950/30 ring-1 ring-purple-600/30'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 bg-slate-50/40 dark:bg-slate-800/30'
                        }`}
                      >
                        <div className={`p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs shrink-0 ${mode.color}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="space-y-0.5">
                          <strong className="block text-xs font-bold text-slate-900 dark:text-white">
                            {mode.title}
                          </strong>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block leading-relaxed">
                            {mode.desc}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* If specific_urls is selected */}
              {form.targetPagesMode === 'specific_urls' && (
                <div className="p-4 rounded-2xl bg-purple-50/40 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40 space-y-4 animate-in fade-in duration-150">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-purple-900 dark:text-purple-300 block">
                      Thêm Nhanh Các Trang Phổ Biến:
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {commonUrlSuggestions.map((s) => (
                        <button
                          key={s.url}
                          type="button"
                          onClick={() => handleAddCustomUrl(s.url)}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-purple-500 text-slate-700 dark:text-slate-300 transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3 h-3 text-purple-600" />
                          <span>{s.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      Hoặc Nhập Đường Dẫn URL Tùy Chỉnh (Hỗ trợ /*):
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Ví dụ: /pricing hoặc /dashboard/inbox/*"
                        value={customUrlInput}
                        onChange={(e) => setCustomUrlInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomUrl();
                          }
                        }}
                        className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono outline-none focus:border-purple-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddCustomUrl()}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                      >
                        Thêm URL
                      </button>
                    </div>
                  </div>

                  {/* Active target URLs list */}
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Danh Sách URL Đã Chọn ({form.targetUrls.length}):
                    </span>
                    {form.targetUrls.length === 0 ? (
                      <p className="text-xs text-amber-600 dark:text-amber-400 italic">
                        Chưa chọn URL nào (vui lòng thêm ít nhất 1 URL hoặc chọn Toàn bộ trang).
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {form.targetUrls.map((url) => (
                          <span
                            key={url}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 text-xs font-mono font-bold border border-purple-200 dark:border-purple-800 shadow-xs"
                          >
                            <span>{url}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveUrl(url)}
                              className="p-0.5 rounded-full hover:bg-purple-300 dark:hover:bg-purple-800 text-purple-600 dark:text-purple-300 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Target Audience & Priority */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Đối Tượng Khách Hàng
                  </label>
                  <select
                    value={form.targetAudience}
                    onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                  >
                    <option value="all">Tất cả khách hàng (All)</option>
                    <option value="free_only">Chỉ Gói Free</option>
                    <option value="pro_only">Chỉ Gói Pro</option>
                    <option value="enterprise_only">Chỉ Gói Enterprise</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Độ Ưu Tiên (Priority)
                  </label>
                  <input
                    type="number"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-semibold"
                  />
                </div>
              </div>

              {/* ── BỘ CHỌN LỊCH TRÌNH & KHUNG GIỜ VÀNG CHUYÊN NGHIỆP ── */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <BannerSchedulePicker
                  startDate={form.startDate}
                  endDate={form.endDate}
                  displayTimeRange={form.displayTimeRange}
                  daysOfWeek={form.daysOfWeek}
                  onChangeStartDate={(val) => setForm({ ...form, startDate: val })}
                  onChangeEndDate={(val) => setForm({ ...form, endDate: val })}
                  onChangeDisplayTimeRange={(val) => setForm({ ...form, displayTimeRange: val })}
                  onChangeDaysOfWeek={(val) => setForm({ ...form, daysOfWeek: val })}
                />
              </div>
            </div>
          )}

          {/* TAB 3: DISMISS POLICY & TIMER */}
          {activeTab === 'policy' && (
            <div className="space-y-6 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm animate-in fade-in duration-150">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <Clock className="w-4 h-4 text-purple-600" />
                Cấu Hình Hành Vi Khi Nhấn [X] Tắt Banner (Dismiss Policy)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    id: 'always_reload',
                    title: 'Load lại trang là hiển thị lại',
                    desc: 'Mỗi lần F5 / chuyển trang đều hiển thị lại banner (thích hợp thông báo khẩn, hot sale).',
                    icon: RotateCcw,
                    color: 'text-purple-600',
                  },
                  {
                    id: 'time_interval',
                    title: 'Hiển thị lại sau một khoảng thời gian',
                    desc: 'Sau khi tắt [X], banner sẽ ẩn và tự động hiển thị lại sau khoảng thời gian tùy chỉnh.',
                    icon: Timer,
                    color: 'text-amber-500',
                  },
                  {
                    id: 'session_only',
                    title: 'Ẩn trong phiên làm việc (Session)',
                    desc: 'Ẩn banner cho đến khi người dùng đóng trình duyệt và mở phiên mới.',
                    icon: DoorClosed,
                    color: 'text-blue-500',
                  },
                  {
                    id: 'never_again',
                    title: 'Không bao giờ hiển thị lại',
                    desc: 'Ẩn vĩnh viễn trên thiết bị người dùng sau khi đã bấm nút [X].',
                    icon: Ban,
                    color: 'text-rose-500',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const isSelected = form.dismissPolicy === item.id;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setForm({ ...form, dismissPolicy: item.id as any })}
                      className={`p-3.5 rounded-2xl border-2 cursor-pointer transition flex items-start gap-3 ${
                        isSelected
                          ? 'border-purple-600 bg-purple-50/50 dark:bg-purple-950/30 ring-1 ring-purple-600/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 bg-slate-50/40 dark:bg-slate-800/30'
                      }`}
                    >
                      <div className={`p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs shrink-0 ${item.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="space-y-0.5">
                        <strong className="block text-xs font-bold text-slate-900 dark:text-white">
                          {item.title}
                        </strong>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 block leading-relaxed">
                          {item.desc}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Cooldown configuration if time_interval is selected */}
              {form.dismissPolicy === 'time_interval' && (
                <div className="p-4 rounded-2xl bg-purple-50/40 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40 space-y-3 animate-in fade-in duration-150">
                  <label className="text-xs font-bold text-purple-900 dark:text-purple-300 block">
                    Khoảng Thời Gian Chờ Trước Khi Hiển Thị Lại:
                  </label>

                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { label: '30 phút', mins: 30 },
                      { label: '1 giờ', mins: 60 },
                      { label: '6 giờ', mins: 360 },
                      { label: '12 giờ', mins: 720 },
                      { label: '24 giờ (1 ngày)', mins: 1440 },
                      { label: '3 ngày', mins: 4320 },
                      { label: '7 ngày (1 tuần)', mins: 10080 },
                    ].map((preset) => (
                      <button
                        key={preset.mins}
                        type="button"
                        onClick={() => setForm({ ...form, dismissCooldownMinutes: preset.mins })}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                          form.dismissCooldownMinutes === preset.mins
                            ? 'border-purple-600 bg-purple-600 text-white shadow-xs'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-[11px] text-slate-500">Hoặc tùy chỉnh (phút):</span>
                    <input
                      type="number"
                      min={1}
                      value={form.dismissCooldownMinutes}
                      onChange={(e) => setForm({ ...form, dismissCooldownMinutes: Number(e.target.value) })}
                      className="w-28 px-3 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                    />
                    <span className="text-[11px] text-slate-400">
                      (= {(form.dismissCooldownMinutes / 60).toFixed(1)} giờ)
                    </span>
                  </div>
                </div>
              )}

              {/* Behavior Switches */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
                  <div>
                    <strong className="block text-xs font-bold text-slate-900 dark:text-white">
                      Hiển Thị Nút Tắt [X] (Closeable)
                    </strong>
                    <span className="text-[11px] text-slate-400">
                      Cho phép người dùng chủ động đóng banner
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.closeable}
                    onChange={(e) => setForm({ ...form, closeable: e.target.checked })}
                    className="w-4 h-4 rounded text-purple-600 accent-purple-600 cursor-pointer"
                  />
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between">
                  <div>
                    <strong className="block text-xs font-bold text-slate-900 dark:text-white">
                      Kích Hoạt Trực Tiếp (Active)
                    </strong>
                    <span className="text-[11px] text-slate-400">
                      Hiển thị ngay trên Client khi lưu
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="w-4 h-4 rounded text-purple-600 accent-purple-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: TEMPLATES GALLERY */}
          {activeTab === 'templates' && (
            <div className="space-y-5 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm animate-in fade-in duration-150">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                    Kho 20+ Mẫu Banner & Popup Tuyển Chọn
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Chọn 1 mẫu có sẵn để tự động điền cấu hình màu sắc, chữ chạy, ảnh và nút bấm.
                  </p>
                </div>

                <input
                  type="text"
                  placeholder="Tìm mẫu..."
                  value={searchTemplate}
                  onChange={(e) => setSearchTemplate(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs w-full sm:w-48 outline-none focus:border-purple-500"
                />
              </div>

              {/* Category Filter Pills with Lucide Icons */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {[
                  { id: 'all', label: 'Tất Cả', icon: Layers },
                  { id: 'sale', label: 'Khuyến Mãi', icon: Flame },
                  { id: 'upgrade', label: 'Nâng Cấp Gói', icon: Gem },
                  { id: 'features', label: 'Tính Năng & AI', icon: Bot },
                  { id: 'seasonal', label: 'Lễ Tết & Sự Kiện', icon: PartyPopper },
                  { id: 'system', label: 'Hệ Thống', icon: AlertTriangle },
                ].map((cat) => {
                  const Icon = cat.icon;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition flex items-center gap-1.5 cursor-pointer ${
                        selectedCategory === cat.id
                          ? 'bg-purple-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Template Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[580px] overflow-y-auto pr-1">
                {filteredTemplates.map((tmpl) => (
                  <div
                    key={tmpl.id}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-purple-300 dark:hover:border-purple-700 transition flex flex-col justify-between group"
                  >
                    <div className="space-y-2.5">
                      <div className="relative h-28 rounded-xl overflow-hidden shadow-xs bg-slate-950 flex items-center justify-center">
                        <img
                          src={tmpl.previewThumbnail}
                          alt={tmpl.name}
                          className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
                        />
                        <div className="absolute top-2 left-2 flex items-center gap-1">
                          <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-black/70 text-white backdrop-blur-sm">
                            {tmpl.position === 'top_header'
                              ? 'Top Header'
                              : tmpl.position === 'popup_modal'
                              ? 'Popup Modal'
                              : 'Dashboard'}
                          </span>
                        </div>
                      </div>

                      <div>
                        <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 block uppercase">
                          {tmpl.categoryLabel}
                        </span>
                        <strong className="block text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                          {tmpl.name}
                        </strong>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                          {tmpl.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleApplyTemplate(tmpl)}
                      className="mt-3 w-full py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-purple-600 hover:text-white hover:border-purple-600 text-purple-600 dark:text-purple-400 transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Áp Dụng Mẫu Này</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ================= RIGHT COLUMN: Sticky Real-Time Live Preview (5 cols) ================= */}
        <div className="xl:col-span-5 sticky top-20 space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-purple-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Xem Trước Trực Tiếp (Live Mockup)
                </h3>
              </div>

              {/* Device switcher */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1.5 rounded-lg transition cursor-pointer ${
                    previewDevice === 'desktop'
                      ? 'bg-white dark:bg-slate-900 text-purple-600 shadow-xs'
                      : 'text-slate-400'
                  }`}
                  title="Xem bản Desktop"
                >
                  <Laptop className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 rounded-lg transition cursor-pointer ${
                    previewDevice === 'mobile'
                      ? 'bg-white dark:bg-slate-900 text-purple-600 shadow-xs'
                      : 'text-slate-400'
                  }`}
                  title="Xem bản Mobile"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Quick Position Switcher above Mockup */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              {[
                { id: 'top_header', label: 'Top Header Bar', icon: PanelTop },
                { id: 'popup_modal', label: 'Popup Modal', icon: AppWindow },
                { id: 'dashboard_inline', label: 'Dashboard', icon: LayoutDashboard },
              ].map((pos) => {
                const Icon = pos.icon;
                return (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => handleChangePosition(pos.id as any)}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      form.position === pos.id
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{pos.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Mockup Canvas */}
            <div
              className={`mx-auto transition-all duration-300 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-3 overflow-hidden ${
                previewDevice === 'mobile' ? 'max-w-[340px]' : 'w-full'
              }`}
            >
              {/* Mock Browser Header */}
              <div className="flex items-center gap-1.5 pb-2.5 mb-2 border-b border-slate-200 dark:border-slate-800 text-[10px] text-slate-400">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-rose-400" />
                  <div className="w-2 h-2 rounded-full bg-amber-400" />
                  <div className="w-2 h-2 rounded-full bg-emerald-400" />
                </div>
                <span className="font-mono text-[9px] truncate ml-2">
                  https://app.vichat.vn/{form.position === 'dashboard_inline' ? 'dashboard' : ''}
                </span>
              </div>

              {testClosed ? (
                <div className="py-12 text-center text-xs text-slate-400 space-y-2">
                  <p>Banner đã được đóng bởi người dùng.</p>
                  <button
                    type="button"
                    onClick={() => setTestClosed(false)}
                    className="px-3 py-1.5 rounded-lg bg-purple-600 text-white font-bold text-xs cursor-pointer"
                  >
                    Tải lại banner
                  </button>
                </div>
              ) : form.position === 'top_header' ? (
                /* ── Top Header Banner Mockup ── */
                <div className="space-y-3">
                  <div
                    className="w-full min-h-[38px] px-3 py-2 rounded-xl flex items-center justify-between gap-2 overflow-hidden shadow-xs relative"
                    style={{
                      backgroundColor: form.backgroundColor || '#DC2626',
                      color: form.textColor || '#FFFFFF',
                    }}
                  >
                    {form.type === 'image_slider' && form.sliderImages && form.sliderImages.length > 0 ? (
                      /* Top Header Carousel Mockup */
                      (() => {
                        const curSlide = form.sliderImages[previewSlideIdx] || form.sliderImages[0];
                        return (
                          <div className="w-full flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="shrink-0 px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-purple-500 text-white flex items-center gap-1 shadow-xs">
                                <Layers className="w-2.5 h-2.5" /> {previewSlideIdx + 1}/{form.sliderImages.length}
                              </span>
                              {curSlide.imageUrl && (
                                <img
                                  src={curSlide.imageUrl}
                                  alt="slide-thumb"
                                  className="h-6 w-12 object-cover rounded shadow-xs shrink-0"
                                />
                              )}
                              <span className="text-[11px] font-bold truncate">
                                {curSlide.title || form.title}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <div className="flex items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewSlideIdx((prev) =>
                                      prev === 0 ? form.sliderImages.length - 1 : prev - 1,
                                    )
                                  }
                                  className="p-0.5 rounded hover:bg-white/20 text-white cursor-pointer"
                                >
                                  <ChevronLeft className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewSlideIdx((prev) => (prev + 1) % form.sliderImages.length)
                                  }
                                  className="p-0.5 rounded hover:bg-white/20 text-white cursor-pointer"
                                >
                                  <ChevronRight className="w-3 h-3" />
                                </button>
                              </div>

                              {(curSlide.ctaText || form.ctaText) && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-950 shadow-xs flex items-center gap-1">
                                  <span>{curSlide.ctaText || form.ctaText}</span>
                                  <ArrowRight className="w-2.5 h-2.5" />
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })()
                    ) : form.type === 'running_text' ? (
                      <div className="w-full flex items-center justify-between gap-3 overflow-hidden">
                        <div className="shrink-0 z-10 flex items-center">
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-amber-400 text-slate-950 animate-pulse flex items-center gap-0.5 shadow-xs">
                            <Sparkles className="w-2.5 h-2.5" /> HOT
                          </span>
                        </div>
                        <div className="flex-1 overflow-hidden relative min-w-0">
                          <span
                            className="text-[11px] font-semibold animate-marquee inline-block whitespace-nowrap pl-4"
                            style={{ animationDuration: `${form.marqueeSpeed || 22}s` }}
                          >
                            {form.marqueeText || form.title}
                          </span>
                        </div>
                        {form.ctaText && (
                          <div className="shrink-0 z-10 flex items-center">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-950 shrink-0 shadow-xs flex items-center gap-1">
                              <span>{form.ctaText}</span>
                              <ArrowRight className="w-2.5 h-2.5" />
                            </span>
                          </div>
                        )}
                      </div>
                    ) : form.type === 'rich_content' ? (
                      /* Distinct Voucher Ribbon */
                      <div className="w-full flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="shrink-0 px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-rose-500 text-white flex items-center gap-1 shadow-xs">
                            <Ticket className="w-2.5 h-2.5" /> VOUCHER
                          </span>
                          <span className="text-[11px] font-bold truncate">{form.title}</span>
                          <span
                            onClick={() => handleCopyPreviewCode(voucherCode)}
                            className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded border border-dashed border-white/60 bg-white/10 text-[10px] font-mono font-bold cursor-pointer hover:bg-white/20"
                            title="Nhấn để sao chép"
                          >
                            <span>MÃ: {voucherCode}</span>
                            {copiedPreview ? <Check className="w-2.5 h-2.5 text-emerald-400" /> : <Copy className="w-2.5 h-2.5 opacity-70" />}
                          </span>
                        </div>

                        {form.ctaText && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-950 shrink-0 shadow-xs flex items-center gap-1">
                            <span>{form.ctaText}</span>
                            <ArrowRight className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                    ) : form.imageUrl ? (
                      <div className="w-full flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={form.imageUrl}
                            alt="preview"
                            className="h-6 w-20 object-contain rounded"
                          />
                          <span className="text-[11px] font-bold truncate">{form.title}</span>
                        </div>
                        {form.ctaText && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-950 shrink-0">
                            {form.ctaText} →
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs font-bold truncate">{form.title}</span>
                    )}

                    {form.closeable && (
                      <button
                        type="button"
                        onClick={() => setTestClosed(true)}
                        className="ml-1 p-0.5 rounded hover:bg-white/20 text-white text-xs cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Mock page content under header */}
                  <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 opacity-50">
                    <div className="h-4 w-1/3 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded" />
                    <div className="h-3 w-2/3 bg-slate-100 dark:bg-slate-800 rounded" />
                  </div>
                </div>
              ) : form.position === 'popup_modal' ? (
                /* ── Popup Modal Mockup with Dynamic Layout & Mobile Preview ── */
                (() => {
                  const isMobile = previewDevice === 'mobile';
                  const layout = form.modalLayout || 'image_only';
                  const fit = form.imageFit || 'contain';
                  const isBottomSheet = layout === 'bottom_sheet' || (isMobile && form.mobileLayout === 'bottom_sheet');

                  let maxWClass = 'max-w-[460px]';
                  if (isMobile) {
                    maxWClass = 'max-w-[310px]';
                  } else if (form.modalSize === 'cinema') {
                    maxWClass = 'max-w-[580px]';
                  } else if (form.modalSize === 'wide' || layout === 'split_horizontal') {
                    maxWClass = 'max-w-[540px]';
                  } else if (form.modalSize === 'large' || layout === 'image_only') {
                    maxWClass = 'max-w-[500px]';
                  } else if (form.modalSize === 'compact') {
                    maxWClass = 'max-w-[360px]';
                  } else {
                    maxWClass = 'max-w-[440px]';
                  }

                  return (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between px-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1 font-medium">
                          <Timer className="w-3.5 h-3.5 text-indigo-500" />
                          Trễ xuất hiện: <strong className="text-indigo-600 dark:text-indigo-400">{form.appearanceDelaySeconds ?? 1}s</strong>
                        </span>
                        <span>Khung: <strong className="text-slate-700 dark:text-slate-300 capitalize">{form.modalSize || 'standard'}</strong></span>
                      </div>
                      <div className={`relative py-4 bg-slate-950/40 rounded-2xl flex items-center justify-center p-2 min-h-[320px] ${
                        isBottomSheet ? 'items-end' : 'items-center'
                      }`}>
                      <div
                        className={`w-full ${maxWClass} bg-white dark:bg-slate-900 border-0 shadow-2xl overflow-hidden relative text-center animate-in zoom-in-95 duration-200 ${
                          isBottomSheet ? 'rounded-t-3xl rounded-b-none' : 'rounded-3xl'
                        }`}
                        style={{ boxShadow: '0 20px 50px -10px rgba(0, 0, 0, 0.4)' }}
                      >
                        {/* Close button X */}
                        {form.closeable && (
                          <button
                            type="button"
                            onClick={() => setTestClosed(true)}
                            className="w-6 h-6 rounded-full bg-black/60 hover:bg-black/80 text-white absolute top-2.5 right-2.5 z-20 flex items-center justify-center text-[10px] font-bold shadow-md cursor-pointer backdrop-blur-xs"
                            title="Đóng popup"
                          >
                            ✕
                          </button>
                        )}

                        {/* Drag handle for bottom sheet */}
                        {isBottomSheet && (
                          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto my-2" />
                        )}

                        {/* ── 1. IMAGE ONLY (POSTER CHỈ HÌNH ẢNH) ── */}
                        {layout === 'image_only' ? (
                          <div className="relative group overflow-hidden bg-slate-950/10">
                            {form.imageUrl ? (
                              <img
                                src={form.imageUrl}
                                alt="poster-preview"
                                className={`w-full max-h-[360px] ${
                                  fit === 'cover' ? 'object-cover' : 'object-contain'
                                } transition duration-300`}
                              />
                            ) : (
                              <div className="py-14 px-4 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-2">
                                <ImageIcon className="w-8 h-8 opacity-40 text-purple-600" />
                                <span className="font-semibold">Chưa có ảnh poster</span>
                                <span className="text-[10px] text-slate-500">Tải ảnh lên ở mục &quot;Đường Dẫn Hình Ảnh&quot; phía trên</span>
                              </div>
                            )}

                            {/* Floating CTA pill if CTA text exists */}
                            {form.ctaText && (
                              <div className="absolute bottom-3 inset-x-0 flex justify-center px-3 pointer-events-none">
                                <span className="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-xl flex items-center gap-1.5 pointer-events-auto">
                                  <span>{form.ctaText}</span>
                                  <ArrowRight className="w-3 h-3" />
                                </span>
                              </div>
                            )}
                          </div>
                        ) : layout === 'split_horizontal' ? (
                          /* ── 2. SPLIT HORIZONTAL (CHIA ĐÔI 2 CỘT NGANG) ── */
                          <div className={`text-left ${isMobile ? 'flex flex-col' : 'grid grid-cols-2 items-stretch'}`}>
                            <div className={`relative bg-slate-950 flex items-center justify-center overflow-hidden ${
                              isMobile ? 'w-full h-40' : 'w-full h-full min-h-[240px]'
                            }`}>
                              {form.imageUrl ? (
                                <img
                                  src={form.imageUrl}
                                  alt="split-preview"
                                  className={`w-full h-full ${
                                    fit === 'contain' ? 'object-contain' : 'object-cover'
                                  }`}
                                />
                              ) : (
                                <div className="text-slate-500 text-xs flex flex-col items-center gap-1">
                                  <ImageIcon className="w-6 h-6 opacity-40" />
                                  <span>Chưa có ảnh</span>
                                </div>
                              )}
                            </div>

                            <div className="p-4 flex flex-col justify-between space-y-3 bg-white dark:bg-slate-900">
                              <div className="space-y-1.5">
                                <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 inline-block">
                                  ƯU ĐÃI ĐẶC QUYỀN
                                </span>
                                <h4 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-2">
                                  {form.title}
                                </h4>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-3">
                                  {form.description || 'Trải nghiệm ngay các tính năng cao cấp của nền tảng.'}
                                </p>
                              </div>

                              {form.ctaText && (
                                <button
                                  type="button"
                                  className="w-full py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-xs font-bold shadow-sm flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <span>{form.ctaText}</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        ) : form.type === 'image_slider' && form.sliderImages && form.sliderImages.length > 0 ? (
                          /* ── 3. IMAGE SLIDER POPUP ── */
                          (() => {
                            const curSlide = form.sliderImages[previewSlideIdx] || form.sliderImages[0];
                            return (
                              <div>
                                <div className="relative w-full h-40 overflow-hidden bg-slate-950">
                                  {curSlide.imageUrl ? (
                                    <img
                                      src={curSlide.imageUrl}
                                      alt="slider-popup"
                                      className="w-full h-full object-cover transition duration-300"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">
                                      Chưa có ảnh slide
                                    </div>
                                  )}

                                  {/* Slide counter pill */}
                                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[9px] font-bold backdrop-blur-xs flex items-center gap-1">
                                    <Layers className="w-2.5 h-2.5" />
                                    <span>{previewSlideIdx + 1} / {form.sliderImages.length}</span>
                                  </div>

                                  {/* Prev / Next Arrows */}
                                  {form.sliderImages.length > 1 && (
                                    <div className="absolute inset-x-2 top-1/2 -translate-y-1/2 flex items-center justify-between pointer-events-auto">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewSlideIdx((prev) =>
                                            prev === 0 ? form.sliderImages.length - 1 : prev - 1,
                                          )
                                        }
                                        className="p-1 rounded-full bg-black/50 hover:bg-black/80 text-white cursor-pointer"
                                      >
                                        <ChevronLeft className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewSlideIdx((prev) => (prev + 1) % form.sliderImages.length)
                                        }
                                        className="p-1 rounded-full bg-black/50 hover:bg-black/80 text-white cursor-pointer"
                                      >
                                        <ChevronRight className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  )}

                                  {/* Pagination Dots */}
                                  {form.sliderImages.length > 1 && (
                                    <div className="absolute bottom-2 inset-x-0 flex items-center justify-center gap-1 z-10">
                                      {form.sliderImages.map((_, dotIdx) => (
                                        <button
                                          key={dotIdx}
                                          type="button"
                                          onClick={() => setPreviewSlideIdx(dotIdx)}
                                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                            dotIdx === previewSlideIdx
                                              ? 'w-4 bg-white'
                                              : 'w-1.5 bg-white/50 hover:bg-white/80'
                                          }`}
                                        />
                                      ))}
                                    </div>
                                  )}
                                </div>

                                <div className="p-4 space-y-2 text-left">
                                  <h4 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1">
                                    {curSlide.title || form.title}
                                  </h4>
                                  <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2">
                                    {curSlide.description || form.description}
                                  </p>
                                  {(curSlide.ctaText || form.ctaText) && (
                                    <button
                                      type="button"
                                      className="w-full py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-xs font-bold shadow-sm cursor-pointer flex items-center justify-center gap-1"
                                    >
                                      <span>{curSlide.ctaText || form.ctaText}</span>
                                      <ArrowRight className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })()
                        ) : form.type === 'rich_content' ? (
                          /* ── 4. VOUCHER RICH CONTENT MODAL ── */
                          <div>
                            <div
                              className="p-5 text-white relative overflow-hidden"
                              style={{ backgroundColor: form.backgroundColor || '#6D28D9' }}
                            >
                              <div className="inline-flex p-2.5 rounded-2xl bg-white/15 backdrop-blur-md mb-1 shadow-inner">
                                <Gift className="w-6 h-6 text-amber-300" />
                              </div>
                              <span className="block text-[9px] font-black uppercase tracking-widest text-amber-300">
                                ƯU ĐÃI ĐẶC QUYỀN
                              </span>
                              <h5 className="font-black text-xs uppercase mt-0.5 line-clamp-1">{form.title}</h5>
                            </div>

                            <div className="p-4 space-y-3 bg-white dark:bg-slate-900 text-left">
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 text-center line-clamp-2">
                                {form.description || 'Sao chép mã ưu đãi bên dưới và áp dụng khi thanh toán.'}
                              </p>

                              <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 border-2 border-dashed border-purple-400 dark:border-purple-800 flex items-center justify-between gap-2">
                                <div>
                                  <span className="text-[9px] font-bold uppercase text-purple-600 dark:text-purple-400 flex items-center gap-0.5">
                                    <Ticket className="w-2.5 h-2.5" /> MÃ VOUCHER
                                  </span>
                                  <strong className="text-xs font-mono font-black text-slate-900 dark:text-white">
                                    {voucherCode}
                                  </strong>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleCopyPreviewCode(voucherCode)}
                                  className="px-2 py-1 rounded-lg text-[10px] font-bold bg-purple-600 text-white shadow-xs flex items-center gap-1 cursor-pointer"
                                >
                                  {copiedPreview ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
                                  <span>{copiedPreview ? 'Đã chép' : 'Chép mã'}</span>
                                </button>
                              </div>

                              {form.ctaText && (
                                <button
                                  type="button"
                                  className="w-full py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-xs font-bold shadow-sm flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <span>{form.ctaText}</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        ) : form.imageUrl ? (
                          /* ── 5. STANDARD CARD / BOTTOM SHEET WITH IMAGE ── */
                          <div>
                            <div className="relative overflow-hidden bg-slate-950 flex items-center justify-center">
                              <img
                                src={form.imageUrl}
                                alt="popup"
                                className={`w-full max-h-44 ${
                                  fit === 'contain' ? 'object-contain' : 'object-cover'
                                }`}
                              />
                            </div>
                            <div className="p-4 space-y-2 text-left">
                              <h4 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1">
                                {form.title}
                              </h4>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2">
                                {form.description}
                              </p>
                              {form.ctaText && (
                                <button
                                  type="button"
                                  className="w-full py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-xs font-bold shadow-sm cursor-pointer"
                                >
                                  {form.ctaText} →
                                </button>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="p-5 text-center space-y-2" style={{ backgroundColor: form.backgroundColor || '#6D28D9', color: '#fff' }}>
                            <Sparkles className="w-6 h-6 mx-auto text-amber-300" />
                            <h4 className="font-bold text-xs">{form.title}</h4>
                            <p className="text-[10px] opacity-90">{form.description}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
                })()
              ) : (
                /* ── Dashboard Inline Mockup ── */
                <div className="space-y-3">
                  <div
                    className="w-full rounded-2xl p-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm relative overflow-hidden"
                    style={{ backgroundColor: form.backgroundColor || '#0F172A', color: form.textColor || '#FFFFFF' }}
                  >
                    {form.type === 'image_slider' && form.sliderImages && form.sliderImages.length > 0 ? (
                      /* Dashboard Inline Hero Carousel Mockup */
                      (() => {
                        const curSlide = form.sliderImages[previewSlideIdx] || form.sliderImages[0];
                        return (
                          <div className="relative w-full h-36 sm:h-40 rounded-xl overflow-hidden bg-slate-950">
                            {curSlide.imageUrl ? (
                              <img
                                src={curSlide.imageUrl}
                                alt="dashboard-carousel"
                                className="w-full h-full object-cover transition duration-300"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                                Chưa có hình ảnh
                              </div>
                            )}

                            {/* Dark Gradient Overlay for perfect typography contrast */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10 flex flex-col justify-between p-3.5">
                              {/* Top row badges */}
                              <div className="flex items-center justify-between">
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-purple-600/90 text-white backdrop-blur-xs flex items-center gap-1">
                                  <Layers className="w-2.5 h-2.5" />
                                  <span>{previewSlideIdx + 1} / {form.sliderImages.length}</span>
                                </span>
                              </div>

                              {/* Bottom slide info & CTA */}
                              <div className="flex items-end justify-between gap-3">
                                <div className="space-y-1 max-w-[260px] min-w-0">
                                  <h4 className="font-extrabold text-xs text-white line-clamp-1 drop-shadow-sm">
                                    {curSlide.title || form.title}
                                  </h4>
                                  {(curSlide.description || form.description) && (
                                    <p className="text-[10px] text-slate-200 line-clamp-1 opacity-90">
                                      {curSlide.description || form.description}
                                    </p>
                                  )}
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  {/* Dots indicator */}
                                  {form.sliderImages.length > 1 && (
                                    <div className="flex items-center gap-1">
                                      {form.sliderImages.map((_, dotI) => (
                                        <button
                                          key={dotI}
                                          type="button"
                                          onClick={() => setPreviewSlideIdx(dotI)}
                                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                            dotI === previewSlideIdx
                                              ? 'w-3.5 bg-white'
                                              : 'w-1.5 bg-white/40 hover:bg-white/80'
                                          }`}
                                        />
                                      ))}
                                    </div>
                                  )}

                                  {(curSlide.ctaText || form.ctaText) && (
                                    <span className="px-3 py-1 bg-white text-slate-900 text-[10px] font-bold rounded-xl shadow-md flex items-center gap-1">
                                      <span>{curSlide.ctaText || form.ctaText}</span>
                                      <ArrowRight className="w-2.5 h-2.5" />
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Hover Navigation Arrows */}
                            {form.sliderImages.length > 1 && (
                              <div className="absolute inset-y-0 inset-x-1 flex items-center justify-between pointer-events-none">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewSlideIdx((prev) =>
                                      prev === 0 ? form.sliderImages.length - 1 : prev - 1,
                                    )
                                  }
                                  className="pointer-events-auto p-1 rounded-lg bg-black/40 hover:bg-black/70 text-white backdrop-blur-xs cursor-pointer transition"
                                >
                                  <ChevronLeft className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPreviewSlideIdx((prev) => (prev + 1) % form.sliderImages.length)
                                  }
                                  className="pointer-events-auto p-1 rounded-lg bg-black/40 hover:bg-black/70 text-white backdrop-blur-xs cursor-pointer transition"
                                >
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })()
                    ) : form.type === 'running_text' ? (
                      <div className="w-full flex items-center justify-between gap-3 overflow-hidden">
                        <div className="shrink-0 z-10 flex items-center">
                          <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase bg-amber-400 text-slate-950 flex items-center gap-1 shadow-xs">
                            <Zap className="w-2.5 h-2.5" /> THÔNG BÁO
                          </span>
                        </div>
                        <div className="flex-1 overflow-hidden relative min-w-0">
                          <span
                            className="text-xs font-semibold animate-marquee inline-block whitespace-nowrap pl-4"
                            style={{ animationDuration: `${form.marqueeSpeed || 25}s` }}
                          >
                            {form.marqueeText || form.title}
                          </span>
                        </div>
                        {form.ctaText && (
                          <div className="shrink-0 z-10 flex items-center">
                            <span className="px-3 py-1 rounded-xl text-[10px] font-bold bg-white text-slate-950 shrink-0 shadow-xs">
                              {form.ctaText}
                            </span>
                          </div>
                        )}
                      </div>
                    ) : form.type === 'rich_content' ? (
                      /* Two-sided Voucher Ticket Layout */
                      <div className="w-full flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/20">
                            <Ticket className="w-5 h-5 text-amber-300" />
                          </div>
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase bg-rose-500 text-white flex items-center gap-0.5">
                                <Tag className="w-2 h-2" /> VOUCHER
                              </span>
                              <h5 className="font-bold text-xs truncate">{form.title}</h5>
                            </div>
                            <p className="text-[10.5px] opacity-90 line-clamp-1">{form.description}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            onClick={() => handleCopyPreviewCode(voucherCode)}
                            className="px-2.5 py-1 rounded-lg border border-dashed border-white/40 bg-white/10 text-[10px] font-mono font-bold cursor-pointer hover:bg-white/20 flex items-center gap-1"
                          >
                            <span>MÃ: {voucherCode}</span>
                            {copiedPreview ? <Check className="w-2.5 h-2.5 text-emerald-300" /> : <Copy className="w-2.5 h-2.5 opacity-70" />}
                          </span>
                          {form.ctaText && (
                            <span className="px-3 py-1 rounded-xl text-[10px] font-bold bg-white text-slate-900 shadow-xs flex items-center gap-1">
                              <span>{form.ctaText}</span>
                              <ArrowRight className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </div>
                      </div>
                    ) : form.imageUrl ? (
                      <div className="relative w-full h-28 sm:h-32 rounded-xl overflow-hidden bg-slate-950 flex items-center justify-center">
                        <img
                          src={form.imageUrl}
                          alt="preview"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-3 text-white">
                          <div className="flex items-end justify-between gap-2">
                            <div className="space-y-0.5 max-w-[200px]">
                              <h5 className="font-extrabold text-[11px] truncate drop-shadow-sm">{form.title}</h5>
                              {form.description && <p className="text-[9.5px] opacity-85 line-clamp-1">{form.description}</p>}
                            </div>
                            {form.ctaText && (
                              <span className="px-2.5 py-1 bg-white text-slate-900 text-[9.5px] font-bold rounded-lg shadow-sm shrink-0 flex items-center gap-1">
                                <span>{form.ctaText}</span>
                                <ArrowRight className="w-2.5 h-2.5" />
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-0.5">
                          <h4 className="font-extrabold text-xs">{form.title}</h4>
                          <p className="text-[11px] opacity-90 line-clamp-1">{form.description}</p>
                        </div>
                        {form.ctaText && (
                          <span className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-white text-purple-900 shadow-sm shrink-0">
                            {form.ctaText} →
                          </span>
                        )}
                      </>
                    )}

                    {form.closeable && (
                      <button
                        type="button"
                        onClick={() => setTestClosed(true)}
                        className="absolute top-1.5 right-1.5 p-1 rounded-md bg-black/40 text-white text-[10px] cursor-pointer z-10"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 opacity-50">
                    <div className="h-4 w-1/3 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="grid grid-cols-3 gap-2">
                      <div className="h-10 bg-slate-100 dark:bg-slate-800 rounded-lg" />
                      <div className="h-10 bg-slate-100 dark:bg-slate-800 rounded-lg" />
                      <div className="h-10 bg-slate-100 dark:bg-slate-800 rounded-lg" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
