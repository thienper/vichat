'use client';

import React from 'react';
import { HelpCircle } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export type AiProviderId = 'gemini' | 'openai' | 'claude' | 'deepseek';
export type AiMainTab = 'config' | 'persona' | 'knowledge' | 'scenario' | 'chat';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  productCards?: Array<{
    id: string;
    code?: string;
    name: string;
    price: number;
    imageUrl?: string;
    unlockFeatures?: string[];
  }>;
  toolCalls?: Array<{ name: string; args: unknown }>;
}

export interface ModelPricingItem {
  id: string;
  name: string;
  provider: string;
  providerId: AiProviderId;
  tag: string;
  tagTone: string;
  inputPer1M: number;
  outputPer1M: number;
  latency: string;
  bestFor: string;
}

export const MODEL_PRICING_CATALOG: ModelPricingItem[] = [
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    provider: 'Google AI',
    providerId: 'gemini',
    tag: 'Khuyên dùng',
    tagTone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    inputPer1M: 0.075,
    outputPer1M: 0.30,
    latency: '< 0.8s',
    bestFor: 'Bán lẻ, tốc độ nhanh, rẻ nhất',
  },
  {
    id: 'gpt-4o-mini',
    name: 'GPT-4o mini',
    provider: 'OpenAI',
    providerId: 'openai',
    tag: 'Chính xác',
    tagTone: 'bg-blue-50 text-blue-700 border-blue-200',
    inputPer1M: 0.15,
    outputPer1M: 0.60,
    latency: '~1.2s',
    bestFor: 'Kỹ thuật, tư vấn thông số',
  },
  {
    id: 'deepseek-chat',
    name: 'DeepSeek V3',
    provider: 'DeepSeek',
    providerId: 'deepseek',
    tag: 'Tiết kiệm',
    tagTone: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    inputPer1M: 0.14,
    outputPer1M: 0.28,
    latency: '~2.0s',
    bestFor: 'Tối ưu ngân sách, FAQ',
  },
  {
    id: 'claude-3-5-haiku-20241022',
    name: 'Claude 3.5 Haiku',
    provider: 'Anthropic',
    providerId: 'claude',
    tag: 'Văn phong mượt',
    tagTone: 'bg-amber-50 text-amber-700 border-amber-200',
    inputPer1M: 0.80,
    outputPer1M: 4.00,
    latency: '~1.1s',
    bestFor: 'Spa, BĐS, dịch vụ cao cấp',
  },
];

export const PROVIDER_META: Record<
  AiProviderId,
  {
    label: string;
    shortTag: string;
    placeholder: string;
    models: Array<{ value: string; label: string }>;
  }
> = {
  gemini: {
    label: 'Google Gemini',
    shortTag: 'Khuyên dùng',
    placeholder: 'AIzaSy... hoặc AQ.Ab...',
    models: [
      { value: 'gemini-2.5-flash', label: 'gemini-2.5-flash · Nhanh & rẻ (Khuyên dùng)' },
      { value: 'gemini-2.5-flash-lite', label: 'gemini-2.5-flash-lite · Siêu tiết kiệm' },
      { value: 'gemini-flash-latest', label: 'gemini-flash-latest · Bản Flash mới nhất' },
      { value: 'gemini-2.5-pro', label: 'gemini-2.5-pro · Chuyên sâu, context lớn' },
    ],
  },
  openai: {
    label: 'OpenAI',
    shortTag: 'Ổn định',
    placeholder: 'sk-...',
    models: [
      { value: 'gpt-4o-mini', label: 'gpt-4o-mini · Nhanh & chính xác (Khuyên dùng)' },
      { value: 'gpt-4o', label: 'gpt-4o · Đa năng, mạnh nhất' },
    ],
  },
  claude: {
    label: 'Anthropic Claude',
    shortTag: 'Tự nhiên',
    placeholder: 'sk-ant-...',
    models: [
      { value: 'claude-3-5-haiku-20241022', label: 'claude-3-5-haiku · Văn phong mượt' },
      { value: 'claude-3-5-sonnet-20241022', label: 'claude-3-5-sonnet · Thông minh nhất' },
    ],
  },
  deepseek: {
    label: 'DeepSeek',
    shortTag: 'Giá thấp',
    placeholder: 'sk-...',
    models: [
      { value: 'deepseek-chat', label: 'deepseek-chat (V3) · Tối ưu bán hàng' },
      { value: 'deepseek-reasoner', label: 'deepseek-reasoner (R1) · Suy luận sâu' },
    ],
  },
};

export function HelpTip({ text }: { text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center justify-center text-slate-400 hover:text-slate-600 transition cursor-help align-middle"
          aria-label={text}
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6} className="max-w-[260px] text-xs leading-relaxed">
        {text}
      </TooltipContent>
    </Tooltip>
  );
}
