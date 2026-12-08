'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  Edit3,
  Eye,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pemasok } from '@/types';
import { formatDateOnly, formatRupiah } from '@/lib/utils';

export default function SuppliersPage() {
  const { suppliers, purchases, addSupplier, updateSupplier, deleteSupplier } = useSmartMart();

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Pemasok | null>(null);

  const [namaPemasok, setNamaPemasok] = useState('');
  const [namaKontak, setNamaKontak] = useState('');
  const [noTelepon, setNoTelepon] = useState('');
  const [email, setEmail] = useState('');
  const [alamat, setAlamat] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [detailSupplier, setDetailSupplier] = useState<Pemasok | null>(null);
  const [deletingSupplier, setDeletingSupplier] = useState<Pemasok | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(
      (s) =>
        s.nama_pemasok.toLowerCase().includes(q) ||
        s.nama_kontak.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.no_telepon.toLowerCase().includes(q)
    );
  }, [search, suppliers]);

  const openAdd = () => {
    setEditing(null);
    setNamaPemasok('');
    setNamaKontak('');
    setNoTelepon('');
    setEmail('');
    setAlamat('');
    setErrorMsg('');
    setFormOpen(true);
  };

  const openEdit = (sup: Pemasok) => {
    setEditing(sup);
    setNamaPemasok(sup.nama_pemasok);
    setNamaKontak(sup.nama_kontak);
    setNoTelepon(sup.no_telepon);
    setEmail(sup.email);
    setAlamat(sup.alamat);
    setErrorMsg('');
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const payload = {
      nama_pemasok: namaPemasok,
      nama_kontak: namaKontak,
      no_telepon: noTelepon,
      email,
      alamat,
    };
    const res = editing
      ? await updateSupplier(editing.id_pemasok, payload)
      : await addSupplier(payload);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Gagal menyimpan data pemasok.');
      return;
    }
    setFormOpen(false);
  };

  const supplierPurchases = useMemo(
    () =>
      detailSupplier
        ? purchases.filter((p) => p.id_pemasok === detailSupplier.id_pemasok)
        : [],
    [detailSupplier, purchases]
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Pemasok"
          value={suppliers.length}
          helper="Mitra distribusi terdaftar"
          icon={Truck}
          tone="emerald"
        />
        <StatCard
          label="Faktur Pembelian"
          value={purchases.length}
          helper="Total transaksi pengadaan"
          icon={ShoppingBag}
          tone="sky"
        />
        <StatCard
          label="Total Nilai Pengadaan"
          value={formatRupiah(purchases.reduce((sum, p) => sum + p.total_pembelian, 0))}
          helper="Akumulasi seluruh pemasok"
          icon={ShoppingBag}
          tone="slate"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pemasok, kontak, atau email..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Tambah Pemasok
        </Button>
      </div>

      <Card>
        {filtered.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="Pemasok tidak ditemukan"
            description="Tambahkan mitra pemasok baru atau sesuaikan kata kunci pencarian Anda."
            action={
              <Button variant="secondary" onClick={openAdd}>
                <Plus className="h-4 w-4" />
                Tambah Pemasok
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Nama Pemasok</th>
                  <th className="px-4 py-3.5">Kontak PIC</th>
                  <th className="px-4 py-3.5">Telepon & Email</th>
                  <th className="px-4 py-3.5">Alamat</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((sup) => (
                  <tr key={sup.id_pemasok} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{sup.nama_pemasok}</p>
                      <p className="text-xs text-slate-400">ID #{sup.id_pemasok}</p>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-700">{sup.nama_kontak}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <p>{sup.no_telepon}</p>
                      <p className="text-slate-400">{sup.email}</p>
                    </td>
                    <td className="px-4 py-3.5 max-w-xs truncate text-xs text-slate-500">
                      {sup.alamat}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDetailSupplier(sup)}
                          aria-label={`Detail ${sup.nama_pemasok}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(sup)}
                          aria-label={`Edit ${sup.nama_pemasok}`}
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-600 hover:bg-rose-50"
                          onClick={() => setDeletingSupplier(sup)}
                          aria-label={`Hapus ${sup.nama_pemasok}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Data Pemasok' : 'Tambah Pemasok Baru'}
        subtitle="Lengkapi informasi kontak dan alamat perusahaan pemasok"
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Batal
            </Button>
            <Button type="submit" form="supplier-form">
              {editing ? 'Simpan Perubahan' : 'Tambah Pemasok'}
            </Button>
          </>
        }
      >
        <form id="supplier-form" onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Nama Pemasok *
              </label>
              <input
                type="text"
                value={namaPemasok}
                onChange={(e) => setNamaPemasok(e.target.value)}
                placeholder="PT Sumber Makmur"
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Nama Kontak (PIC) *
              </label>
              <input
                type="text"
                value={namaKontak}
                onChange={(e) => setNamaKontak(e.target.value)}
                placeholder="Nama penanggung jawab"
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                No. Telepon *
              </label>
              <input
                type="text"
                value={noTelepon}
                onChange={(e) => setNoTelepon(e.target.value)}
                placeholder="021-5550192"
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Email *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="order@perusahaan.co.id"
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Alamat Lengkap *
            </label>
            <textarea
              rows={3}
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              placeholder="Alamat gudang atau kantor pemasok..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </form>
      </Modal>

      {/* Supplier Detail Modal */}
      <Modal
        open={Boolean(detailSupplier)}
        onClose={() => setDetailSupplier(null)}
        title={detailSupplier?.nama_pemasok ?? 'Detail Pemasok'}
        subtitle={`Kontak PIC: ${detailSupplier?.nama_kontak ?? '-'}`}
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setDetailSupplier(null)}>
            Tutup
          </Button>
        }
      >
        {detailSupplier && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
              <div className="flex items-center gap-2.5 text-slate-700">
                <Phone className="h-4 w-4 text-emerald-600" />
                <span>{detailSupplier.no_telepon}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <Mail className="h-4 w-4 text-emerald-600" />
                <span>{detailSupplier.email}</span>
              </div>
              <div className="flex items-start gap-2.5 text-slate-700 sm:col-span-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{detailSupplier.alamat}</span>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Riwayat Faktur Pembelian ({supplierPurchases.length})
              </h4>
              {supplierPurchases.length === 0 ? (
                <p className="rounded-xl border border-slate-200 px-4 py-6 text-center text-xs text-slate-500">
                  Belum ada transaksi pembelian dari pemasok ini.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {supplierPurchases.map((pur) => (
                    <Link
                      key={pur.id_pembelian}
                      href={`/purchases/${pur.id_pembelian}`}
                      onClick={() => setDetailSupplier(null)}
                      className="flex items-center justify-between px-4 py-3 hover:bg-emerald-50/40 transition-colors"
                    >
                      <div>
                        <p className="font-semibold text-emerald-700">{pur.no_faktur}</p>
                        <p className="text-xs text-slate-400">
                          {formatDateOnly(pur.tanggal_pembelian)}
                        </p>
                      </div>
                      <span className="font-semibold text-emerald-700 tabular-nums">
                        {formatRupiah(pur.total_pembelian)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <Modal
        open={Boolean(deletingSupplier)}
        onClose={() => setDeletingSupplier(null)}
        title="Hapus Pemasok"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeletingSupplier(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (deletingSupplier) await deleteSupplier(deletingSupplier.id_pemasok);
                setDeletingSupplier(null);
              }}
            >
              Hapus Pemasok
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Apakah Anda yakin ingin menghapus pemasok{' '}
          <span className="font-semibold text-slate-900">
            {deletingSupplier?.nama_pemasok}
          </span>
          ?
        </p>
      </Modal>
    </div>
  );
}
