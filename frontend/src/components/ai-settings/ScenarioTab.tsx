'use client';

import React, { useState } from 'react';
import { Plus, Trash2, ShieldAlert, X, Check } from 'lucide-react';
import type { ScenarioItem } from '@/services/ai.service';
import type { ChannelItem } from '@/services/channel.service';
import type { Tag } from '@/types/tag';
import { HelpTip } from './types';

const PIPELINE_STAGE_OPTIONS = [
  { value: 'new', label: 'Khách mới' },
  { value: 'contacted', label: 'Đã liên hệ' },
  { value: 'interested', label: 'Quan tâm' },
  { value: 'quoted', label: 'Đã báo giá' },
  { value: 'closed', label: 'Đã chốt' },
  { value: 'lost', label: 'Mất' },
];

interface ScenarioTabProps {
  scenarios: ScenarioItem[];
  channels: ChannelItem[];
  shopTags: Tag[];
  excludedTags: number[];
  setExcludedTags: (tags: number[]) => void;
  excludedStages: string[];
  setExcludedStages: (stages: string[]) => void;
  onAddScenario: (data: {
    name: string;
    keywords: string;
    answer: string;
    channelId: string;
    priority: number;
  }) => Promise<boolean>;
  onDeleteScenario: (id: string) => void;
}

export function ScenarioTab({
  scenarios,
  channels,
  shopTags,
  excludedTags,
  setExcludedTags,
  excludedStages,
  setExcludedStages,
  onAddScenario,
  onDeleteScenario,
}: ScenarioTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [keywords, setKeywords] = useState('');
  const [answer, setAnswer] = useState('');
  const [channelId, setChannelId] = useState('all');
  const [priority, setPriority] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answer.trim()) return;
    setSubmitting(true);
    try {
      const ok = await onAddScenario({ name, keywords, answer, channelId, priority });
      if (ok) {
        setName('');
        setKeywords('');
        setAnswer('');
        setChannelId('all');
        setPriority(0);
        setModalOpen(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const getChannelName = (id?: string) => {
    if (!id) return 'Mọi kênh';
    return channels.find((c) => c.id === id)?.name || 'Kênh';
  };

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-150">
      {/* 1. Danh sách kịch bản */}
      <section className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              Kịch bản trả lời mẫu
              <span className="ml-1.5 text-xs font-semibold text-slate-400">({scenarios.length})</span>
            </h3>
            <HelpTip text="Khi khách hỏi chứa từ khóa kích hoạt, AI ưu tiên bám sát câu trả lời chuẩn (STK, địa chỉ, bảo hành...)." />
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="h-9 px-3.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm kịch bản
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-500 font-semibold">
                <th className="py-2.5 px-5">Tên kịch bản</th>
                <th className="py-2.5 px-3">Từ khóa</th>
                <th className="py-2.5 px-3">Câu trả lời</th>
                <th className="py-2.5 px-3">Kênh</th>
                <th className="py-2.5 px-3 text-center">Ưu tiên</th>
                <th className="py-2.5 px-5 text-right">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scenarios.length > 0 ? (
                scenarios.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-5 font-semibold text-slate-900 whitespace-nowrap">{s.name}</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1 flex-wrap max-w-[320px]">
                        {(s.keywords || []).map((kw, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md bg-primary-50 text-primary-700 font-medium text-[11px]"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-600 max-w-[460px] truncate" title={s.answer}>
                      {s.answer}
                    </td>
                    <td className="py-3 px-3 text-slate-500 whitespace-nowrap">{getChannelName(s.channelId)}</td>
                    <td className="py-3 px-3 text-center font-semibold text-slate-700">{s.priority}</td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteScenario(s.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer transition"
                        title="Xóa kịch bản"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-slate-400">
                    Chưa có kịch bản nào. Bấm &quot;Thêm kịch bản&quot; để tạo câu trả lời cố định cho từ khóa quan trọng.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Loại trừ theo nhãn */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
            <h3 className="text-sm font-bold text-slate-900">Chặn AI theo nhãn khách hàng</h3>
            <HelpTip text="Khách đang gắn bất kỳ nhãn nào được chọn bên dưới sẽ không bị AI tự động trả lời. Nhớ bấm Lưu cài đặt sau khi chọn." />
          </div>
          {excludedTags.length > 0 && (
            <span className="text-xs font-semibold text-red-600">Đang chặn {excludedTags.length} nhãn</span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {shopTags.length > 0 ? (
            shopTags.map((tg) => {
              const checked = excludedTags.includes(tg.id);
              return (
                <button
                  key={tg.id}
                  type="button"
                  onClick={() =>
                    setExcludedTags(
                      checked ? excludedTags.filter((t) => t !== tg.id) : [...excludedTags, tg.id],
                    )
                  }
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition flex items-center gap-1.5 ${
                    checked
                      ? 'bg-red-500 text-white border-red-500'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: checked ? '#ffffff' : tg.color || '#3B82F6' }}
                  />
                  <span>{tg.name}</span>
                  {checked && <X className="w-3 h-3" />}
                </button>
              );
            })
          ) : (
            <span className="text-xs text-slate-400">Chưa có nhãn nào trong shop.</span>
          )}
        </div>
      </section>

      {/* 3. Loại trừ theo giai đoạn phễu */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
            <h3 className="text-sm font-bold text-slate-900">Chặn AI theo giai đoạn phễu bán hàng</h3>
            <HelpTip text="Khách đang ở giai đoạn được chọn sẽ không bị AI tự động trả lời (ví dụ khách đã chốt đơn). Nhớ bấm Lưu cài đặt sau khi chọn." />
          </div>
          {excludedStages.length > 0 && (
            <span className="text-xs font-semibold text-red-600">Đang chặn {excludedStages.length} giai đoạn</span>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {PIPELINE_STAGE_OPTIONS.map((st) => {
            const checked = excludedStages.includes(st.value);
            return (
              <button
                key={st.value}
                type="button"
                onClick={() =>
                  setExcludedStages(
                    checked ? excludedStages.filter((s) => s !== st.value) : [...excludedStages, st.value],
                  )
                }
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition flex items-center gap-1.5 ${
                  checked
                    ? 'bg-red-500 text-white border-red-500'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>{st.label}</span>
                {checked && <X className="w-3 h-3" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Modal: Thêm kịch bản */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Thêm kịch bản trả lời mẫu</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-lg border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Tên kịch bản <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="VD: STK đặt cọc, Địa chỉ shop"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-primary-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">Từ khóa (cách nhau dấu phẩy)</label>
                  <input
                    type="text"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="stk, chuyển khoản, đặt cọc"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-primary-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">Áp dụng kênh</label>
                  <select
                    value={channelId}
                    onChange={(e) => setChannelId(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 outline-none focus:border-primary-500"
                  >
                    <option value="all">Mọi kênh</option>
                    {channels.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 block">Độ ưu tiên</label>
                  <input
                    type="number"
                    value={priority}
                    onChange={(e) => setPriority(Number(e.target.value))}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-primary-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  Nội dung trả lời chuẩn <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  spellCheck={false}
                  autoCorrect="off"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Dạ STK bên em là MB Bank: 9999999999..."
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs leading-relaxed outline-none focus:border-primary-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  {submitting ? 'Đang thêm...' : 'Thêm kịch bản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
