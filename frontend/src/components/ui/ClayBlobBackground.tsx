'use client';

import React from 'react';

export default function ClayBlobBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10 select-none opacity-40">
      {/* Top Left Subtle Violet Gradient Glow */}
      <div className="absolute -top-[20%] -left-[10%] w-[60vh] h-[60vh] rounded-full bg-gradient-to-tr from-purple-500/10 to-violet-500/15 blur-3xl" />
      
      {/* Top Right Subtle Rose Glow */}
      <div className="absolute top-[5%] -right-[15%] w-[55vh] h-[55vh] rounded-full bg-gradient-to-br from-pink-500/10 to-rose-400/10 blur-3xl" />
      
      {/* Bottom Left Subtle Sky Glow */}
      <div className="absolute -bottom-[15%] left-[20%] w-[60vh] h-[60vh] rounded-full bg-gradient-to-tr from-sky-400/10 to-indigo-400/10 blur-3xl" />
    </div>
  );
}
