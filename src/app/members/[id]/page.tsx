'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Calendar,
  Edit3,
  MapPin,
  Phone,
  ReceiptText,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { Card, CardHeader } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { MemberBadge } from '@/components/members/MemberBadge';
import { MemberCustomer, MembershipStatus } from '@/types';
import { formatMemberId, MEMBERSHIP_MIN_SUBTOTAL } from '@/lib/membership';
import { formatDateOnly, formatDateTime, formatNumber, formatRupiah } from '@/lib/utils';

function InlineEditMemberModal({
  member,
  onClose,
}: {
  member: MemberCustomer;
  onClose: () => void;
}) {
  const { updateMember } = useSmartMart();
  const [namaPelanggan, setNamaPelanggan] = useState(member.nama_pelanggan);
  const [noTelepon, setNoTelepon] = useState(member.no_telepon ?? '');
  const [alamat, setAlamat] = useState(member.alamat ?? '');
  const [membershipStatus, setMembershipStatus] = useState<MembershipStatus>(
    member.membership_status ?? 'Active'
  );
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const res = await updateMember(member.id_pelanggan, {
      nama_pelanggan: namaPelanggan,
      no_telepon: noTelepon,
      alamat,
      membership_status: membershipStatus,
    });
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Gagal menyimpan perubahan.');
      return;
    }
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Edit Informasi Member"
      subtitle={`Member ID: ${formatMemberId(member.id_pelanggan)}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="member-detail-edit-form">
            Simpan Perubahan
          </Button>
        </>
      }
    >
      <form id="member-detail-edit-form" onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Nama Pelanggan *
          </label>
          <input
            type="text"
            value={namaPelanggan}
            onChange={(e) => setNamaPelanggan(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Nomor Telepon *
          </label>
          <input
            type="tel"
            value={noTelepon}
            onChange={(e) => setNoTelepon(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Status Membership *
          </label>
          <select
            value={membershipStatus}
            onChange={(e) => setMembershipStatus(e.target.value as MembershipStatus)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none"
          >
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Alamat (Opsional)
          </label>
          <textarea
            rows={2}
            value={alamat}
            onChange={(e) => setAlamat(e.target.value)}
            className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </form>
    </Modal>
  );
}

export default function MemberDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const memberId = Number(params.id);

  const { members, sales, cashiers, saleDiscountMeta, deleteMember } = useSmartMart();

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const member = useMemo(
    () => members.find((m) => m.id_pelanggan === memberId) ?? null,
    [memberId, members]
  );

  const memberSales = useMemo(() => {
    if (!member) return [];
    return sales
      .filter((s) => s.id_pelanggan === member.id_pelanggan)
      .sort(
        (a, b) =>
          new Date(b.tanggal_penjualan).getTime() - new Date(a.tanggal_penjualan).getTime()
      );
  }, [member, sales]);

  if (!member) {
    return (
      <Card>
        <EmptyState
          icon={Award}
          title="Member tidak ditemukan"
          description="Data member yang Anda buka tidak ditemukan atau belum terdaftar sebagai member."
          action={
            <Link href="/members">
              <Button>
                <ArrowLeft className="h-4 w-4" />
                Kembali ke Daftar Members
              </Button>
            </Link>
          }
        />
      </Card>
    );
  }

  const totalTransactions = memberSales.length;
  const totalSpending = memberSales.reduce((sum, s) => sum + s.total_harga, 0);
  const averageSpending =
    totalTransactions > 0 ? Math.round(totalSpending / totalTransactions) : 0;

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/members">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Daftar Members
          </Button>
        </Link>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
            <Edit3 className="h-4 w-4" />
            Edit Member
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-rose-600 border-rose-200 hover:bg-rose-50"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
            Hapus
          </Button>
        </div>
      </div>

      {/* Member Overview Card */}
      <Card>
        <CardHeader
          title={member.nama_pelanggan}
          subtitle={`Member ID: ${formatMemberId(member.id_pelanggan)}`}
          action={
            <MemberBadge isMember={member.is_member} status={member.membership_status} />
          }
        />
        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Award className="h-3.5 w-3.5 text-emerald-600" />
              <span>Member ID</span>
            </div>
            <p className="mt-1 font-mono text-sm font-bold text-slate-900">
              {formatMemberId(member.id_pelanggan)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Phone className="h-3.5 w-3.5 text-emerald-600" />
              <span>Nomor Telepon</span>
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {member.no_telepon || '-'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Calendar className="h-3.5 w-3.5 text-emerald-600" />
              <span>Tanggal Registrasi</span>
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {member.registration_date ? formatDateOnly(member.registration_date) : '-'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              <span>Benefit Membership</span>
            </div>
            <p className="mt-1 text-xs font-semibold text-emerald-700">
              {member.membership_status === 'Active'
                ? `Diskon 10% (> ${formatRupiah(MEMBERSHIP_MIN_SUBTOTAL)})`
                : 'Tidak aktif (0% diskon)'}
            </p>
          </div>
        </div>

        {member.alamat && (
          <div className="border-t border-slate-100 px-5 py-3.5 flex items-center gap-2 text-xs text-slate-600">
            <MapPin className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{member.alamat}</span>
          </div>
        )}
      </Card>

      {/* Transaction Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Transaksi"
          value={formatNumber(totalTransactions)}
          helper="Riwayat transaksi tercatat"
          icon={ReceiptText}
          tone="sky"
        />
        <StatCard
          label="Total Belanja"
          value={formatRupiah(totalSpending)}
          helper="Akumulasi nilai transaksi"
          icon={Wallet}
          tone="emerald"
        />
        <StatCard
          label="Rata-rata per Transaksi"
          value={formatRupiah(averageSpending)}
          helper="Nilai rata-rata struk"
          icon={TrendingUp}
          tone="slate"
        />
      </div>

      {/* Member Transaction History Table */}
      <Card>
        <CardHeader
          title="Riwayat Transaksi Member"
          subtitle="Statistik transaksi berdasarkan data penjualan SmartMart"
        />
        {memberSales.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="Belum ada transaksi"
            description="Member ini belum tercatat melakukan transaksi penjualan."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Nomor Struk</th>
                  <th className="px-4 py-3.5">Tanggal</th>
                  <th className="px-4 py-3.5">Kasir</th>
                  <th className="px-4 py-3.5">Metode</th>
                  <th className="px-4 py-3.5 text-right">Diskon Member</th>
                  <th className="px-5 py-3.5 text-right">Total Akhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {memberSales.map((sale) => {
                  const cashier = cashiers.find((c) => c.id_kasir === sale.id_kasir);
                  const discount = saleDiscountMeta[sale.id_penjualan];
                  return (
                    <tr key={sale.id_penjualan} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-900">
                        {sale.no_struk}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {formatDateTime(sale.tanggal_penjualan)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        {cashier?.nama_kasir ?? '-'}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="success">{sale.metode_pembayaran}</Badge>
                      </td>
                      <td className="px-4 py-3.5 text-right text-xs tabular-nums">
                        {discount?.is_member_discount ? (
                          <span className="font-semibold text-emerald-700">
                            - {formatRupiah(discount.discount_amount)}
                          </span>
                        ) : (
                          <span className="text-slate-400">Rp0</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right font-bold text-slate-900 tabular-nums">
                        {formatRupiah(sale.total_harga)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {editOpen && (
        <InlineEditMemberModal member={member} onClose={() => setEditOpen(false)} />
      )}

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Hapus Data Member"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Batal
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                const res = await deleteMember(member.id_pelanggan);
                setDeleteOpen(false);
                if (res.ok) {
                  router.push('/members');
                }
              }}
            >
              Hapus Member
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Apakah Anda yakin ingin menghapus data member{' '}
          <span className="font-semibold text-slate-900">{member.nama_pelanggan}</span>?
        </p>
      </Modal>
    </div>
  );
}
