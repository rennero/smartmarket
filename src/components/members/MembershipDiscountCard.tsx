import React from 'react';
import { Award, Info, ShieldAlert, Sparkles } from 'lucide-react';
import { MembershipDiscountSummary } from '@/types';
import { MEMBERSHIP_MIN_SUBTOTAL } from '@/lib/membership';
import { formatRupiah } from '@/lib/utils';

interface MembershipDiscountCardProps {
  summary: MembershipDiscountSummary;
  memberName?: string;
}

export function MembershipDiscountCard({
  summary,
  memberName,
}: MembershipDiscountCardProps) {
  if (summary.isEligible) {
    return (
      <div className="rounded-xl border border-emerald-300 bg-emerald-50/80 px-3.5 py-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-emerald-900">
            <Sparkles className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Diskon Member 10% Aktif!</span>
          </div>
          <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
            - {formatRupiah(summary.discountAmount)}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-emerald-700">
          {memberName ? `${memberName} ` : 'Member '}
          memenuhi syarat belanja di atas {formatRupiah(MEMBERSHIP_MIN_SUBTOTAL)}. Diskon 10% otomatis diterapkan.
        </p>
      </div>
    );
  }

  if (summary.reason === 'below_threshold') {
    return (
      <div className="rounded-xl border border-emerald-200/80 bg-white px-3.5 py-2.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <Award className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Diskon Member (0%)</span>
          </div>
          <span className="text-[11px] font-medium text-slate-500">
            Syarat &gt; {formatRupiah(MEMBERSHIP_MIN_SUBTOTAL)}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          {summary.subtotal === MEMBERSHIP_MIN_SUBTOTAL ? (
            <>
              Subtotal tepat {formatRupiah(MEMBERSHIP_MIN_SUBTOTAL)} belum mendapat diskon. Tambah minimal{' '}
              <span className="font-semibold text-emerald-700">Rp1</span> lagi untuk diskon 10%.
            </>
          ) : (
            <>
              Tambah belanja{' '}
              <span className="font-semibold text-emerald-700 tabular-nums">
                {formatRupiah(summary.remainingForDiscount)}
              </span>{' '}
              lagi (lebih dari {formatRupiah(MEMBERSHIP_MIN_SUBTOTAL)}) untuk mendapatkan diskon 10%.
            </>
          )}
        </p>
      </div>
    );
  }

  if (summary.reason === 'inactive_member') {
    return (
      <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-800">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div>
          <p className="font-semibold">Status Member Tidak Aktif (Diskon 0%)</p>
          <p className="mt-0.5 text-[11px] text-amber-700">
            Hanya member dengan status Active yang berhak menerima diskon 10%.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 text-xs text-slate-600">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
      <p className="text-[11px] leading-relaxed">
        <span className="font-semibold text-slate-700">Non-Member (Diskon 0%):</span>{' '}
        Pilih atau daftarkan member untuk memperoleh diskon 10% pada subtotal di atas{' '}
        {formatRupiah(MEMBERSHIP_MIN_SUBTOTAL)}.
      </p>
    </div>
  );
}
