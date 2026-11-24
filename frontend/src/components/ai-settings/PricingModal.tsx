'use client';

import React, { useState, useEffect } from 'react';
import { X, Calculator, Check } from 'lucide-react';
import { MODEL_PRICING_CATALOG } from './types';

interface PricingModalProps {
  open: boolean;
  onClose: () => void;
  currentModelId: string;
  onApplyModel: (modelId: string) => void;
}

const VND_RATE = 25400;
const PRESETS = [50, 100, 200, 500, 1000, 2000];

export function PricingModal({
  open,
  onClose,
  currentModelId,
  onApplyModel,
}: PricingModalProps) {
  const [forecastModel, setForecastModel] = useState(currentModelId || 'gemini-2.5-flash');
  const [dailyMessages, setDailyMessages] = useState(200);
  const [contextCount, setContextCount] = useState(15);

  useEffect(() => {
    if (open && currentModelId && MODEL_PRICING_CATALOG.some((m) => m.id === currentModelId)) {
      setForecastModel(currentModelId);
    }
  }, [open, currentModelId]);

  if (!open) return null;

  const modelObj = MODEL_PRICING_CATALOG.find((m) => m.id === forecastModel) || MODEL_PRICING_CATALOG[0];
  const avgInputTokens = 200 + contextCount * 70 + 60;
  const avgOutputTokens = 220;
  const dailyCostUsd =
    ((dailyMessages * avgInputTokens) / 1_000_000) * modelObj.inputPer1M +
    ((dailyMessages * avgOutputTokens) / 1_000_000) * modelObj.outputPer1M;
  const monthlyCostUsd = dailyCostUsd * 30;
  const dailyCostVnd = Math.round(dailyCostUsd * VND_RATE);
  const monthlyCostVnd = Math.round(monthlyCostUsd * VND_RATE);
  const savingsPct = Math.max(90, Math.min(99.9, Math.round(((7_500_000 - monthlyCostVnd) / 7_500_000) * 100)));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Bảng giá &amp; Dự toán chi phí AI</h3>
              <span className="text-xs text-slate-500">1 USD ≈ 25.400 VNĐ · Trả trực tiếp cho nhà cung cấp</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-50 flex items-center justify-center cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Compact Model Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2.5 px-4">Model</th>
                  <th className="py-2.5 px-3">Phù hợp</th>
                  <th className="py-2.5 px-3 text-right">Input / 1M</th>
                  <th className="py-2.5 px-3 text-right">Output / 1M</th>
                  <th className="py-2.5 px-3 text-center">Tốc độ</th>
                  <th className="py-2.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {MODEL_PRICING_CATALOG.map((m) => {
                  const isCurrent = currentModelId === m.id;
                  const isEstimator = forecastModel === m.id;
                  return (
                    <tr
                      key={m.id}
                      onClick={() => setForecastModel(m.id)}
                      className={`cursor-pointer transition ${
                        isEstimator ? 'bg-primary-50/40' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{m.name}</span>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${m.tagTone}`}>
                            {m.tag}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">{m.provider}</span>
                      </td>
                      <td className="py-3 px-3 text-slate-600">{m.bestFor}</td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-slate-800">
                        ${m.inputPer1M}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-slate-800">
                        ${m.outputPer1M}
                      </td>
                      <td className="py-3 px-3 text-center font-semibold text-blue-600">{m.latency}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onApplyModel(m.id);
                            onClose();
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1 ${
                            isCurrent
                              ? 'bg-slate-100 text-slate-500'
                              : 'bg-primary-500 hover:bg-primary-600 text-white'
                          }`}
                        >
                          {isCurrent ? (
                            <>
                              <Check className="w-3 h-3" /> Đang dùng
                            </>
                          ) : (
                            'Chọn'
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 30-day Estimator */}
          <div className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200 space-y-5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="text-sm font-bold text-slate-900">Ước tính chi phí 30 ngày</span>
              <select
                value={forecastModel}
                onChange={(e) => setForecastModel(e.target.value)}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 outline-none focus:border-primary-500"
              >
                {MODEL_PRICING_CATALOG.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.provider})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Tin nhắn khách / ngày</span>
                  <span className="font-bold text-primary-600">{dailyMessages.toLocaleString('vi-VN')} tin</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={2000}
                  step={10}
                  value={dailyMessages}
                  onChange={(e) => setDailyMessages(Number(e.target.value))}
                  className="w-full accent-primary-500 cursor-pointer"
                />
                <div className="flex items-center gap-1.5 flex-wrap">
                  {PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setDailyMessages(p)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition ${
                        dailyMessages === p
                          ? 'bg-primary-500 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">Ngữ cảnh lịch sử</span>
                  <span className="font-bold text-slate-800">{contextCount} tin gần nhất</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={30}
                  step={5}
                  value={contextCount}
                  onChange={(e) => setContextCount(Number(e.target.value))}
                  className="w-full accent-primary-500 cursor-pointer"
                />
                <span className="text-xs text-slate-500 block">
                  {(dailyMessages * 30).toLocaleString('vi-VN')} lượt trả lời / tháng
                </span>
              </div>
            </div>

            {/* 3 Clean Result Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-500 block">Mỗi ngày</span>
                <div className="text-lg font-bold text-slate-900 mt-0.5">
                  {dailyCostVnd.toLocaleString('vi-VN')}đ
                </div>
                <span className="text-[11px] text-slate-400">≈ ${dailyCostUsd.toFixed(4)}</span>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-[11px] font-semibold text-emerald-700 block">Dự kiến 30 ngày</span>
                <div className="text-xl font-extrabold text-emerald-700 mt-0.5">
                  {monthlyCostVnd.toLocaleString('vi-VN')}đ
                </div>
                <span className="text-[11px] font-medium text-emerald-600">≈ ${monthlyCostUsd.toFixed(2)} USD</span>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-slate-200">
                <span className="text-[11px] font-semibold text-slate-500 block">So với 1 nhân sự trực</span>
                <div className="text-lg font-bold text-indigo-700 mt-0.5">Tiết kiệm ~{savingsPct}%</div>
                <span className="text-[11px] text-slate-400">Mốc lương ~7.500.000đ</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={() => {
              onApplyModel(modelObj.id);
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" />
            Áp dụng {modelObj.name}
          </button>
        </div>
      </div>
    </div>
  );
}
