import React from 'react';
import { Award, ShieldOff, User } from 'lucide-react';
import { MembershipStatus } from '@/types';
import { cn } from '@/lib/utils';

interface MemberBadgeProps {
  isMember?: boolean;
  status?: MembershipStatus;
  compact?: boolean;
  className?: string;
}

export function MemberBadge({
  isMember = false,
  status,
  compact = false,
  className,
}: MemberBadgeProps) {
  if (!isMember) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 whitespace-nowrap',
          compact && 'px-2 py-0.5 text-[11px]',
          className
        )}
      >
        <User className="h-3 w-3 shrink-0 text-slate-400" />
        Non-Member
      </span>
    );
  }

  const isActive = status !== 'Inactive';

  if (!isActive) {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-full border border-amber-200/90 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 whitespace-nowrap',
          compact && 'px-2 py-0.5 text-[11px]',
          className
        )}
      >
        <ShieldOff className="h-3 w-3 shrink-0 text-amber-600" />
        {compact ? 'Inactive' : 'Member Inactive'}
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 whitespace-nowrap',
        compact && 'px-2 py-0.5 text-[11px]',
        className
      )}
    >
      <Award className="h-3 w-3 shrink-0 text-emerald-600" />
      {compact ? 'Member' : 'Active Member'}
    </span>
  );
}
