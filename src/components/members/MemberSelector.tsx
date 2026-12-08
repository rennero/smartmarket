'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Phone, UserPlus, Users, X } from 'lucide-react';
import { MemberCustomer } from '@/types';
import { Button } from '@/components/ui/Button';
import { MemberBadge } from '@/components/members/MemberBadge';
import { MemberSearch } from '@/components/members/MemberSearch';
import { formatMemberId, normalizePhoneNumber } from '@/lib/membership';
import { cn } from '@/lib/utils';

interface MemberSelectorProps {
  customers: MemberCustomer[];
  selectedCustomerId: number | null;
  onSelectCustomer: (customerId: number | null) => void;
  onOpenRegisterModal: (prefillQuery?: string) => void;
}

export function MemberSelector({
  customers,
  selectedCustomerId,
  onSelectCustomer,
  onOpenRegisterModal,
}: MemberSelectorProps) {
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id_pelanggan === selectedCustomerId) ?? null,
    [customers, selectedCustomerId]
  );

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qDigits = normalizePhoneNumber(q);

    const sorted = [...customers].sort((a, b) => {
      // Prioritize Active members at the top of search results
      const score = (c: MemberCustomer) =>
        c.is_member && c.membership_status === 'Active' ? 2 : c.is_member ? 1 : 0;
      return score(b) - score(a);
    });

    if (!q) return sorted.slice(0, 8);

    return sorted
      .filter((c) => {
        const matchName = c.nama_pelanggan.toLowerCase().includes(q);
        const matchPhone =
          (c.no_telepon ?? '').toLowerCase().includes(q) ||
          (qDigits.length >= 3 &&
            c.no_telepon !== undefined &&
            normalizePhoneNumber(c.no_telepon).includes(qDigits));
        const matchMemberId =
          c.is_member && formatMemberId(c.id_pelanggan).toLowerCase().includes(q);
        return matchName || matchPhone || matchMemberId;
      })
      .slice(0, 8);
  }, [customers, query]);

  const handlePick = (customerId: number | null) => {
    onSelectCustomer(customerId);
    setQuery('');
    setDropdownOpen(false);
  };

  return (
    <div ref={containerRef} className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <Users className="h-3.5 w-3.5 text-emerald-600" />
          Pelanggan / Member (Opsional)
        </label>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => onOpenRegisterModal(query.trim() || undefined)}
          className="h-7 px-2.5 text-[11px]"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Daftar Member
        </Button>
      </div>

      {/* Selected Member / Customer Card */}
      {selectedCustomer ? (
        <div
          className={cn(
            'flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5',
            selectedCustomer.is_member && selectedCustomer.membership_status === 'Active'
              ? 'border-emerald-200 bg-emerald-50/60'
              : selectedCustomer.is_member
                ? 'border-amber-200 bg-amber-50/60'
                : 'border-slate-200 bg-slate-50/80'
          )}
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-xs font-bold text-slate-900">
                {selectedCustomer.nama_pelanggan}
              </p>
              <MemberBadge
                isMember={selectedCustomer.is_member}
                status={selectedCustomer.membership_status}
                compact
              />
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
              {selectedCustomer.is_member && (
                <span className="font-mono font-semibold text-emerald-700">
                  {formatMemberId(selectedCustomer.id_pelanggan)}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3 w-3 text-slate-400" />
                {selectedCustomer.no_telepon || 'Tanpa nomor telepon'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handlePick(null)}
            title="Hapus pilihan pelanggan (kembali ke Walk-in)"
            aria-label="Hapus pilihan pelanggan"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <MemberSearch
            size="sm"
            value={query}
            onFocus={() => setDropdownOpen(true)}
            onChange={(val) => {
              setQuery(val);
              setDropdownOpen(true);
            }}
            placeholder="Cari member (nama / no. HP) atau biarkan Walk-in..."
          />

          {dropdownOpen && (
            <div className="absolute right-0 left-0 top-10 z-30 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
              <button
                type="button"
                onClick={() => handlePick(null)}
                className="flex w-full items-center justify-between border-b border-slate-100 px-3 py-2 text-left text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <span className="font-medium">Pelanggan Umum (Non-Member / Walk-in)</span>
                <span className="text-[10px] text-slate-400">Tanpa diskon</span>
              </button>

              {filteredCustomers.length === 0 ? (
                <div className="p-3 text-center">
                  <p className="text-xs text-slate-500">
                    Member &ldquo;{query}&rdquo; tidak ditemukan.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      onOpenRegisterModal(query.trim());
                    }}
                    className="mt-2 inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                  >
                    <Award className="h-3.5 w-3.5" />
                    Daftarkan &ldquo;{query}&rdquo; sebagai Member
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {filteredCustomers.map((cust) => (
                    <li key={cust.id_pelanggan}>
                      <button
                        type="button"
                        onClick={() => handlePick(cust.id_pelanggan)}
                        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-emerald-50/60 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-800">
                            {cust.nama_pelanggan}
                          </p>
                          <p className="truncate text-[11px] text-slate-400">
                            {cust.is_member ? `${formatMemberId(cust.id_pelanggan)} • ` : ''}
                            {cust.no_telepon || 'Tanpa no. telepon'}
                          </p>
                        </div>
                        <MemberBadge
                          isMember={cust.is_member}
                          status={cust.membership_status}
                          compact
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
