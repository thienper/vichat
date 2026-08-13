'use client';

import React, { useState, useEffect } from 'react';

interface SafeAvatarImgProps {
  src?: string | null;
  alt: string;
  className: string;
  fallbackLetter: string;
  fallbackBg?: string;
  title?: string;
}

export function SafeAvatarImg({
  src,
  alt,
  className,
  fallbackLetter,
  fallbackBg = 'bg-slate-400',
  title,
}: SafeAvatarImgProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  if (!src || imgError) {
    return (
      <div
        className={`${className} ${fallbackBg} flex items-center justify-center text-white font-bold shrink-0 shadow-2xs select-none`}
        title={title || alt}
      >
        {fallbackLetter}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      title={title || alt}
      onError={() => setImgError(true)}
    />
  );
}
