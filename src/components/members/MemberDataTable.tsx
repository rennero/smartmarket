'use client';

import React from 'react';
import Link from 'next/link';
import { Award, Edit3, ExternalLink, Eye, Trash2 } from 'lucide-react';
import { MemberCustomer } from '@/types';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { MemberBadge } from '@/components/members/MemberBadge';
import { formatMemberId } from '@/lib/membership';
import { formatDateOnly, formatRupiah } from '@/lib/utils';

interface MemberStats {
  count: number;
  total: number;
}

interface MemberDataTableProps {
  members: MemberCustomer[];
  statsByMemberId: Map<number, MemberStats>;
  onViewDetail: (member: MemberCustomer) => void;
  onEdit: (member: MemberCustomer) => void;
  onDelete: (member: MemberCustomer) => void;
  onRegisterNew?: () => void;
}

export function MemberDataTable({
  members,
  statsByMemberId,
  onViewDetail,
  onEdit,
  onDelete,
  onRegisterNew,
}: MemberDataTableProps) {
  if (members.length === 0) {
    return (
      <EmptyState
        icon={Award}
        title="Data member tidak ditemukan"
        description="Sesuaikan pencarian atau filter status, atau daftarkan member baru."
        action={
          onRegisterNew ? (
            <Button variant="secondary" onClick={onRegisterNew}>
              Daftarkan Member Baru
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-5 py-3.5">Member ID</th>
            <th className="px-4 py-3.5">Nama Pelanggan</th>
            <th className="px-4 py-3.5">No. Telepon</th>
            <th className="px-4 py-3.5">Tanggal Daftar</th>
            <th className="px-4 py-3.5 text-center">Status</th>
            <th className="px-4 py-3.5 text-right">Total Belanja</th>
            <th className="px-5 py-3.5 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {members.map((member) => {
            const stats = statsByMemberId.get(member.id_pelanggan) ?? { count: 0, total: 0 };
            return (
              <tr
                key={member.id_pelanggan}
                className="hover:bg-slate-50/70 transition-colors"
              >
                <td className="px-5 py-3.5 font-mono text-xs font-semibold">
                  <Link
                    href={`/members/${member.id_pelanggan}`}
                    className="text-emerald-700 hover:underline"
                  >
                    {formatMemberId(member.id_pelanggan)}
                  </Link>
                </td>
                <td className="px-4 py-3.5">
                  <p className="font-semibold text-slate-900">{member.nama_pelanggan}</p>
                  <p className="text-xs text-slate-400">
                    {stats.count} transaksi tercatat
                  </p>
                </td>
                <td className="px-4 py-3.5 text-xs font-medium text-slate-700 tabular-nums">
                  {member.no_telepon || '-'}
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-600">
                  {member.registration_date ? formatDateOnly(member.registration_date) : '-'}
                </td>
                <td className="px-4 py-3.5 text-center">
                  <MemberBadge
                    isMember={member.is_member}
                    status={member.membership_status}
                  />
                </td>
                <td className="px-4 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                  {formatRupiah(stats.total)}
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onViewDetail(member)}
                      title="Ringkasan detail"
                      aria-label={`Detail ${member.nama_pelanggan}`}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Link
                      href={`/members/${member.id_pelanggan}`}
                      title="Buka halaman detail member"
                    >
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Halaman detail ${member.nama_pelanggan}`}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(member)}
                      title="Edit member"
                      aria-label={`Edit ${member.nama_pelanggan}`}
                    >
                      <Edit3 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-rose-600 hover:bg-rose-50"
                      onClick={() => onDelete(member)}
                      title="Hapus member"
                      aria-label={`Hapus ${member.nama_pelanggan}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
