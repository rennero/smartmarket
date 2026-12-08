'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ShieldOff,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { MemberSearch } from '@/components/members/MemberSearch';
import { MemberDataTable } from '@/components/members/MemberDataTable';
import { MemberDetailModal } from '@/components/members/MemberDetailModal';
import { MemberRegistrationModal } from '@/components/members/MemberRegistrationModal';
import { MemberCustomer, MembershipStatus } from '@/types';
import { formatMemberId, normalizePhoneNumber } from '@/lib/membership';
import { formatNumber, formatRupiah } from '@/lib/utils';

interface EditMemberModalProps {
  member: MemberCustomer;
  onClose: () => void;
}

function EditMemberModal({ member, onClose }: EditMemberModalProps) {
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
      setErrorMsg(res.error ?? 'Gagal memperbarui data member.');
      return;
    }
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Edit Data Member"
      subtitle={`Member ID: ${formatMemberId(member.id_pelanggan)}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="edit-member-form">
            Simpan Perubahan
          </Button>
        </>
      }
    >
      <form id="edit-member-form" onSubmit={handleSubmit} className="space-y-4">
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
            onChange={(e) => {
              setNamaPelanggan(e.target.value);
              setErrorMsg('');
            }}
            className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Nomor Telepon *
          </label>
          <input
            type="tel"
            value={noTelepon}
            onChange={(e) => {
              setNoTelepon(e.target.value);
              setErrorMsg('');
            }}
            className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Status Membership *
          </label>
          <select
            value={membershipStatus}
            onChange={(e) => setMembershipStatus(e.target.value as MembershipStatus)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="Active">Active (Berhak Diskon 10% &gt; Rp200.000)</option>
            <option value="Inactive">Inactive (Nonaktif sementara)</option>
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
            placeholder="Alamat domisili member..."
            className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
      </form>
    </Modal>
  );
}

export default function MembersPage() {
  const { members, sales, deleteMember } = useSmartMart();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MembershipStatus>('all');
  const [registerOpen, setRegisterOpen] = useState(false);
  const [detailMember, setDetailMember] = useState<MemberCustomer | null>(null);
  const [editingMember, setEditingMember] = useState<MemberCustomer | null>(null);
  const [deletingMember, setDeletingMember] = useState<MemberCustomer | null>(null);

  const statsByMemberId = useMemo(() => {
    const map = new Map<number, { count: number; total: number }>();
    for (const s of sales) {
      if (!s.id_pelanggan) continue;
      const cur = map.get(s.id_pelanggan) ?? { count: 0, total: 0 };
      map.set(s.id_pelanggan, { count: cur.count + 1, total: cur.total + s.total_harga });
    }
    return map;
  }, [sales]);

  const activeCount = useMemo(
    () => members.filter((m) => m.membership_status === 'Active').length,
    [members]
  );

  const inactiveCount = members.length - activeCount;

  const totalMemberSpending = useMemo(() => {
    let sum = 0;
    for (const m of members) {
      sum += statsByMemberId.get(m.id_pelanggan)?.total ?? 0;
    }
    return sum;
  }, [members, statsByMemberId]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = normalizePhoneNumber(q);

    return members.filter((m) => {
      const matchStatus =
        statusFilter === 'all' || (m.membership_status ?? 'Active') === statusFilter;
      if (!matchStatus) return false;
      if (!q) return true;

      const matchName = m.nama_pelanggan.toLowerCase().includes(q);
      const matchId = formatMemberId(m.id_pelanggan).toLowerCase().includes(q);
      const matchPhone =
        (m.no_telepon ?? '').toLowerCase().includes(q) ||
        (qDigits.length >= 3 &&
          m.no_telepon !== undefined &&
          normalizePhoneNumber(m.no_telepon).includes(qDigits));

      return matchName || matchId || matchPhone;
    });
  }, [members, search, statusFilter]);

  const detailMemberSales = useMemo(
    () =>
      detailMember
        ? sales.filter((s) => s.id_pelanggan === detailMember.id_pelanggan)
        : [],
    [detailMember, sales]
  );

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Member Terdaftar"
          value={formatNumber(members.length)}
          helper="Seluruh anggota loyalty SmartMart"
          icon={Award}
          tone="slate"
          onClick={() => setStatusFilter('all')}
        />
        <StatCard
          label="Member Aktif"
          value={formatNumber(activeCount)}
          helper="Berhak diskon 10% > Rp200.000"
          icon={CheckCircle2}
          tone="emerald"
          onClick={() => setStatusFilter('Active')}
        />
        <StatCard
          label="Member Nonaktif"
          value={formatNumber(inactiveCount)}
          helper="Keanggotaan sedang nonaktif"
          icon={ShieldOff}
          tone="amber"
          onClick={() => setStatusFilter('Inactive')}
        />
        <StatCard
          label="Total Belanja Member"
          value={formatRupiah(totalMemberSpending)}
          helper="Akumulasi dari data penjualan"
          icon={Wallet}
          tone="sky"
        />
      </div>

      {/* Filter & Register Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <MemberSearch
              value={search}
              onChange={setSearch}
              placeholder="Cari Member ID, nama, atau nomor telepon..."
              className="flex-1 max-w-md"
            />
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | MembershipStatus)
              }
              aria-label="Filter status membership"
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">Semua Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <Button onClick={() => setRegisterOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Daftarkan Member
          </Button>
        </div>
      </Card>

      {/* Members Table */}
      <Card>
        <MemberDataTable
          members={filteredMembers}
          statsByMemberId={statsByMemberId}
          onViewDetail={setDetailMember}
          onEdit={setEditingMember}
          onDelete={setDeletingMember}
          onRegisterNew={() => setRegisterOpen(true)}
        />
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-500">
          <span>
            Menampilkan {filteredMembers.length} dari {members.length} member terdaftar
          </span>
          <span className="text-emerald-700 font-medium">
            Benefit: Diskon 10% untuk subtotal &gt; Rp200.000
          </span>
        </div>
      </Card>

      {/* Register Modal */}
      <MemberRegistrationModal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
      />

      {/* Detail Modal */}
      <MemberDetailModal
        open={Boolean(detailMember)}
        onClose={() => setDetailMember(null)}
        member={detailMember}
        memberSales={detailMemberSales}
        onEdit={setEditingMember}
      />

      {/* Edit Modal */}
      {editingMember && (
        <EditMemberModal
          key={editingMember.id_pelanggan}
          member={editingMember}
          onClose={() => setEditingMember(null)}
        />
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deletingMember)}
        onClose={() => setDeletingMember(null)}
        title="Hapus Data Member"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeletingMember(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (deletingMember) await deleteMember(deletingMember.id_pelanggan);
                setDeletingMember(null);
              }}
            >
              Hapus Member
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Apakah Anda yakin ingin menghapus data member{' '}
          <span className="font-semibold text-slate-900">
            {deletingMember?.nama_pelanggan}
          </span>{' '}
          ({deletingMember ? formatMemberId(deletingMember.id_pelanggan) : ''})?
        </p>
      </Modal>
    </div>
  );
}
