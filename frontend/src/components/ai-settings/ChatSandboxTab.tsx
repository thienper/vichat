'use client';

import React, { useState } from 'react';
import { Bot, Send, RefreshCw, Terminal, Sparkles } from 'lucide-react';
import type { SandboxChatResponse } from '@/services/ai.service';
import type { ChannelItem } from '@/services/channel.service';
import type { AiProviderId, ChatMessage } from './types';

interface ChatSandboxTabProps {
  provider: AiProviderId;
  model: string;
  channels: ChannelItem[];
  simulatedChannelId: string;
  setSimulatedChannelId: (id: string) => void;
  chatMessages: ChatMessage[];
  onResetChat: () => void;
  inputMessage: string;
  setInputMessage: (v: string) => void;
  simulating: boolean;
  lastDebugInfo: SandboxChatResponse | null;
  onSend: (textOverride?: string) => void;
}

const SAMPLE_PROMPTS = [
  'Tư vấn cho mình sản phẩm nổi bật',
  'Chính sách bảo hành thế nào?',
  'Cho mình xin STK đặt cọc',
];

export function ChatSandboxTab({
  provider,
  model,
  channels,
  simulatedChannelId,
  setSimulatedChannelId,
  chatMessages,
  onResetChat,
  inputMessage,
  setInputMessage,
  simulating,
  lastDebugInfo,
  onSend,
}: ChatSandboxTabProps) {
  const [showInspector, setShowInspector] = useState(false);

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start animate-in fade-in duration-150">
      {/* Main Chat Pane */}
      <div
        className={`bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs flex flex-col h-[calc(100vh-235px)] min-h-[520px] ${
          showInspector ? 'lg:col-span-8' : 'lg:col-span-12'
        }`}
      >
        {/* Compact Toolbar */}
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap bg-slate-50/50">
          <div className="flex items-center gap-2.5 flex-wrap text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-primary-50 text-primary-700 font-semibold font-mono border border-primary-100">
              {model}
            </span>
            {channels.length > 0 && (
              <select
                value={simulatedChannelId}
                onChange={(e) => setSimulatedChannelId(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 outline-none focus:border-primary-500"
              >
                <option value="all">Kênh mặc định</option>
                {channels.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetChat}
              className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Làm mới
            </button>
            <button
              type="button"
              onClick={() => setShowInspector(!showInspector)}
              className={`h-8 px-3 rounded-lg border text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition ${
                showInspector
                  ? 'border-slate-800 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              Thông số
            </button>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/30">
          {chatMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-primary-50 text-primary-600 flex items-center justify-center">
                <Bot className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">Thử trò chuyện như khách hàng</h4>
                <p className="text-xs text-slate-500">
                  Kiểm tra cách AI ({provider.toUpperCase()}) trả lời, tra cứu sản phẩm và áp dụng kịch bản.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
                {SAMPLE_PROMPTS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    disabled={simulating}
                    onClick={() => onSend(sample)}
                    className="px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:border-primary-300 hover:text-primary-700 text-xs font-medium text-slate-600 cursor-pointer transition"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            chatMessages.map((m) => (
              <div key={m.id} className="space-y-2">
                <div className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-[13px] leading-relaxed whitespace-pre-line shadow-2xs ${
                      m.sender === 'user'
                        ? 'bg-primary-500 text-white rounded-br-sm'
                        : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>

                {m.productCards && m.productCards.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-2 max-w-[78%]">
                    {m.productCards.map((prod) => (
                      <div
                        key={prod.id}
                        className="p-2.5 rounded-xl border border-slate-200 bg-white flex items-center gap-3"
                      >
                        {prod.imageUrl ? (
                          <img
                            src={prod.imageUrl}
                            alt={prod.name}
                            className="w-11 h-11 rounded-lg object-cover border border-slate-100 shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 text-[10px] font-semibold shrink-0">
                            Ảnh
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-xs text-slate-900 truncate">{prod.name}</div>
                          <div className="text-xs text-primary-600 font-bold mt-0.5">
                            {prod.price > 0 ? `${prod.price.toLocaleString('vi-VN')}đ` : 'Liên hệ'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}

          {simulating && (
            <div className="flex justify-start">
              <div className="bg-white border border-slate-200 px-3.5 py-2.5 rounded-2xl text-xs text-slate-500 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-primary-500 animate-spin" />
                Đang trả lời...
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSend();
          }}
          className="p-3.5 border-t border-slate-100 bg-white flex items-center gap-2.5"
        >
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="Nhập tin nhắn thử nghiệm..."
            className="flex-1 h-10 px-4 rounded-xl border border-slate-200 text-xs outline-none focus:border-primary-500"
          />
          <button
            type="submit"
            disabled={simulating || !inputMessage.trim()}
            className="h-10 w-10 rounded-xl bg-primary-500 hover:bg-primary-600 text-white flex items-center justify-center cursor-pointer transition disabled:opacity-50 shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Collapsible Technical Inspector */}
      {showInspector && (
        <div className="lg:col-span-4 bg-slate-900 text-slate-200 border border-slate-800 rounded-2xl p-4 space-y-4 h-[calc(100vh-235px)] min-h-[520px] overflow-y-auto font-mono text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <span className="font-bold text-emerald-400 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5" /> Thông số lượt gần nhất
            </span>
          </div>

          {lastDebugInfo ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-lg bg-slate-800/80">
                  <span className="text-slate-400 block">Tốc độ</span>
                  <strong className="text-emerald-400">{lastDebugInfo.latencyMs}ms</strong>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-800/80">
                  <span className="text-slate-400 block">Chi phí</span>
                  <strong className="text-amber-400">${lastDebugInfo.totalCostUsd}</strong>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-800/80">
                  <span className="text-slate-400 block">Input tokens</span>
                  <strong className="text-slate-100">{lastDebugInfo.promptTokens}</strong>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-800/80">
                  <span className="text-slate-400 block">Output tokens</span>
                  <strong className="text-slate-100">{lastDebugInfo.completionTokens}</strong>
                </div>
              </div>

              {/* ARCH-D 4-Layer Hybrid Retrieval Telemetry */}
              {lastDebugInfo.retrievalTelemetry && (
                <div className="p-3 rounded-xl bg-slate-800/80 border border-indigo-500/40 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-indigo-300">
                      ARCH-D ({lastDebugInfo.retrievalTelemetry.archMode})
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                      {lastDebugInfo.retrievalTelemetry.queryCategory}
                    </span>
                  </div>

                  {lastDebugInfo.rewrittenQuery && (
                    <div className="text-[10px] text-sky-300 bg-slate-900/70 p-2 rounded-lg">
                      Query viết lại: <span className="text-slate-200">{lastDebugInfo.rewrittenQuery}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                    <div className="p-1.5 rounded-lg bg-slate-900/70">
                      Dense: <strong className="text-cyan-400">{lastDebugInfo.retrievalTelemetry.denseCount}</strong> ({lastDebugInfo.retrievalTelemetry.denseMs}ms)
                    </div>
                    <div className="p-1.5 rounded-lg bg-slate-900/70">
                      Sparse: <strong className="text-amber-400">{lastDebugInfo.retrievalTelemetry.sparseCount}</strong> ({lastDebugInfo.retrievalTelemetry.sparseMs}ms)
                    </div>
                    <div className="p-1.5 rounded-lg bg-slate-900/70">
                      RRF: <strong className="text-violet-400">{lastDebugInfo.retrievalTelemetry.fusedCount}</strong> ({lastDebugInfo.retrievalTelemetry.rrfMs}ms)
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-300">
                    <span>
                      Trọng số: D={lastDebugInfo.retrievalTelemetry.weights.dense} / S={lastDebugInfo.retrievalTelemetry.weights.sparse}
                    </span>
                    <span>
                      Rerank ({lastDebugInfo.retrievalTelemetry.rerankProvider}):{' '}
                      <strong className={lastDebugInfo.retrievalTelemetry.rerankApplied ? 'text-emerald-400' : 'text-slate-400'}>
                        {lastDebugInfo.retrievalTelemetry.rerankApplied
                          ? `ON (${lastDebugInfo.retrievalTelemetry.rerankMs}ms)`
                          : lastDebugInfo.retrievalTelemetry.rerankSkippedReason || 'OFF'}
                      </strong>
                    </span>
                  </div>

                  {lastDebugInfo.retrievalTelemetry.topChunks.length > 0 && (
                    <div className="space-y-1 pt-1 border-t border-slate-700/70">
                      <span className="text-[10px] text-slate-400 block">
                        Top {lastDebugInfo.retrievalTelemetry.topChunks.length} ngữ cảnh chọn lọc:
                      </span>
                      {lastDebugInfo.retrievalTelemetry.topChunks.map((c, idx) => (
                        <div key={c.id} className="text-[10px] p-1.5 rounded-lg bg-slate-900/70 flex items-center justify-between gap-2">
                          <span className="truncate text-slate-200">
                            #{idx + 1} [{c.sourceType}] {c.title}
                          </span>
                          <span className="shrink-0 text-emerald-400">
                            {c.rerankScore !== undefined
                              ? `CE:${c.rerankScore.toFixed(2)}`
                              : c.rrfScore !== undefined
                              ? `RRF:${c.rrfScore.toFixed(4)}`
                              : c.denseScore?.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {lastDebugInfo.toolCallsExecuted?.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-amber-400 block">Công cụ đã gọi</span>
                  {lastDebugInfo.toolCallsExecuted.map((tc, i) => (
                    <div key={i} className="p-2.5 rounded-lg bg-slate-800 border border-slate-700 space-y-1">
                      <div className="font-bold text-primary-300">{tc.name}()</div>
                      <pre className="text-[10px] text-slate-300 whitespace-pre-wrap overflow-x-auto">
                        {JSON.stringify(tc.args, null, 2)}
                      </pre>
                    </div>
                  ))}
                </div>
              )}

              {lastDebugInfo.productCards?.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-emerald-400 block">
                    Sản phẩm khớp ({lastDebugInfo.productCards.length})
                  </span>
                  {lastDebugInfo.productCards.map((p) => (
                    <div key={p.id} className="p-2 rounded-lg bg-slate-800 text-[11px] truncate">
                      [{p.code}] {p.name} · {p.price?.toLocaleString('vi-VN')}đ
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="py-16 text-center text-slate-500 text-xs">
              Gửi 1 tin nhắn để xem tốc độ, token và dữ liệu AI truy vấn.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
