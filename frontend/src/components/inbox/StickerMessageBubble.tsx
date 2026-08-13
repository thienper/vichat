'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Smile } from 'lucide-react';

interface StickerMessageBubbleProps {
  mediaUrl?: string | null;
  metadata?: Record<string, any> | null;
  onLoad?: () => void;
}

export const StickerMessageBubble: React.FC<StickerMessageBubbleProps> = ({
  mediaUrl,
  metadata,
  onLoad,
}) => {
  const [loaded, setLoaded] = useState(false);
  const [urlIndex, setUrlIndex] = useState(0);

  const stickerId = metadata?.stickerId || metadata?.id || '';
  const cateId = metadata?.cateId || metadata?.catId || '';

  const candidateUrls = useMemo(() => {
    const list: string[] = [];
    if (metadata?.stickerUrl && !metadata.stickerUrl.includes('zalo-api.zalo.me')) {
      list.push(metadata.stickerUrl);
    }
    if (mediaUrl && !mediaUrl.includes('zalo-api.zalo.me')) {
      list.push(mediaUrl);
    }
    if (stickerId) {
      list.push(`https://stc-chat.zdn.vn/stickers/m/${stickerId}.png`);
      if (cateId) {
        list.push(`https://stc-chat.zdn.vn/stickers/b/${cateId}/${stickerId}.png`);
      }
      list.push(`https://stc-chat.zdn.vn/stickers/b/${stickerId}.png`);
      list.push(`https://stc-chat.zdn.vn/stickers/s/${stickerId}.png`);
    }
    return list;
  }, [metadata, mediaUrl, stickerId, cateId]);

  const currentUrl = candidateUrls[urlIndex];
  const isFailedAll = !candidateUrls.length || !currentUrl || urlIndex >= candidateUrls.length;

  // Safety timer: Nếu 2.5s không load xong URL hiện tại → tự nhảy sang URL tiếp theo hoặc fallback
  useEffect(() => {
    if (loaded || isFailedAll) return;
    const timer = setTimeout(() => {
      setUrlIndex((prev) => prev + 1);
    }, 2500);
    return () => clearTimeout(timer);
  }, [urlIndex, loaded, isFailedAll]);

  if (isFailedAll) {
    return (
      <div className="flex items-center gap-2 p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 rounded-2xl text-xs text-amber-800 dark:text-amber-300 font-medium select-none w-fit">
        <Smile className="w-4 h-4 text-amber-500 shrink-0" />
        <span>[Sticker Zalo {stickerId ? `#${stickerId}` : ''}]</span>
      </div>
    );
  }

  return (
    <div className="relative inline-block my-1 max-w-[160px] max-h-[160px] overflow-hidden group select-none">
      {!loaded && (
        <div className="w-32 h-32 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-2xl flex items-center justify-center">
          <Smile className="w-8 h-8 text-slate-300 animate-bounce" />
        </div>
      )}
      <img
        key={currentUrl}
        src={currentUrl}
        alt="Zalo Sticker"
        onLoad={() => {
          setLoaded(true);
          if (onLoad) onLoad();
        }}
        onError={() => setUrlIndex((prev) => prev + 1)}
        className={`w-32 h-32 object-contain drop-shadow-md hover:scale-105 transition-transform duration-200 ${
          loaded ? 'block' : 'hidden'
        }`}
      />
    </div>
  );
};


