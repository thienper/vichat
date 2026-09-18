'use client';

import React, { useState } from 'react';
import { Download, Eye, FileText, FileSpreadsheet, Code, Archive, File } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { FilePreviewModal } from './FilePreviewModal';

interface FileMessageBubbleProps {
  mediaUrl: string;
  content?: string | null;
  metadata?: Record<string, any> | null;
  isOutbound: boolean;
}

export const FileMessageBubble: React.FC<FileMessageBubbleProps> = ({
  mediaUrl,
  content,
  metadata,
  isOutbound,
}) => {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const rawUrl = mediaUrl?.split('?')[0].split('#')[0] || '';
  const rawFileName = metadata?.fileName || (content && content.length < 100 && !content.includes('\n') ? content : '') || rawUrl.split('/').pop() || 'Tài liệu';
  let fileName = rawFileName;
  try { fileName = decodeURIComponent(rawFileName); } catch {}
  const rawExt = metadata?.fileExt || (fileName.includes('.') ? fileName.split('.').pop() : '') || 'file';
  const fileExt = (rawExt && rawExt.length <= 5 && /^[a-zA-Z0-9]+$/.test(rawExt) ? rawExt : 'file').toLowerCase();
  const rawSize = metadata?.fileSize || 0;

  const formatFileSize = (bytes: number) => {
    if (!bytes || bytes <= 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (ext: string) => {
    if (['doc', 'docx', 'pdf', 'txt', 'rtf'].includes(ext)) {
      return { icon: FileText, bg: 'bg-blue-500 text-white', label: 'Tài liệu' };
    }
    if (['xls', 'xlsx', 'csv'].includes(ext)) {
      return { icon: FileSpreadsheet, bg: 'bg-emerald-600 text-white', label: 'Bảng tính' };
    }
    if (['html', 'htm', 'json', 'xml', 'js', 'ts'].includes(ext)) {
      return { icon: Code, bg: 'bg-purple-600 text-white', label: 'Code/HTML' };
    }
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
      return { icon: Archive, bg: 'bg-amber-600 text-white', label: 'Nén' };
    }
    return { icon: File, bg: 'bg-slate-600 text-white', label: ext.toUpperCase() };
  };

  const config = getFileIcon(fileExt);
  const IconComp = config.icon;

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    const a = document.createElement('a');
    a.href = mediaUrl;
    a.download = fileName;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast.success(`Đang tải file ${fileName}...`);
  };

  return (
    <>
      <div
        className={`p-3 rounded-2xl border shadow-2xs max-w-xs transition ${
          isOutbound
            ? 'bg-primary-600 border-primary-500 text-white rounded-br-xs'
            : 'bg-white border-slate-200/90 text-slate-800 rounded-bl-xs'
        }`}
      >
        <div className="flex items-start gap-3">
          <div className={`p-2.5 rounded-xl shrink-0 ${config.bg} shadow-2xs`}>
            <IconComp className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold truncate leading-snug" title={fileName}>
              {fileName}
            </h4>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded uppercase ${
                isOutbound ? 'bg-primary-700/60 text-primary-100' : 'bg-slate-100 text-slate-500'
              }`}>
                {fileExt}
              </span>
              {rawSize > 0 && (
                <span className={`text-[10px] ${isOutbound ? 'text-primary-200' : 'text-slate-400'}`}>
                  {formatFileSize(rawSize)}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Bar */}
        <div className={`flex items-center justify-end gap-1.5 mt-2.5 pt-2 border-t ${
          isOutbound ? 'border-primary-500/50' : 'border-slate-100'
        }`}>
          <button
            onClick={() => setIsPreviewOpen(true)}
            className={`flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
              isOutbound
                ? 'bg-white/15 hover:bg-white/25 text-white'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <Eye className="w-3 h-3" /> Xem trực tiếp
          </button>

          <button
            onClick={handleDownload}
            className={`flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
              isOutbound
                ? 'bg-white text-primary-700 hover:bg-primary-50'
                : 'bg-primary-600 hover:bg-primary-700 text-white'
            }`}
          >
            <Download className="w-3 h-3" /> Tải về
          </button>
        </div>
      </div>

      <FilePreviewModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        fileUrl={mediaUrl}
        fileName={fileName}
        fileExt={fileExt}
      />
    </>
  );
};
