'use client';

import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Play,
  CheckCircle2,
  AlertTriangle,
  Calculator,
  ChevronDown,
  Sparkles,
  UserCheck,
  Zap,
  Shield,
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { AiProviderId, PROVIDER_META, HelpTip } from './types';

interface ConfigTabProps {
  provider: AiProviderId;
  setProvider: (p: AiProviderId) => void;
  apiKeys: Record<AiProviderId, string>;
  setApiKeys: React.Dispatch<React.SetStateAction<Record<AiProviderId, string>>>;
  selectedModels: Record<AiProviderId, string>;
  setSelectedModels: React.Dispatch<React.SetStateAction<Record<AiProviderId, string>>>;
  testResult: { loading: boolean; success?: boolean; latencyMs?: number; error?: string } | null;
  onTestApiKey: () => void;
  autoReplyLevel: 'L1' | 'L2';
  setAutoReplyLevel: (level: 'L1' | 'L2') => void;
  contextCount: number;
  setContextCount: (v: number) => void;
  handoverOnComplaint: boolean;
  setHandoverOnComplaint: (v: boolean) => void;
  typingDelayMin: number;
  setTypingDelayMin: (v: number) => void;
  typingDelayMax: number;
  setTypingDelayMax: (v: number) => void;
  messageDebounceSeconds: number;
  setMessageDebounceSeconds: (v: number) => void;
  aiCooldownSeconds: number;
  setAiCooldownSeconds: (v: number) => void;
  aiMaxPerHourPerChannel: number;
  setAiMaxPerHourPerChannel: (v: number) => void;
  aiMaxPerDayPerTenant: number;
  setAiMaxPerDayPerTenant: (v: number) => void;
  onOpenPricing: () => void;
}

const PROVIDERS: AiProviderId[] = ['gemini', 'openai', 'claude', 'deepseek'];

export function ConfigTab({
  provider,
  setProvider,
  apiKeys,
  setApiKeys,
  selectedModels,
  setSelectedModels,
  testResult,
  onTestApiKey,
  autoReplyLevel,
  setAutoReplyLevel,
  contextCount,
  setContextCount,
  handoverOnComplaint,
  setHandoverOnComplaint,
  typingDelayMin,
  setTypingDelayMin,
  typingDelayMax,
  setTypingDelayMax,
  messageDebounceSeconds,
  setMessageDebounceSeconds,
  aiCooldownSeconds,
  setAiCooldownSeconds,
  aiMaxPerHourPerChannel,
  setAiMaxPerHourPerChannel,
  aiMaxPerDayPerTenant,
  setAiMaxPerDayPerTenant,
  onOpenPricing,
}: ConfigTabProps) {
  const [showApiKey, setShowApiKey] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const meta = PROVIDER_META[provider];

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-150">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* 1. Kết nối Mô hình AI */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900">Kết nối mô hình AI</h3>
            <HelpTip text="API Key được mã hóa AES-256-GCM trước khi lưu. Bạn chỉ cần cấu hình 1 nhà cung cấp chính." />
          </div>
          <button
            type="button"
            onClick={onOpenPricing}
            className="text-xs font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1.5 cursor-pointer transition"
          >
            <Calculator className="w-3.5 h-3.5" />
            So sánh giá &amp; Dự toán chi phí
          </button>
        </div>

        {/* 4 Compact Provider Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {PROVIDERS.map((id) => {
            const p = PROVIDER_META[id];
            const active = provider === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setProvider(id)}
                className={`px-3.5 py-3 rounded-xl border text-left transition cursor-pointer flex flex-col gap-1 ${
                  active
                    ? 'border-primary-500 bg-primary-50/60 ring-1 ring-primary-500/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <span className={`text-xs font-bold ${active ? 'text-primary-700' : 'text-slate-800'}`}>
                  {p.label}
                </span>
                <span className="text-[11px] text-slate-500">{p.shortTag}</span>
              </button>
            );
          })}
        </div>

        {/* API Key + Model in Clean Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-1">
          <div className="md:col-span-7 space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              API Key ({meta.label})
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  name="ai-provider-api-key"
                  autoComplete="off"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  spellCheck={false}
                  style={showApiKey ? undefined : ({ WebkitTextSecurity: 'disc' } as React.CSSProperties)}
                  value={apiKeys[provider]}
                  onChange={(e) => setApiKeys({ ...apiKeys, [provider]: e.target.value })}
                  placeholder={meta.placeholder}
                  className="w-full h-10 px-3.5 pr-9 rounded-xl border border-slate-200 font-mono text-xs outline-none bg-white text-slate-800 focus:border-primary-500 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  title={showApiKey ? 'Ẩn key' : 'Hiện key'}
                >
                  {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <button
                type="button"
                onClick={onTestApiKey}
                disabled={testResult?.loading}
                className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer flex items-center gap-1.5 shrink-0 transition disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 text-primary-500" />
                {testResult?.loading ? 'Đang thử...' : 'Kiểm tra'}
              </button>
            </div>

            {testResult && !testResult.loading && (
              <div
                className={`text-xs font-medium flex items-center gap-1.5 pt-0.5 ${
                  testResult.success ? 'text-emerald-600' : 'text-red-600'
                }`}
              >
                {testResult.success ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    Kết nối thành công ({testResult.latencyMs}ms)
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{testResult.error || 'API Key không hợp lệ'}</span>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="md:col-span-5 space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">Phiên bản Model</label>
            <select
              value={selectedModels[provider]}
              onChange={(e) => setSelectedModels({ ...selectedModels, [provider]: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 outline-none focus:border-primary-500 transition"
            >
              {meta.models.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

        {/* 2. Chế độ phản hồi */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 flex flex-col justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold text-slate-900">Chế độ phản hồi</h3>
          <HelpTip text="Bạn vẫn có thể bật hoặc tắt AI riêng cho từng hội thoại ngay trong Hộp thư." />
        </div>

        {/* 2 Visual Mode Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setAutoReplyLevel('L1')}
            className={`p-4 rounded-xl border text-left transition cursor-pointer flex items-start gap-3 ${
              autoReplyLevel === 'L1'
                ? 'border-primary-500 bg-primary-50/50 ring-1 ring-primary-500/20'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                autoReplyLevel === 'L1' ? 'bg-primary-500 text-white' : 'bg-slate-100 text-slate-500'
              }`}
            >
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">L1 · Gợi ý cho nhân viên</div>
              <div className="text-xs text-slate-500 mt-0.5">AI soạn sẵn, nhân viên duyệt gửi</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setAutoReplyLevel('L2')}
            className={`p-4 rounded-xl border text-left transition cursor-pointer flex items-start gap-3 ${
              autoReplyLevel === 'L2'
                ? 'border-primary-500 bg-primary-50/50 ring-1 ring-primary-500/20'
                : 'border-slate-200 bg-white hover:bg-slate-50'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                autoReplyLevel === 'L2' ? 'bg-primary-500 text-white' : 'bg-slate-100 text-slate-500'
              }`}
            >
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">L2 · Tự động 24/7</div>
              <div className="text-xs text-slate-500 mt-0.5">AI tự trả lời khách ngay lập tức</div>
            </div>
          </button>
        </div>

        {/* Handover + Context Count */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/70 border border-slate-100">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-primary-500 shrink-0" />
              <span className="text-xs font-semibold text-slate-800 truncate">Tự chuyển nhân viên khi khiếu nại</span>
              <HelpTip text="Khi khách phàn nàn hoặc muốn gặp người thật, AI sẽ tự tạm dừng và báo nhân viên." />
            </div>
            <Switch checked={handoverOnComplaint} onCheckedChange={setHandoverOnComplaint} />
          </div>

          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/70 border border-slate-100">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-800">Ngữ cảnh đọc</span>
              <HelpTip text="Số tin nhắn gần nhất AI đọc để hiểu mạch trò chuyện (5–50 tin)." />
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                value={contextCount}
                onChange={(e) => setContextCount(Number(e.target.value))}
                min={5}
                max={50}
                className="w-16 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-center text-slate-800 outline-none focus:border-primary-500"
              />
              <span className="text-xs text-slate-500">tin</span>
            </div>
          </div>
        </div>
        </section>
      </div>

      {/* 3. Nâng cao: Tốc độ & Chống spam (Thu gọn mặc định) */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Shield className="w-4 h-4 text-slate-500 shrink-0" />
            <div className="min-w-0">
              <span className="text-sm font-bold text-slate-900 block">Nâng cao · Tốc độ &amp; Chống spam</span>
              {!showAdvanced && (
                <span className="text-xs text-slate-500 block truncate mt-0.5">
                  Trễ {typingDelayMax <= typingDelayMin ? `${typingDelayMax}s` : `${typingDelayMin}–${typingDelayMax}s`} · Gom tin {messageDebounceSeconds}s · Giãn cách {aiCooldownSeconds}s · {aiMaxPerHourPerChannel} tin/giờ · {aiMaxPerDayPerTenant} tin/ngày
                </span>
              )}
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${showAdvanced ? 'rotate-180' : ''}`}
          />
        </button>

        {showAdvanced && (
          <div className="px-5 sm:px-6 pb-6 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  Độ trễ giả lập gõ
                  <HelpTip text="Tạo khoảng nghỉ tự nhiên trước khi gửi để tránh bị nghi ngờ bot." />
                </label>
                <span className="text-xs font-bold text-primary-600">
                  {typingDelayMax <= typingDelayMin ? `${typingDelayMax}s` : `${typingDelayMin}–${typingDelayMax}s`}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={typingDelayMax}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setTypingDelayMax(v);
                  if (typingDelayMin > v) setTypingDelayMin(v);
                }}
                className="w-full accent-primary-500 cursor-pointer"
              />
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Tối thiểu</span>
                <span className="font-semibold">{typingDelayMin}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={typingDelayMax}
                value={Math.min(typingDelayMin, typingDelayMax)}
                onChange={(e) => setTypingDelayMin(Number(e.target.value))}
                className="w-full accent-primary-500 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  Gom tin nhắn đứt đoạn
                  <HelpTip text="Chờ N giây khi khách nhắn nhiều câu liên tiếp rồi gộp trả lời 1 lần." />
                </label>
                <span className="text-xs font-bold text-primary-600">{messageDebounceSeconds}s</span>
              </div>
              <input
                type="range"
                min={1}
                max={15}
                value={messageDebounceSeconds}
                onChange={(e) => setMessageDebounceSeconds(Number(e.target.value))}
                className="w-full accent-primary-500 cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  Giãn cách giữa 2 lượt trả lời
                  <HelpTip text="Thời gian tối thiểu giữa 2 tin AI trong cùng một hội thoại." />
                </label>
                <span className="text-xs font-bold text-primary-600">{aiCooldownSeconds}s</span>
              </div>
              <input
                type="range"
                min={5}
                max={120}
                step={5}
                value={aiCooldownSeconds}
                onChange={(e) => setAiCooldownSeconds(Number(e.target.value))}
                className="w-full accent-primary-500 cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                  Tin/giờ mỗi kênh
                  <HelpTip text="Khuyến nghị 20–50 tin/giờ để bảo vệ tài khoản Zalo/Facebook." />
                </label>
                <input
                  type="number"
                  min={5}
                  max={300}
                  value={aiMaxPerHourPerChannel}
                  onChange={(e) => setAiMaxPerHourPerChannel(Number(e.target.value))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 outline-none focus:border-primary-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                  Tin/ngày toàn shop
                  <HelpTip text="Hạn mức tổng giúp kiểm soát chi phí API mỗi ngày." />
                </label>
                <input
                  type="number"
                  min={10}
                  max={5000}
                  value={aiMaxPerDayPerTenant}
                  onChange={(e) => setAiMaxPerDayPerTenant(Number(e.target.value))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 outline-none focus:border-primary-500"
                />
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
