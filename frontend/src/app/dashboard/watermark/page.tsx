'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { WatermarkService, WatermarkItem, IndustryWatermarkTemplate } from '@/services/watermark.service';
import {
  Droplets, Plus, LayoutGrid, Eye, Edit3, Power, Trash2, X, Check,
  Sliders, Image as ImageIcon, Sparkles, Zap, Info, Layers, CheckCircle2,
  Download, RefreshCw,
} from 'lucide-react';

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
  const [testedImageWithWm, setTestedImageWithWm] = useState<boolean>(false);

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

  // Open Create Modal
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

  // Open Edit Modal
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

  // Save Watermark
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
    }

    setIsCreateModalOpen(false);
  };

  // Toggle Power Status
  const toggleWmStatus = (id: string) => {
    setWatermarks(
      watermarks.map((w) => (w.id === id ? { ...w, isActive: !w.isActive } : w)),
    );
  };

  // Delete Watermark
  const handleDeleteWm = (id: string) => {
    if (confirm('Bạn có chắc chắn muốn xoá watermark này?')) {
      setWatermarks(watermarks.filter((w) => w.id !== id));
    }
  };

  // Add template from Industry modal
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
    alert(`Đã thêm mẫu "${tpl.name}" vào kho của bạn!`);
  };

  // Download watermarked image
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

      // Draw image
      ctx.drawImage(img, 0, 0);

      // Draw watermark
      ctx.save();
      ctx.globalAlpha = targetWm.opacity / 100;
      ctx.fillStyle = targetWm.color || '#ffffff';

      const fontSize = Math.max(20, (img.width * targetWm.size) / 250);
      ctx.font = `bold ${fontSize}px sans-serif`;

      const text = targetWm.text || 'WATERMARK';
      const textMetrics = ctx.measureText(text);
      const textWidth = textMetrics.width;
      const margin = (img.width * (targetWm.margin || 24)) / 400;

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

  const handleResetTestImage = () => {
    setTestImageSrc(null);
    setTestedImageWithWm(false);
  };

  // Helper to render live canvas style for preview cards
  const renderPreviewWatermark = (
    position: WatermarkItem['position'],
    text: string,
    opacity: number,
    color: string = '#ffffff',
    size: number = 30,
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
              style={{ color }}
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

    return (
      <div
        className={`absolute ${posClasses[position]} select-none pointer-events-none`}
        style={{ opacity: opacity / 100 }}
      >
        <span
          className="font-extrabold font-mono tracking-wider block drop-shadow-md"
          style={{ color, fontSize: `${Math.max(14, Math.min(42, size / 1.5))}px` }}
        >
          {text || 'WATERMARK'}
        </span>
      </div>
    );
  };

  return (
    <>
      <Topbar title="Watermark (đóng dấu ảnh)" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-slate-50/50">
        {/* Notice Subtext Header */}
        <div className="bg-blue-50/70 border border-blue-100 rounded-2xl p-4 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-500 text-white flex items-center justify-center font-bold shadow-xs">
              <Droplets className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-sm text-slate-800 flex items-center gap-2">
                Watermark (đóng dấu ảnh)
              </span>
              <p className="text-xs text-slate-500 mt-0.5 max-w-[760px] leading-relaxed">
                Tạo kho watermark sẵn (logo PNG hoặc chữ). Khi <strong className="text-slate-700">Đăng Facebook</strong>, chọn 1 watermark ➔ tự gắn vào ảnh; không chọn thì đăng ảnh gốc.
              </p>
            </div>
          </div>
        </div>

        {/* Top Control Bar */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenCreate}
              className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" /> Thêm watermark
            </button>

            <button
              onClick={() => setIsTemplateModalOpen(true)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer shadow-2xs flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-amber-500" /> Mẫu theo ngành
            </button>
          </div>

          {/* Account Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600">📍 Lọc theo TK:</span>
            <select className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none cursor-pointer">
              <option value="all">— Tất cả watermark —</option>
              {accountsList.map((acc) => (
                <option key={acc.id} value={acc.name}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Live Testing Box ("Áp thử watermark lên ảnh của bạn") */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
          <h4 className="font-bold text-xs text-slate-800 flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-500" /> Áp thử watermark lên ảnh của bạn
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            {/* File Upload */}
            <div className="md:col-span-5 space-y-1">
              <label className="text-[11px] font-bold text-slate-500 block">
                Chọn ảnh (tối đa 12MB)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                      setTestImageSrc(event.target?.result as string);
                      setTestedImageWithWm(false);
                    };
                    reader.readAsDataURL(e.target.files[0]);
                  }
                }}
                className="w-full p-2 border border-slate-200 rounded-xl bg-slate-50 text-xs font-medium"
              />
            </div>

            {/* Watermark Selector */}
            <div className="md:col-span-5 space-y-1">
              <label className="text-[11px] font-bold text-slate-500 block">Watermark</label>
              <select
                value={selectedTestWmId}
                onChange={(e) => setSelectedTestWmId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
              >
                {watermarks.map((wm) => (
                  <option key={wm.id} value={wm.id}>
                    {wm.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Apply Test Button */}
            <div className="md:col-span-2 pt-5">
              <button
                onClick={() => setTestedImageWithWm(true)}
                className="w-full py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs flex items-center justify-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5" /> Áp thử
              </button>
            </div>
          </div>

          {/* Test Canvas Preview Box & Download / Reset Action Buttons */}
          {testImageSrc && (
            <div className="pt-3 space-y-4 animate-in fade-in">
              <div className="relative w-full max-w-[800px] min-h-[350px] max-h-[500px] rounded-2xl overflow-hidden border border-slate-300 shadow-xl bg-slate-900 mx-auto flex items-center justify-center">
                <img src={testImageSrc} alt="Test" className="w-full h-full object-contain max-h-[500px]" />
                {testedImageWithWm && (
                  (() => {
                    const targetWm = watermarks.find((w) => w.id === selectedTestWmId) || watermarks[0];
                    return targetWm
                      ? renderPreviewWatermark(
                          targetWm.position,
                          targetWm.text || '',
                          targetWm.opacity,
                          targetWm.color,
                          targetWm.size,
                        )
                      : null;
                  })()
                )}
              </div>

              {/* Action Buttons: Tải ảnh đã đóng dấu & Đổi ảnh / Huỷ (Matching user screenshot!) */}
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  onClick={handleDownloadWatermarkedImage}
                  className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow-md shadow-emerald-500/20 transition cursor-pointer flex items-center gap-2"
                >
                  <Download className="w-4 h-4" /> Tải ảnh đã đóng dấu
                </button>

                <button
                  onClick={handleResetTestImage}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition cursor-pointer flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4 text-slate-500" /> Đổi ảnh / Huỷ
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Watermark Gallery Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {watermarks.map((wm) => (
            <div
              key={wm.id}
              className={`bg-white rounded-2xl border overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between ${
                wm.isActive ? 'border-slate-200' : 'border-slate-200 opacity-60'
              }`}
            >
              {/* Preview Dark Canvas Box */}
              <div className="relative aspect-4/3 bg-slate-800 p-3 flex flex-col justify-between overflow-hidden">
                {renderPreviewWatermark(wm.position, wm.text || '', wm.opacity, wm.color, wm.size)}
              </div>

              {/* Card Details */}
              <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-xs text-slate-800 truncate">{wm.name}</h4>
                  <div className="text-[11px] text-slate-500 space-y-0.5 mt-1 font-medium">
                    <div>
                      Chữ <span className="mx-1">|</span> Vị trí: <strong>{wm.positionLabel}</strong>
                    </div>
                    <div>
                      Mờ <strong>{wm.opacity}%</strong> <span className="mx-1">|</span> Cỡ{' '}
                      <strong>{wm.size}%</strong>
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="grid grid-cols-3 gap-1 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => handleOpenEdit(wm)}
                    className="py-1 px-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                  >
                    <Edit3 className="w-3 h-3" /> Sửa
                  </button>
                  <button
                    onClick={() => toggleWmStatus(wm.id)}
                    className={`py-1 px-2 rounded-lg border border-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition ${
                      wm.isActive ? 'text-slate-600 hover:bg-slate-50' : 'bg-slate-100 text-slate-400'
                    }`}
                    title={wm.isActive ? 'Tắt watermark' : 'Bật watermark'}
                  >
                    <Power className="w-3 h-3" /> {wm.isActive ? 'Tắt' : 'Bật'}
                  </button>
                  <button
                    onClick={() => handleDeleteWm(wm.id)}
                    className="py-1 px-2 rounded-lg bg-red-600 text-white hover:bg-red-700 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ================= MODAL 1: THÊM WATERMARK (IMAGE 2) ================= */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[840px] w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2 text-primary-600">
                <Droplets className="w-5 h-5" />
                <h3 className="text-base font-bold text-slate-800">
                  {editingWm ? 'Sửa watermark' : 'Thêm watermark'}
                </h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form Body Grid */}
            <form onSubmit={handleSaveWatermark} className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Form Inputs (7 cols) */}
                <div className="lg:col-span-7 space-y-4">
                  {/* Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Tên watermark</label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="vd: Logo shop góc phải"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-primary-500"
                    />
                  </div>

                  {/* Type & Position Grid */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">Loại watermark</label>
                      <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setFormType('text')}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                            formType === 'text'
                              ? 'bg-white text-primary-600 shadow-2xs'
                              : 'text-slate-500'
                          }`}
                        >
                          <span>T Chữ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormType('logo')}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                            formType === 'logo'
                              ? 'bg-white text-primary-600 shadow-2xs'
                              : 'text-slate-500'
                          }`}
                        >
                          <ImageIcon className="w-3.5 h-3.5" /> Logo PNG
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">Vị trí</label>
                      <select
                        value={formPosition}
                        onChange={(e) =>
                          setFormPosition(e.target.value as WatermarkItem['position'])
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none cursor-pointer"
                      >
                        <option value="bottom-right">Góc phải dưới</option>
                        <option value="bottom-left">Góc trái dưới</option>
                        <option value="top-right">Góc phải trên</option>
                        <option value="top-left">Góc trái trên</option>
                        <option value="center">Giữa ảnh</option>
                        <option value="repeat">Lặp toàn ảnh</option>
                      </select>
                    </div>
                  </div>

                  {/* Text Content */}
                  {formType === 'text' && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 block">Nội dung chữ</label>
                      <input
                        type="text"
                        value={formText}
                        onChange={(e) => setFormText(e.target.value)}
                        placeholder="vd: SHOP CỦA BẠN · 0900.000.000"
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-primary-500 font-mono"
                      />
                    </div>
                  )}

                  {/* Color Picker */}
                  <div className="flex items-center gap-3">
                    <label className="text-xs font-bold text-slate-700 block">Màu chữ</label>
                    <input
                      type="color"
                      value={formColor}
                      onChange={(e) => setFormColor(e.target.value)}
                      className="w-8 h-8 rounded-full cursor-pointer border border-slate-200 p-0 overflow-hidden"
                    />
                    <span className="text-xs font-mono text-slate-600 uppercase font-bold">
                      {formColor}
                    </span>
                  </div>

                  {/* Range Sliders */}
                  <div className="grid grid-cols-2 gap-4 pt-1">
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-700">Độ mờ:</span>
                        <span className="text-primary-600">{formOpacity}%</span>
                      </div>
                      <input
                        type="range"
                        min="5"
                        max="100"
                        value={formOpacity}
                        onChange={(e) => setFormOpacity(Number(e.target.value))}
                        className="w-full accent-primary-500 cursor-pointer"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-700">Kích thước:</span>
                        <span className="text-primary-600">{formSize}% bề rộng ảnh</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="90"
                        value={formSize}
                        onChange={(e) => setFormSize(Number(e.target.value))}
                        className="w-full accent-primary-500 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Margin */}
                  <div className="space-y-1 max-w-[200px]">
                    <label className="text-xs font-bold text-slate-700 block">Lề (px)</label>
                    <input
                      type="number"
                      value={formMargin}
                      onChange={(e) => setFormMargin(Number(e.target.value))}
                      className="w-full px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                    />
                  </div>

                  {/* Default Accounts Checklist */}
                  <div className="space-y-2 p-3.5 rounded-2xl border border-slate-200 bg-slate-50/50">
                    <label className="text-xs font-bold text-slate-700 block">
                      🔗 Đặt làm watermark mặc định cho tài khoản
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {accountsList.map((acc) => {
                        const isChecked = formDefaultAccounts.includes(acc.name);
                        return (
                          <label
                            key={acc.id}
                            className="flex items-center gap-2 p-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                if (isChecked) {
                                  setFormDefaultAccounts(
                                    formDefaultAccounts.filter((a) => a !== acc.name),
                                  );
                                } else {
                                  setFormDefaultAccounts([...formDefaultAccounts, acc.name]);
                                }
                              }}
                              className="w-4 h-4 rounded border-slate-300 text-primary-500"
                            />
                            <div
                              className={`w-5 h-5 rounded-full ${acc.color} flex items-center justify-center text-white text-[10px] font-bold`}
                            >
                              {acc.avatar}
                            </div>
                            <span className="truncate">{acc.name}</span>
                          </label>
                        );
                      })}
                    </div>
                    <span className="text-[11px] text-slate-400 block leading-tight">
                      Mỗi TK chỉ có 1 watermark mặc định — tick ở đây sẽ tự gỡ TK khỏi watermark khác. Bỏ tick = TK đó không dùng watermark mặc định.
                    </span>
                  </div>
                </div>

                {/* Right Interactive Live Preview Box (5 cols) */}
                <div className="lg:col-span-5 space-y-2">
                  <span className="text-xs font-bold text-slate-700 block flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-primary-500" /> Xem trước trực tiếp
                  </span>

                  <div className="relative aspect-4/3 bg-slate-800 rounded-2xl border border-slate-300 shadow-inner overflow-hidden flex flex-col justify-between p-4">
                    {renderPreviewWatermark(formPosition, formText, formOpacity, formColor, formSize)}
                  </div>

                  <span className="text-[11px] text-slate-400 text-center block pt-1 font-medium">
                    Nền chỉ để minh họa. Mọi thay đổi sẽ hiện ngay lên đây.
                  </span>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Lưu watermark</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: MẪU WATERMARK THEO NGÀNH (IMAGE 3) ================= */}
      {isTemplateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[860px] w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2 text-primary-600">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <h3 className="text-base font-bold text-slate-800">
                  Mẫu watermark theo ngành —{' '}
                  <span className="text-slate-500 font-normal text-xs">
                    xem trước, thấy mẫu nào ưng bấm "Thêm"
                  </span>
                </h3>
              </div>
              <button
                onClick={() => setIsTemplateModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Template Cards Grid */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {industryTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    {/* Preview Box */}
                    <div className="relative aspect-4/3 bg-slate-800 p-3 overflow-hidden">
                      {renderPreviewWatermark(tpl.position, tpl.text, tpl.opacity, '#ffffff', tpl.size)}
                    </div>

                    <div className="p-3.5 space-y-3">
                      <div>
                        <h4 className="font-bold text-xs text-slate-800">{tpl.name}</h4>
                        <span className="text-[11px] text-slate-400 font-mono block mt-0.5">
                          Chữ: {tpl.text}
                        </span>
                      </div>

                      <button
                        onClick={() => handleAddTemplate(tpl)}
                        className="w-full py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-xs flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" /> Thêm vào kho của tôi
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-slate-100 flex justify-end shrink-0">
              <button
                onClick={() => setIsTemplateModalOpen(false)}
                className="px-5 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
