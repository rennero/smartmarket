import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  icon: LucideIcon;
  tone?: 'emerald' | 'amber' | 'rose' | 'sky' | 'slate';
  onClick?: () => void;
}

const toneClasses = {
  emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  amber: 'bg-amber-50 text-amber-600 border-amber-100',
  rose: 'bg-rose-50 text-rose-600 border-rose-100',
  sky: 'bg-sky-50 text-sky-600 border-sky-100',
  slate: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  tone = 'emerald',
  onClick,
}: StatCardProps) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'flex w-full items-start justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-2xs transition-all',
        onClick && 'cursor-pointer hover:border-emerald-300 hover:shadow-sm'
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-1.5 truncate text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
          {value}
        </p>
        {helper && <p className="mt-1 truncate text-xs text-slate-500">{helper}</p>}
      </div>
      <div
        className={cn(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border',
          toneClasses[tone]
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
    </Tag>
  );
}
