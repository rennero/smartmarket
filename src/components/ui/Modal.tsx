'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  footer?: React.ReactNode;
  centeredHeader?: boolean;
  centeredFooter?: boolean;
}

const sizeClasses = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  size = 'md',
  footer,
  centeredHeader = false,
  centeredFooter = false,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
      onClick={onClose}
    >
      <div
        className={cn(
          'flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl',
          sizeClasses[size]
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={cn(
            'border-b border-slate-100 py-4',
            centeredHeader
              ? 'relative flex items-center justify-center px-12 text-center'
              : cn('flex justify-between gap-4 px-6', title ? 'items-start' : 'items-center')
          )}
        >
          <div className={cn(centeredHeader && 'w-full text-center')}>
            {title && (
              <h3 id="modal-title" className="text-lg font-semibold text-slate-900">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className={cn(title && 'mt-0.5', 'text-xs text-slate-500')}>{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className={cn(
              'rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer',
              centeredHeader && 'absolute top-1/2 right-4 -translate-y-1/2'
            )}
            aria-label="Tutup modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div
            className={cn(
              'flex items-center gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5',
              centeredFooter ? 'justify-center' : 'justify-end'
            )}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
