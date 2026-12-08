'use client';

import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useSmartMart, ToastType } from '@/context/SmartMartContext';
import { cn } from '@/lib/utils';

const toastStyles: Record<ToastType, { wrap: string; icon: React.ReactNode }> = {
  success: {
    wrap: 'border-emerald-200 bg-white text-slate-800',
    icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />,
  },
  error: {
    wrap: 'border-rose-200 bg-white text-slate-800',
    icon: <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />,
  },
  warning: {
    wrap: 'border-amber-200 bg-white text-slate-800',
    icon: <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />,
  },
  info: {
    wrap: 'border-sky-200 bg-white text-slate-800',
    icon: <Info className="h-5 w-5 shrink-0 text-sky-600" />,
  },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useSmartMart();

  if (toasts.length === 0) return null;

  return (
    <div className="no-print fixed right-4 bottom-4 z-60 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0">
      {toasts.map((toast) => {
        const style = toastStyles[toast.type];
        return (
          <div
            key={toast.id}
            className={cn(
              'flex items-start gap-3 rounded-xl border p-3.5 shadow-lg transition-all',
              style.wrap
            )}
          >
            {style.icon}
            <p className="flex-1 text-sm font-medium leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
