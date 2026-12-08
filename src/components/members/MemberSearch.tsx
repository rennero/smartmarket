'use client';

import React from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MemberSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  size?: 'sm' | 'md';
  className?: string;
  onFocus?: () => void;
}

export function MemberSearch({
  value,
  onChange,
  placeholder = 'Cari nama atau nomor telepon member...',
  size = 'md',
  className,
  onFocus,
}: MemberSearchProps) {
  return (
    <div className={cn('relative', className)}>
      <Search
        className={cn(
          'pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-400',
          size === 'sm' ? 'left-3 h-3.5 w-3.5' : 'left-3.5 h-4 w-4'
        )}
      />
      <input
        type="text"
        value={value}
        onFocus={onFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          'w-full rounded-xl border border-slate-200 bg-white text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20',
          size === 'sm' ? 'h-9 pr-8 pl-8 text-xs' : 'h-10 pr-9 pl-10 text-sm'
        )}
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Hapus pencarian member"
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
