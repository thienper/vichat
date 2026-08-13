'use client';

import React from 'react';
import { MapPin, Navigation, ExternalLink } from 'lucide-react';

interface LocationMessageBubbleProps {
  content?: string | null;
  mediaUrl?: string | null;
  metadata?: Record<string, any> | null;
  isOutbound: boolean;
}

export const LocationMessageBubble: React.FC<LocationMessageBubbleProps> = ({
  content,
  mediaUrl,
  metadata,
  isOutbound,
}) => {
  const address = metadata?.address || metadata?.title || content || 'Vị trí được chia sẻ';
  const lat = metadata?.latitude;
  const lon = metadata?.longitude;

  const mapsUrl = lat && lon
    ? `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

  return (
    <div
      className={`p-3 rounded-2xl border shadow-2xs max-w-xs transition ${
        isOutbound
          ? 'bg-primary-600 border-primary-500 text-white rounded-br-xs'
          : 'bg-white border-slate-200/90 text-slate-800 rounded-bl-xs'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <div className={`p-2 rounded-xl shrink-0 ${
          isOutbound ? 'bg-white/20 text-white' : 'bg-red-50 text-red-600'
        }`}>
          <MapPin className="w-5 h-5 fill-current" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-80">
              Chia sẻ vị trí
            </span>
          </div>
          <p className="text-xs font-semibold mt-0.5 line-clamp-2 leading-relaxed">
            {address}
          </p>
          {lat && lon && (
            <p className={`text-[10px] mt-1 font-mono ${isOutbound ? 'text-primary-200' : 'text-slate-400'}`}>
              {lat.toFixed(5)}, {lon.toFixed(5)}
            </p>
          )}
        </div>
      </div>

      {mediaUrl && (
        <div className="mt-2.5 rounded-xl overflow-hidden border border-black/10">
          <img src={mediaUrl} alt="Bản đồ vị trí" className="w-full h-28 object-cover" />
        </div>
      )}

      <div className="mt-2.5 pt-2 border-t border-current/10">
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex items-center justify-center gap-1.5 text-xs font-semibold py-1.5 px-3 rounded-xl transition ${
            isOutbound
              ? 'bg-white text-primary-700 hover:bg-primary-50 shadow-2xs'
              : 'bg-primary-600 text-white hover:bg-primary-700 shadow-2xs'
          }`}
        >
          <Navigation className="w-3.5 h-3.5" />
          Mở trên Google Maps
          <ExternalLink className="w-3 h-3 ml-0.5 opacity-70" />
        </a>
      </div>
    </div>
  );
};
