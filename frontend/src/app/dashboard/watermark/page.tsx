'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { PageContainer } from '@/components/shared';
import toast from 'react-hot-toast';
import { WatermarkService, WatermarkItem, IndustryWatermarkTemplate } from '@/services/watermark.service';
import {
  Droplets, Plus, LayoutGrid, Eye, Edit3, Power, Trash2, X, Check,
  Sliders, Image as ImageIcon, Sparkles, Zap, Info, Layers, CheckCircle2,
  Download, RefreshCw,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

const accountsList = [
  { id: 'acc-1', name: 'Nguyen Thi Ha', avatar: 'N', color: 'bg-emerald-500' },
  { id: 'acc-2', name: 'Trang của Thiện', avatar: 'T', color: 'bg-blue-500' },
  { id: 'acc-3', name: 'Chí Thiện 🔥', avatar: 'C', color: 'bg-amber-500' },
];

export default function WatermarkPage() {
  const [watermarks, setWatermarks] = useState<WatermarkItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Live Test states
  const [testImageSrc, setTestImageSrc] = useState<string | null>(null);
  const [selectedTestWmId, setSelectedTestWmId] = useState<string>('wm-1');
  const previewImgRef = React.useRef<HTMLImageElement | null>(null);
  const [previewW, setPreviewW] = useState<number>(0);

  // Track the displayed width of the test image so the overlay scales with it
  useEffect(() => {
    const el = previewImgRef.current;
    if (!el) {
      setPreviewW(0);
      return;
    }
    const update = () => setPreviewW(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    el.addEventListener('load', update);
    return () => {
      ro.disconnect();
      el.removeEventListener('load', update);
    };
  }, [testImageSrc]);

  // Modal States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingWm, setEditingWm] = useState<WatermarkItem | null>(null);

  // Form States — Create / Edit Watermark
  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState<'text' | 'logo'>('text');
  const [formPosition, setFormPosition] = useState<WatermarkItem['position']>('bottom-right');
  const [formText, setFormText] = useState('SHOP CỦA BẠN · 0900.000.000');
  const [formColor, setFormColor] = useState('#ffffff');
  const [formOpacity, setFormOpacity] = useState<number>(70);
  const [formSize, setFormSize] = useState<number>(25);
  const [formMargin, setFormMargin] = useState<number>(24);
  const [formDefaultAccounts, setFormDefaultAccounts] = useState<string[]>([]);

  const industryTemplates = WatermarkService.getIndustryTemplates();

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await WatermarkService.getWatermarks();
        setWatermarks(data);
        if (data.length > 0) setSelectedTestWmId(data[0].id);
      } catch (err) {
        console.error('Failed to load watermarks', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleOpenCreate = () => {
    setEditingWm(null);
    setFormName('');
    setFormType('text');
    setFormPosition('bottom-right');
    setFormText('SHOP CỦA BẠN · 0900.000.000');
    setFormColor('#ffffff');
    setFormOpacity(70);
    setFormSize(25);
    setFormMargin(24);
    setFormDefaultAccounts([]);
    setIsCreateModalOpen(true);
  };

  const handleOpenEdit = (wm: WatermarkItem) => {
    setEditingWm(wm);
    setFormName(wm.name);
    setFormType(wm.type);
    setFormPosition(wm.position);
    setFormText(wm.text || '');
    setFormColor(wm.color || '#ffffff');
    setFormOpacity(wm.opacity);
    setFormSize(wm.size);
    setFormMargin(wm.margin || 24);
    setFormDefaultAccounts(wm.defaultAccounts || []);
    setIsCreateModalOpen(true);
  };

  const handleSaveWatermark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    const posLabelMap: Record<WatermarkItem['position'], string> = {
      'bottom-right': 'Góc phải dưới',
      'bottom-left': 'Góc trái dưới',
      'top-right': 'Góc phải trên',
      'top-left': 'Góc trái trên',
      center: 'Giữa ảnh',
      repeat: 'Lặp toàn ảnh',
    };

    if (editingWm) {
      setWatermarks(
        watermarks.map((w) =>
          w.id === editingWm.id
            ? {
                ...w,
                name: formName,
                type: formType,
                position: formPosition,
                positionLabel: posLabelMap[formPosition],
                text: formText,
                color: formColor,
                opacity: formOpacity,
                size: formSize,
                margin: formMargin,
                defaultAccounts: formDefaultAccounts,
              }
            : w,
        ),
      );
      toast.success('Đã cập nhật watermark thành công!');
    } else {
      const newWm: WatermarkItem = {
        id: 'wm-' + Date.now(),
        name: formName,
        type: formType,
        position: formPosition,
        positionLabel: posLabelMap[formPosition],
        text: formText,
        color: formColor,
        opacity: formOpacity,
        size: formSize,
        margin: formMargin,
        isActive: true,
        defaultAccounts: formDefaultAccounts,
      };
      setWatermarks([...watermarks, newWm]);
      toast.success('Đã tạo watermark mới thành công!');
    }

    setIsCreateModalOpen(false);
  };

  const toggleWmStatus = (id: string) => {
    setWatermarks(
      watermarks.map((w) => (w.id === id ? { ...w, isActive: !w.isActive } : w)),
    );
  };

  const handleDeleteWm = (id: string) => {
    if (confirm('Bạn có chắc chắn muốn xoá watermark này?')) {
      setWatermarks(watermarks.filter((w) => w.id !== id));
      toast.success('Đã xóa watermark');
    }
  };

  const handleAddTemplate = (tpl: IndustryWatermarkTemplate) => {
    const newWm: WatermarkItem = {
      id: 'wm-tpl-' + Date.now(),
      name: tpl.name,
      type: 'text',
      position: tpl.position,
      positionLabel: tpl.positionLabel,
      text: tpl.text,
      color: '#ffffff',
      opacity: tpl.opacity,
      size: tpl.size,
      margin: 24,
      isActive: true,
    };
    setWatermarks([...watermarks, newWm]);
    toast.success(`Đã thêm mẫu "${tpl.name}" vào kho!`);
  };

  const handleDownloadWatermarkedImage = () => {
    if (!testImageSrc) return;
    const targetWm = watermarks.find((w) => w.id === selectedTestWmId) || watermarks[0];
    if (!targetWm) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(img, 0, 0);

      ctx.save();
      ctx.globalAlpha = targetWm.opacity / 100;
      ctx.fillStyle = targetWm.color || '#ffffff';

      // Same proportions as the on-screen preview (font = width*size/700, margin = 3.5% width)
      const text = targetWm.text || 'WATERMARK';
      let fontSize = Math.max(12, (img.width * targetWm.size) / 700);
      const setFont = () => {
        ctx.font = `bold ${fontSize}px "Courier New", monospace`;
        (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${fontSize * 0.05}px`;
      };
      setFont();
      const margin = img.width * 0.035;
      // shrink if the text would overflow the image
      if (targetWm.position !== 'repeat') {
        const maxW = img.width - margin * 2;
        const w0 = ctx.measureText(text).width;
        if (w0 > maxW) {
          fontSize = (fontSize * maxW) / w0;
          setFont();
        }
      }
      const textWidth = ctx.measureText(text).width;

      if (targetWm.position === 'repeat') {
        ctx.rotate((-12 * Math.PI) / 180);
        for (let x = -img.width; x < img.width * 2; x += textWidth + 80) {
          for (let y = -img.height; y < img.height * 2; y += fontSize + 60) {
            ctx.fillText(text, x, y);
          }
        }
      } else if (targetWm.position === 'top-left') {
        ctx.fillText(text, margin, margin + fontSize);
      } else if (targetWm.position === 'top-right') {
        ctx.fillText(text, img.width - textWidth - margin, margin + fontSize);
      } else if (targetWm.position === 'bottom-left') {
        ctx.fillText(text, margin, img.height - margin);
      } else if (targetWm.position === 'bottom-right') {
        ctx.fillText(text, img.width - textWidth - margin, img.height - margin);
      } else if (targetWm.position === 'center') {
        ctx.fillText(text, (img.width - textWidth) / 2, (img.height + fontSize / 2) / 2);
      }

      ctx.restore();

      const link = document.createElement('a');
      link.download = `watermarked-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = testImageSrc;
  };

  const renderPreviewWatermark = (
    position: WatermarkItem['position'],
    text: string,
    opacity: number,
    color: string = '#ffffff',
    size: number = 30,
    scaleW?: number, // displayed image width in px: scales font/margin like the exported image
  ) => {
    if (position === 'repeat') {
      return (
        <div
          className="absolute inset-0 flex flex-wrap items-center justify-center p-2 gap-4 select-none pointer-events-none overflow-hidden"
          style={{ opacity: opacity / 100 }}
        >
          {Array.from({ length: 20 }).map((_, i) => (
            <span
              key={i}
              className="font-bold text-xs uppercase tracking-wider font-mono transform -rotate-12"
              style={{ color, ...(scaleW ? { fontSize: `${(scaleW * size) / 700}px` } : {}) }}
            >
              {text || '@ SHOP'}
            </span>
          ))}
        </div>
      );
    }

    const posClasses: Record<WatermarkItem['position'], string> = {
      'bottom-right': 'bottom-4 right-4 text-right',
      'bottom-left': 'bottom-4 left-4 text-left',
      'top-right': 'top-4 right-4 text-right',
      'top-left': 'top-4 left-4 text-left',
      center: 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center',
      repeat: '',
    };

    const m = scaleW ? scaleW * 0.035 : 0;
    const offsetStyle: React.CSSProperties = scaleW
      ? {
          ...(position.startsWith('top') ? { top: m } : {}),
          ...(position.startsWith('bottom') ? { bottom: m } : {}),
          ...(position.endsWith('left') ? { left: m } : {}),
          ...(position.endsWith('right') ? { right: m } : {}),
        }
      : {};
    const posCls = scaleW && position !== 'center' ? posClasses[position].replace(/\b(top|bottom|left|right)-4\b/g, '') : posClasses[position];

    return (
      <div
        className={`absolute ${posCls} select-none pointer-events-none max-w-full`}
        style={{ opacity: opacity / 100, ...offsetStyle }}
      >
        <span
          className="font-bold font-mono tracking-wider block drop-shadow-md whitespace-nowrap"
          style={{
            color,
            fontSize: scaleW
              ? `${(scaleW * size) / 700}px`
              : `${Math.max(13, Math.min(36, size / 1.5))}px`,
          }}
        >
          {text || 'WATERMARK'}
        </span>
      </div>
    );
  };

  return (
    <>
      <Topbar title="Watermark (đóng dấu ảnh)" />
      <PageContainer className="select-none">
        {/* Top Control Bar */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
            <Button
              onClick={handleOpenCreate}
              size="sm"
              className="flex-1 sm:flex-initial text-xs font-semibold gap-1.5"
            >
              <Plus className="w-4 h-4" /> Thêm watermark
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsTemplateModalOpen(true)}
              className="flex-1 sm:flex-initial text-xs font-medium gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-amber-500" /> Mẫu theo ngành
            </Button>
          </div>
        </div>

        {/* Live Testing Box */}
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="p-3.5 sm:p-5 pb-3 border-b border-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" /> Áp thử watermark lên ảnh của bạn
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3.5 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-center">
              <div className="md:col-span-5 space-y-1.5">
                <Label className="text-xs font-medium">Chọn ảnh (tối đa 12MB)</Label>
                <Input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        setTestImageSrc(event.target?.result as string);
                      };
                      reader.readAsDataURL(e.target.files[0]);
                    }
                  }}
                  className="text-xs cursor-pointer"
                />
              </div>

              <div className="md:col-span-7 space-y-1.5">
                <Label className="text-xs font-medium">Watermark</Label>
                <Select value={selectedTestWmId} onValueChange={setSelectedTestWmId}>
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue placeholder="Chọn watermark" />
                  </SelectTrigger>
                  <SelectContent>
                    {watermarks.map((wm) => (
                      <SelectItem key={wm.id} value={wm.id} className="text-xs">
                        {wm.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

            </div>

            {testImageSrc && (
              <div className="pt-3 space-y-4">
                <div className="w-full max-w-[800px] rounded-xl border border-border bg-slate-900 mx-auto flex items-center justify-center p-2">
                  {/* wrapper hugs the image so the overlay is positioned on the image itself */}
                  <div className="relative inline-block max-w-full overflow-hidden rounded-md leading-none">
                    <img
                      ref={previewImgRef}
                      src={testImageSrc}
                      alt="Test"
                      className="block max-w-full max-h-[460px] w-auto h-auto"
                    />
                    {previewW > 0 && (() => {
                      const targetWm = watermarks.find((w) => w.id === selectedTestWmId) || watermarks[0];
                      return targetWm
                        ? renderPreviewWatermark(
                            targetWm.position,
                            targetWm.text || '',
                            targetWm.opacity,
                            targetWm.color,
                            targetWm.size,
                            previewW,
                          )
                        : null;
                    })()}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-2">
                  <Button
                    onClick={handleDownloadWatermarkedImage}
                    size="sm"
                    className="text-xs font-semibold gap-1.5"
                  >
                    <Download className="w-4 h-4" /> Tải ảnh đã đóng dấu
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setTestImageSrc(null);
                    }}
                    className="text-xs font-medium gap-1.5"
                  >
                    <RefreshCw className="w-4 h-4" /> Đổi ảnh / Huỷ
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Watermark Gallery Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
          {watermarks.map((wm) => (
            <Card
              key={wm.id}
              className={`border-border bg-card overflow-hidden shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between ${
                wm.isActive ? '' : 'opacity-60'
              }`}
            >
              <div className="relative aspect-4/3 bg-slate-900 p-3 flex flex-col justify-between overflow-hidden">
                {renderPreviewWatermark(wm.position, wm.text || '', wm.opacity, wm.color, wm.size)}
              </div>

              <CardContent className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="font-semibold text-xs text-foreground truncate">{wm.name}</h4>
                  <div className="text-[11px] text-muted-foreground space-y-0.5 mt-1">
                    <div>Vị trí: <strong>{wm.positionLabel}</strong></div>
                    <div>Mờ: <strong>{wm.opacity}%</strong> · Cỡ: <strong>{wm.size}%</strong></div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1 pt-2 border-t border-border">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEdit(wm)}
                    className="h-7 text-[11px] font-medium gap-1 px-1"
                  >
                    <Edit3 className="w-3 h-3" /> Sửa
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleWmStatus(wm.id)}
                    className="h-7 text-[11px] font-medium gap-1 px-1"
                  >
                    <Power className="w-3 h-3" /> {wm.isActive ? 'Tắt' : 'Bật'}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDeleteWm(wm.id)}
                    className="h-7 text-[11px] font-medium gap-1 px-1"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </PageContainer>

      {/* Modal: Create / Edit Watermark */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[760px] max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-xl">
          <DialogHeader className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border">
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <Droplets className="w-4 h-4 text-primary" />
              <span>{editingWm ? 'Sửa watermark' : 'Thêm watermark'}</span>
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveWatermark} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
              <div className="lg:col-span-7 space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Tên watermark *</Label>
                  <Input
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="vd: Logo shop góc phải"
                    className="text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Loại</Label>
                    <Select value={formType} onValueChange={(val: any) => setFormType(val)}>
                      <SelectTrigger className="text-xs h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="text" className="text-xs">Chữ (Text)</SelectItem>
                        <SelectItem value="logo" className="text-xs">Logo PNG</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Vị trí</Label>
                    <Select value={formPosition} onValueChange={(val: any) => setFormPosition(val)}>
                      <SelectTrigger className="text-xs h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="bottom-right" className="text-xs">Góc phải dưới</SelectItem>
                        <SelectItem value="bottom-left" className="text-xs">Góc trái dưới</SelectItem>
                        <SelectItem value="top-right" className="text-xs">Góc phải trên</SelectItem>
                        <SelectItem value="top-left" className="text-xs">Góc trái trên</SelectItem>
                        <SelectItem value="center" className="text-xs">Giữa ảnh</SelectItem>
                        <SelectItem value="repeat" className="text-xs">Lặp toàn ảnh</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {formType === 'text' && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Nội dung chữ</Label>
                    <Input
                      value={formText}
                      onChange={(e) => setFormText(e.target.value)}
                      placeholder="vd: SHOP CỦA BẠN · 0900.000.000"
                      className="text-xs font-mono"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-1">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-medium">
                      <span>Độ mờ:</span>
                      <span className="text-primary font-bold">{formOpacity}%</span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="100"
                      value={formOpacity}
                      onChange={(e) => setFormOpacity(Number(e.target.value))}
                      className="w-full accent-primary cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-medium">
                      <span>Kích thước:</span>
                      <span className="text-primary font-bold">{formSize}%</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="90"
                      value={formSize}
                      onChange={(e) => setFormSize(Number(e.target.value))}
                      className="w-full accent-primary cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Live Preview */}
              <div className="lg:col-span-5 space-y-2">
                <Label className="text-xs font-medium flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-primary" /> Xem trước
                </Label>
                <div className="relative aspect-4/3 bg-slate-900 rounded-xl border border-border overflow-hidden flex flex-col justify-between p-4">
                  {renderPreviewWatermark(formPosition, formText, formOpacity, formColor, formSize)}
                </div>
              </div>
            </div>

            <DialogFooter className="px-4 sm:px-6 py-3 border-t border-border flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCreateModalOpen(false)}
                className="text-xs"
              >
                Hủy
              </Button>
              <Button type="submit" size="sm" className="text-xs font-semibold">
                Lưu watermark
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: Industry Templates */}
      <Dialog open={isTemplateModalOpen} onOpenChange={setIsTemplateModalOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[760px] max-h-[85vh] flex flex-col p-0 rounded-xl">
          <DialogHeader className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border">
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Mẫu watermark theo ngành</span>
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {industryTemplates.map((tpl) => (
              <Card
                key={tpl.id}
                className="border-border bg-card overflow-hidden shadow-xs flex flex-col justify-between"
              >
                <div className="relative aspect-4/3 bg-slate-900 p-3 overflow-hidden">
                  {renderPreviewWatermark(tpl.position, tpl.text, tpl.opacity, '#ffffff', tpl.size)}
                </div>

                <CardContent className="p-3.5 space-y-2.5">
                  <div>
                    <h4 className="font-semibold text-xs text-foreground">{tpl.name}</h4>
                    <span className="text-[10px] text-muted-foreground font-mono block mt-0.5">
                      {tpl.text}
                    </span>
                  </div>

                  <Button
                    size="sm"
                    onClick={() => handleAddTemplate(tpl)}
                    className="w-full text-xs font-medium gap-1 h-8"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm vào kho
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
