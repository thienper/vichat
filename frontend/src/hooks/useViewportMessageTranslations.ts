import { useEffect, useRef, useCallback } from 'react';
import { FrontendInboxService, MessageItem } from '@/services/inbox.service';

interface UseViewportMessageTranslationsOptions {
  conversationId: string | null;
  messages: MessageItem[];
  containerRef: React.RefObject<HTMLDivElement | null>;
  targetLanguage?: string;
  enabled?: boolean;
}

/**
 * Hook quan sát tin nhắn inbound đi vào viewport bằng IntersectionObserver.
 * Gom batch 5-10 tin nhắn, debounce 150ms và dedupe in-flight requests.
 */
export function useViewportMessageTranslations({
  conversationId,
  messages,
  containerRef,
  targetLanguage = 'VI',
  enabled = true,
}: UseViewportMessageTranslationsOptions) {
  const inFlightIdsRef = useRef<Set<string>>(new Set());
  const pendingQueueRef = useRef<string[]>([]);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  // Xóa in-flight cache khi đổi hội thoại
  useEffect(() => {
    inFlightIdsRef.current.clear();
    pendingQueueRef.current = [];
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, [conversationId]);

  // Hàm gửi batch API lên backend
  const flushBatch = useCallback(async () => {
    if (!conversationId || pendingQueueRef.current.length === 0) return;

    // Lấy tối đa 10 tin nhắn cho một batch
    const batch = pendingQueueRef.current.splice(0, 10);
    const uniqueIds = Array.from(new Set(batch)).filter(
      (id) => !inFlightIdsRef.current.has(id),
    );

    if (uniqueIds.length === 0) return;

    uniqueIds.forEach((id) => inFlightIdsRef.current.add(id));

    try {
      await FrontendInboxService.createTranslationJobs(
        conversationId,
        uniqueIds,
        targetLanguage,
      );
    } catch (err) {
      console.warn('[useViewportMessageTranslations] Lỗi gửi batch dịch:', err);
      // Khi lỗi, cho phép retry sau bằng cách bỏ khỏi in-flight
      uniqueIds.forEach((id) => inFlightIdsRef.current.delete(id));
    }
  }, [conversationId, targetLanguage]);

  // Quản lý IntersectionObserver
  useEffect(() => {
    if (!enabled || !conversationId || !containerRef.current) return;

    const container = containerRef.current;

    // Callback khi một bubble tin nhắn đi vào viewport
    const handleIntersection: IntersectionObserverCallback = (entries) => {
      let hasNewToQueue = false;

      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const el = entry.target as HTMLElement;
          const msgId = el.dataset.msgId;

          if (
            msgId &&
            !inFlightIdsRef.current.has(msgId) &&
            !pendingQueueRef.current.includes(msgId)
          ) {
            pendingQueueRef.current.push(msgId);
            hasNewToQueue = true;
          }
        }
      });

      if (hasNewToQueue) {
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }
        debounceTimerRef.current = setTimeout(() => {
          flushBatch();
        }, 150);
      }
    };

    const observer = new IntersectionObserver(handleIntersection, {
      root: container,
      rootMargin: '100px 0px 100px 0px', // Prefetch nhẹ 100px trước khi scroll tới
      threshold: 0.1,
    });
    observerRef.current = observer;

    // Duyệt qua messages để observe các tin nhắn inbound hợp lệ chưa dịch
    messages.forEach((msg) => {
      // Chỉ dịch tin nhắn inbound dạng text, không bị thu hồi và chưa dịch xong
      const isEligible =
        msg.direction === 'inbound' &&
        msg.contentType === 'text' &&
        Boolean(msg.content?.trim()) &&
        !msg.isRevoked &&
        msg.translation?.status !== 'COMPLETED' &&
        msg.translation?.status !== 'SKIPPED';

      if (isEligible && !inFlightIdsRef.current.has(msg.id)) {
        const domId = `msg-${msg.id}`;
        const domEl = container.querySelector<HTMLElement>(`#${domId}`);
        if (domEl) {
          domEl.dataset.msgId = msg.id;
          observer.observe(domEl);
        }
      }
    });

    return () => {
      observer.disconnect();
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [enabled, conversationId, messages, containerRef, flushBatch]);

  // Cho phép trigger thủ công khi bấm "Thử lại"
  const triggerManualRetry = useCallback(
    async (messageId: string) => {
      if (!conversationId) return;
      inFlightIdsRef.current.add(messageId);
      try {
        await FrontendInboxService.createTranslationJobs(
          conversationId,
          [messageId],
          targetLanguage,
        );
      } catch (err) {
        inFlightIdsRef.current.delete(messageId);
        throw err;
      }
    },
    [conversationId, targetLanguage],
  );

  return { triggerManualRetry };
}
