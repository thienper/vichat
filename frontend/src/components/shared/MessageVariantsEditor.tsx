'use client';

import * as React from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, Loader2, Plus, Shuffle, Sparkles, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MessageVariantContext, MessageVariantsService } from '@/services/message-variants.service';

const MAX_TOTAL_VARIANTS = 30;
const PLACEHOLDER_RE = /\{[^{}\s]+\}/g;
const URL_RE = /https?:\/\/[^\s)]+/gi;

/** Các biến / link có trong tin gốc nhưng bị mất ở biến thể (cảnh báo khi người dùng tự sửa). */
function missingTokens(base: string, variant: string): string[] {
  const required = [
    ...new Set([...(base.match(PLACEHOLDER_RE) ?? []), ...(base.match(URL_RE) ?? [])]),
  ];
  return required.filter((t) => variant.trim() && !variant.includes(t));
}

export interface MessageVariantsEditorProps {
  /** Nội dung tin gốc làm đầu vào cho AI */
  baseContent: string;
  /** Danh sách biến thể hiện tại (rỗng = gửi tin gốc như bình thường) */
  variants: string[];
  onChange: (variants: string[]) => void;
  /** Ngữ cảnh gửi — gợi ý giọng văn cho AI */
  context: MessageVariantContext;
  className?: string;
}

/**
 * Khối "Đa dạng hoá tin nhắn (chống spam)" DÙNG CHUNG cho Gửi hàng loạt, Follow-up, Sinh nhật.
 * AI chỉ chạy khi bấm "Tạo bằng AI"; người dùng xem / sửa / xoá từng bản rồi mới lưu cùng chiến dịch.
 * Lúc gửi, backend chọn xoay vòng 1 biến thể cho mỗi người nhận (không gọi AI nữa).
 */
export function MessageVariantsEditor({
  baseContent,
  variants,
  onChange,
  context,
  className,
}: MessageVariantsEditorProps) {
  const [count, setCount] = React.useState(5);
  const [generating, setGenerating] = React.useState(false);
  const [lastSummary, setLastSummary] = React.useState<string | null>(null);

  const canGenerate = baseContent.trim().length > 0 && !generating;
  const roomLeft = MAX_TOTAL_VARIANTS - variants.length;

  const handleGenerate = async () => {
    if (!baseContent.trim()) {
      toast.error('Vui lòng nhập nội dung tin gốc trước khi tạo biến thể');
      return;
    }
    if (roomLeft <= 0) {
      toast.error(`Tối đa ${MAX_TOTAL_VARIANTS} biến thể. Hãy xoá bớt trước khi tạo thêm.`);
      return;
    }
    const wanted = Math.min(Math.max(Math.round(count) || 0, 2), 20, roomLeft);
    setGenerating(true);
    setLastSummary(null);
    try {
      const res = await MessageVariantsService.generate({
        baseContent: baseContent.trim(),
        count: Math.max(wanted, 2),
        context,
      });
      const merged = [...variants, ...res.variants].slice(0, MAX_TOTAL_VARIANTS);
      onChange(merged);
      const summary =
        `Đã tạo ${res.variants.length}/${res.requested} biến thể` +
        (res.rejected.length > 0
          ? `, loại ${res.rejected.length} bản không đạt (mất biến/link/mã/số hoặc trùng lặp).`
          : '.');
      setLastSummary(summary);
      toast.success(summary);
    } catch (err) {
      toast.error(err instanceof Error && err.message ? err.message : 'Không thể tạo biến thể bằng AI');
    } finally {
      setGenerating(false);
    }
  };

  const updateAt = (idx: number, text: string) => {
    onChange(variants.map((v, i) => (i === idx ? text : v)));
  };

  const removeAt = (idx: number) => {
    onChange(variants.filter((_, i) => i !== idx));
  };

  return (
    <div className={cn('space-y-3 rounded-lg border border-border bg-muted/20 p-3', className)}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Shuffle className="h-3.5 w-3.5 text-primary" />
            <span>Đa dạng hoá tin nhắn (chống spam)</span>
            <Badge variant={variants.length > 0 ? 'default' : 'secondary'} className="text-[10px]">
              {variants.length > 0 ? `${variants.length} biến thể` : 'Chưa bật'}
            </Badge>
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            AI viết lại tin gốc thành nhiều bản khác chữ nhưng cùng ý. Mỗi người nhận một bản xoay vòng, nên
            các tin gửi đi không giống hệt nhau.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <Label className="text-[11px] font-medium">Số biến thể cần tạo (2–20)</Label>
          <Input
            type="number"
            min={2}
            max={20}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="h-8 w-28 text-xs"
          />
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleGenerate}
          disabled={!canGenerate}
          className="h-8 gap-1.5 text-xs"
        >
          {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          {generating ? 'AI đang viết...' : 'Tạo bằng AI'}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => onChange([...variants, ''])}
          disabled={roomLeft <= 0}
          className="h-8 gap-1 text-xs"
        >
          <Plus className="h-3.5 w-3.5" /> Thêm bản thủ công
        </Button>
        {variants.length > 0 && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              onChange([]);
              setLastSummary(null);
            }}
            className="h-8 text-xs text-rose-500 hover:text-rose-600"
          >
            Xoá tất cả
          </Button>
        )}
      </div>

      {!baseContent.trim() && (
        <p className="text-[11px] text-muted-foreground">Nhập nội dung tin gốc ở trên để bật nút tạo.</p>
      )}
      {lastSummary && <p className="text-[11px] text-emerald-600 dark:text-emerald-400">{lastSummary}</p>}

      {variants.length > 0 && (
        <>
          <div className="space-y-2">
            {variants.map((v, idx) => {
              const missing = missingTokens(baseContent, v);
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex items-start gap-2">
                    <Badge variant="secondary" className="mt-1.5 shrink-0 text-[10px]">
                      #{idx + 1}
                    </Badge>
                    <Textarea
                      rows={2}
                      value={v}
                      onChange={(e) => updateAt(idx, e.target.value)}
                      placeholder="Nội dung biến thể..."
                      className="resize-y text-xs"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeAt(idx)}
                      className="mt-0.5 h-7 shrink-0 px-1.5 text-rose-500 hover:text-rose-600"
                      aria-label={`Xoá biến thể ${idx + 1}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  {missing.length > 0 && (
                    <p className="flex items-center gap-1 pl-9 text-[11px] text-amber-600 dark:text-amber-400">
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                      Thiếu {missing.join(', ')} so với tin gốc
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Khi có biến thể, hệ thống chỉ gửi luân phiên các bản ở trên (không gửi bản gốc). Nếu bạn sửa tin gốc,
            hãy tạo lại biến thể để khớp nội dung.
          </p>
        </>
      )}
    </div>
  );
}
