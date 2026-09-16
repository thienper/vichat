'use client';

import React, { useState, useRef } from 'react';
import {
  Upload,
  Trash2,
  Loader2,
  ExternalLink,
  CheckCircle2,
  Link as LinkIcon,
  Cloud,
  FileImage,
} from 'lucide-react';
import { AdminApiService } from '@/services/admin-api.service';
import toast from 'react-hot-toast';

interface BannerImageUploaderProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  accentColor?: 'emerald' | 'purple' | 'indigo' | 'blue';
  helperText?: string;
}

export default function BannerImageUploader({
  label,
  value,
  onChange,
  placeholder = 'https://images.unsplash.com/... hoặc tải ảnh lên',
  accentColor = 'emerald',
  helperText,
}: BannerImageUploaderProps) {
  const [mode, setMode] = useState<'upload' | 'url'>('upload');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isR2Image =
    value &&
    (value.includes('banners/') ||
      value.includes('.r2.dev') ||
      value.includes('.r2.cloudflarestorage.com'));

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];

    // Validate size (< 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Kích thước ảnh tối đa là 10MB');
      return;
    }

    try {
      setIsUploading(true);
      const res = await AdminApiService.uploadBannerImage(file);
      onChange(res.url);
      toast.success('Đã tải ảnh lên Cloudflare R2 thành công!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Tải ảnh lên R2 thất bại';
      toast.error(msg);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeleteImage = async () => {
    if (!value) return;

    if (isR2Image) {
      try {
        setIsDeleting(true);
        await AdminApiService.deleteUploadedImage(value);
        toast.success('Đã xóa file ảnh khỏi Cloudflare R2!');
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Xóa ảnh R2 thất bại';
        toast.error(msg);
      } finally {
        setIsDeleting(false);
      }
    }

    onChange('');
  };

  const accentClasses = {
    emerald: {
      border: 'focus:border-emerald-500 border-emerald-200 dark:border-emerald-800/60',
      activeTab: 'bg-emerald-600 text-white',
      badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      btn: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    },
    purple: {
      border: 'focus:border-purple-500 border-purple-200 dark:border-purple-800/60',
      activeTab: 'bg-purple-600 text-white',
      badge: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-800',
      btn: 'bg-purple-600 hover:bg-purple-700 text-white',
    },
    indigo: {
      border: 'focus:border-indigo-500 border-indigo-200 dark:border-indigo-800/60',
      activeTab: 'bg-indigo-600 text-white',
      badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
      btn: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    },
    blue: {
      border: 'focus:border-blue-500 border-blue-200 dark:border-blue-800/60',
      activeTab: 'bg-blue-600 text-white',
      badge: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800',
      btn: 'bg-blue-600 hover:bg-blue-700 text-white',
    },
  }[accentColor];

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
          {label}
        </label>

        {/* Toggle Mode: Upload vs Direct URL */}
        <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`px-2.5 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 ${
              mode === 'upload'
                ? accentClasses.activeTab
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Upload className="w-3 h-3" />
            <span>Tải ảnh (R2)</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('url')}
            className={`px-2.5 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 ${
              mode === 'url'
                ? accentClasses.activeTab
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <LinkIcon className="w-3 h-3" />
            <span>Nhập URL</span>
          </button>
        </div>
      </div>

      {/* Mode 1: File Upload */}
      {mode === 'upload' ? (
        <div className="space-y-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFileChange}
            className="hidden"
          />

          {!value ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                  const input = fileInputRef.current;
                  if (input) {
                    input.files = e.dataTransfer.files;
                    handleFileChange({ target: input } as unknown as React.ChangeEvent<HTMLInputElement>);
                  }
                }
              }}
              className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-2xl p-5 text-center cursor-pointer transition-all bg-white/60 dark:bg-slate-900/60 hover:bg-emerald-50/20 dark:hover:bg-emerald-950/20 group"
            >
              {isUploading ? (
                <div className="py-2 flex flex-col items-center justify-center space-y-2">
                  <Loader2 className="w-6 h-6 text-emerald-600 animate-spin" />
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Đang tải ảnh lên Cloudflare R2...
                  </span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="w-10 h-10 mx-auto rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center transition-transform group-hover:scale-110">
                    <Cloud className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      Bấm để chọn ảnh từ máy tính hoặc kéo thả vào đây
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                      Hỗ trợ PNG, JPG, WebP, GIF (Tối đa 10MB) — Lưu trữ an toàn trên Cloudflare R2
                    </span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-3">
              <div className="flex items-center gap-3">
                {/* Thumbnail Preview */}
                <div className="w-16 h-16 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-950 shrink-0 relative group">
                  <img
                    src={value}
                    alt="Preview"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>

                {/* Details & Actions */}
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    {isR2Image ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        <Cloud className="w-3 h-3" /> Cloudflare R2
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <FileImage className="w-3 h-3" /> External URL
                      </span>
                    )}
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-0.5">
                      <CheckCircle2 className="w-3 h-3" /> Đã kết nối
                    </span>
                  </div>

                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate" title={value}>
                    {value}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={value}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                    title="Mở ảnh gốc trong tab mới"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading || isDeleting}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                    title="Thay thế bằng ảnh khác"
                  >
                    Thay ảnh
                  </button>

                  <button
                    type="button"
                    onClick={handleDeleteImage}
                    disabled={isUploading || isDeleting}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 dark:text-rose-400 transition cursor-pointer flex items-center gap-1"
                    title={isR2Image ? 'Xóa file ảnh khỏi Cloudflare R2' : 'Xóa đường dẫn ảnh'}
                  >
                    {isDeleting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    <span>{isR2Image ? 'Xóa trên R2' : 'Xóa'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Mode 2: Direct URL Input */
        <div className="space-y-2">
          <div className="relative">
            <input
              type="url"
              placeholder={placeholder}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className={`w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs outline-none font-mono ${accentClasses.border}`}
            />
            {value && (
              <button
                type="button"
                onClick={handleDeleteImage}
                disabled={isDeleting}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-600 transition p-1 cursor-pointer"
                title={isR2Image ? 'Xóa file trên R2' : 'Làm trống'}
              >
                {isDeleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
          {value && isR2Image && (
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                <Cloud className="w-3 h-3" /> Ảnh đang lưu trữ trên Cloudflare R2
              </span>
              <button
                type="button"
                onClick={handleDeleteImage}
                className="text-rose-600 hover:underline font-semibold cursor-pointer"
              >
                Bấm để xóa file R2
              </button>
            </div>
          )}
        </div>
      )}

      {helperText && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {helperText}
        </p>
      )}
    </div>
  );
}
