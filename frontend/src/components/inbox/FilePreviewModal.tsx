'use client';

import React, { useState } from 'react';
import { X, Download, ExternalLink, FileText, Code, Eye, FileSpreadsheet } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface FilePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileUrl: string;
  fileName: string;
  fileExt: string;
}

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({
  isOpen,
  onClose,
  fileUrl,
  fileName,
  fileExt,
}) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');

  if (!isOpen) return null;

  const ext = fileExt.toLowerCase();
  const isPdf = ext === 'pdf';
  const isHtml = ext === 'html' || ext === 'htm';
  const isTxt = ext === 'txt' || ext === 'csv' || ext === 'json' || ext === 'log';
  const isOffice = ['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'].includes(ext);

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = fileUrl;
    a.download = fileName;
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast.success(`Đang tải file ${fileName}...`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden border border-slate-200 dark:border-slate-800">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-lg bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 shrink-0">
              {isOffice ? (
                <FileSpreadsheet className="w-5 h-5" />
              ) : isHtml ? (
                <Code className="w-5 h-5" />
              ) : (
                <FileText className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate" title={fileName}>
                {fileName}
              </h3>
              <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">
                Định dạng: {ext}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isHtml && (
              <div className="flex bg-slate-200 dark:bg-slate-800 p-0.5 rounded-lg text-xs font-medium">
                <button
                  onClick={() => setActiveTab('preview')}
                  className={`px-2.5 py-1 rounded-md transition ${
                    activeTab === 'preview'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 inline mr-1" />
                  Hiển thị
                </button>
                <button
                  onClick={() => setActiveTab('code')}
                  className={`px-2.5 py-1 rounded-md transition ${
                    activeTab === 'code'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  <Code className="w-3.5 h-3.5 inline mr-1" />
                  Mã nguồn
                </button>
              </div>
            )}

            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
            >
              <Download className="w-3.5 h-3.5" />
              Tải về
            </button>

            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition"
              title="Mở tab mới"
            >
              <ExternalLink className="w-4 h-4" />
            </a>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 bg-slate-100 dark:bg-slate-950 relative overflow-hidden flex items-center justify-center">
          {isPdf ? (
            <iframe src={fileUrl} className="w-full h-full border-0" title={fileName} />
          ) : isHtml ? (
            activeTab === 'preview' ? (
              <iframe
                src={fileUrl}
                className="w-full h-full border-0 bg-white"
                sandbox="allow-scripts allow-same-origin"
                title={fileName}
              />
            ) : (
              <iframe src={fileUrl} className="w-full h-full border-0 bg-slate-900 text-white" title={fileName} />
            )
          ) : isOffice ? (
            <iframe
              src={`https://docs.google.com/viewer?url=${encodeURIComponent(fileUrl)}&embedded=true`}
              className="w-full h-full border-0"
              title={fileName}
            />
          ) : isTxt ? (
            <iframe src={fileUrl} className="w-full h-full border-0 bg-white p-4 font-mono text-xs" title={fileName} />
          ) : (
            <div className="text-center p-8 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 max-w-sm">
              <FileText className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-1">
                Không thể xem trực tiếp định dạng này
              </p>
              <p className="text-xs text-slate-400 mb-4">
                Vui lòng tải file về máy tính để mở bằng phần mềm tương ứng.
              </p>
              <button
                onClick={handleDownload}
                className="w-full py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold rounded-xl transition shadow-xs"
              >
                Tải xuống file ({ext.toUpperCase()})
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
