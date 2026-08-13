'use client';

import React from 'react';

export const ChatSkeletonLoader: React.FC = () => {
  return (
    <div className="flex-1 overflow-y-auto p-5 space-y-4 animate-pulse select-none">
      {/* Inbound Skeleton */}
      <div className="flex items-end gap-2.5 max-w-[65%]">
        <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 shrink-0" />
        <div className="space-y-1.5 flex-1">
          <div className="w-20 h-2.5 bg-slate-200 dark:bg-slate-700 rounded-md" />
          <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-2xl rounded-bl-xs p-3 space-y-1">
            <div className="w-3/4 h-2.5 bg-slate-300 dark:bg-slate-700 rounded" />
          </div>
        </div>
      </div>

      {/* Outbound Skeleton */}
      <div className="flex items-end gap-2.5 max-w-[65%] ml-auto flex-row-reverse">
        <div className="w-7 h-7 rounded-full bg-primary-200 dark:bg-primary-900/50 shrink-0" />
        <div className="space-y-1.5 flex-1 items-end flex flex-col">
          <div className="w-16 h-2.5 bg-slate-200 dark:bg-slate-700 rounded-md" />
          <div className="h-12 w-full bg-primary-100 dark:bg-primary-950/60 rounded-2xl rounded-br-xs p-3 space-y-1.5">
            <div className="w-full h-2.5 bg-primary-200 dark:bg-primary-800 rounded" />
            <div className="w-2/3 h-2.5 bg-primary-200 dark:bg-primary-800 rounded ml-auto" />
          </div>
        </div>
      </div>

      {/* Inbound Skeleton 2 */}
      <div className="flex items-end gap-2.5 max-w-[55%]">
        <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 shrink-0" />
        <div className="space-y-1.5 flex-1">
          <div className="h-14 bg-slate-200 dark:bg-slate-800 rounded-2xl rounded-bl-xs p-3 space-y-1.5">
            <div className="w-5/6 h-2.5 bg-slate-300 dark:bg-slate-700 rounded" />
            <div className="w-1/2 h-2.5 bg-slate-300 dark:bg-slate-700 rounded" />
          </div>
        </div>
      </div>

      {/* Outbound Skeleton 2 */}
      <div className="flex items-end gap-2.5 max-w-[50%] ml-auto flex-row-reverse">
        <div className="w-7 h-7 rounded-full bg-primary-200 dark:bg-primary-900/50 shrink-0" />
        <div className="space-y-1.5 flex-1 items-end flex flex-col">
          <div className="h-9 w-full bg-primary-100 dark:bg-primary-950/60 rounded-2xl rounded-br-xs p-3">
            <div className="w-4/5 h-2.5 bg-primary-200 dark:bg-primary-800 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
};
