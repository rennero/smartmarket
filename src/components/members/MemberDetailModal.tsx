'use client';

import React from 'react';
import Link from 'next/link';
import {
  Calendar,
  ExternalLink,
  MapPin,
  Phone,
  ReceiptText,
  Wallet,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { MemberBadge } from '@/components/members/MemberBadge';
import { MemberCustomer, Penjualan } from '@/types';
import { formatMemberId } from '@/lib/membership';
import { formatDateOnly, formatDateTime, formatNumber, formatRupiah } from '@/lib/utils';

interface MemberDetailModalProps {
  open: boolean;
  onClose: () => void;
  member: MemberCustomer | null;
  memberSales: Penjualan[];
  onEdit?: (member: MemberCustomer) => void;
}

export function MemberDetailModal({
  open,
  onClose,
  member,
  memberSales,
  onEdit,
}: MemberDetailModalProps) {
  if (!member) return null;

  const totalSpending = memberSales.reduce((sum, s) => sum + s.total_harga, 0);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={member.nama_pelanggan}
      subtitle={`Member ID: ${formatMemberId(member.id_pelanggan)}`}
      size="lg"
      footer={
        <>
          <Link href={`/members/${member.id_pelanggan}`} onClick={onClose}>
            <Button variant="secondary">
              <ExternalLink className="h-4 w-4" />
              Buka Halaman Detail
            </Button>
          </Link>
          {onEdit && (
            <Button
              variant="outline"
              onClick={() => {
                onClose();
                onEdit(member);
              }}
            >
              Edit Member
            </Button>
          )}
          <Button variant="outline" onClick={onClose}>
            Tutup
          </Button>
        </>
      }
    >
      <div className="space-y-5 text-sm">
        {/* Member Profile Card */}
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="space-y-2 text-xs text-slate-700">
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-emerald-600" />
              <span className="font-medium">{member.no_telepon || '-'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-emerald-600" />
              <span>
                Terdaftar sejak:{' '}
                <span className="font-medium">
                  {member.registration_date ? formatDateOnly(member.registration_date) : '-'}
                </span>
              </span>
            </div>
            {member.alamat && (
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{member.alamat}</span>
              </div>
            )}
          </div>
          <MemberBadge isMember={member.is_member} status={member.membership_status} />
        </div>

        {/* Simulated Transaction Statistics */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <ReceiptText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Transaksi</p>
              <p className="text-lg font-bold text-slate-900 tabular-nums">
                {formatNumber(memberSales.length)} transaksi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Belanja</p>
              <p className="text-lg font-bold text-emerald-700 tabular-nums">
                {formatRupiah(totalSpending)}
              </p>
            </div>
          </div>
        </div>

        {/* Recent Transactions */}
        <div>
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Riwayat Transaksi Member ({memberSales.length})
          </h4>
          {memberSales.length === 0 ? (
            <p className="rounded-xl border border-slate-200 px-4 py-6 text-center text-xs text-slate-500">
              Member ini belum memiliki riwayat transaksi.
            </p>
          ) : (
            <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200">
              {memberSales.map((sale) => (
                <div
                  key={sale.id_penjualan}
                  className="flex items-center justify-between px-4 py-3"
                >
                  <div>
                    <p className="font-mono text-xs font-semibold text-slate-800">
                      {sale.no_struk}
                    </p>
                    <p className="text-xs text-slate-400">
                      {formatDateTime(sale.tanggal_penjualan)} • {sale.metode_pembayaran}
                    </p>
                  </div>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    {formatRupiah(sale.total_harga)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
