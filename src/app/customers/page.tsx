'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Edit3,
  Eye,
  MapPin,
  Phone,
  Plus,
  ReceiptText,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { MemberBadge } from '@/components/members/MemberBadge';
import { Pelanggan } from '@/types';
import { formatDateTime, formatRupiah } from '@/lib/utils';

export default function CustomersPage() {
  const {
    customers,
    customerMemberships,
    sales,
    addCustomer,
    updateCustomer,
    deleteCustomer,
  } = useSmartMart();

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Pelanggan | null>(null);

  const [namaPelanggan, setNamaPelanggan] = useState('');
  const [noTelepon, setNoTelepon] = useState('');
  const [alamat, setAlamat] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [detailCustomer, setDetailCustomer] = useState<Pelanggan | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState<Pelanggan | null>(null);

  const customerStats = useMemo(() => {
    const map = new Map<number, { count: number; total: number }>();
    for (const s of sales) {
      if (!s.id_pelanggan) continue;
      const cur = map.get(s.id_pelanggan) ?? { count: 0, total: 0 };
      map.set(s.id_pelanggan, { count: cur.count + 1, total: cur.total + s.total_harga });
    }
    return map;
  }, [sales]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.nama_pelanggan.toLowerCase().includes(q) ||
        (c.no_telepon ?? '').toLowerCase().includes(q) ||
        (c.alamat ?? '').toLowerCase().includes(q)
    );
  }, [customers, search]);

  const openAdd = () => {
    setEditing(null);
    setNamaPelanggan('');
    setNoTelepon('');
    setAlamat('');
    setErrorMsg('');
    setFormOpen(true);
  };

  const openEdit = (cust: Pelanggan) => {
    setEditing(cust);
    setNamaPelanggan(cust.nama_pelanggan);
    setNoTelepon(cust.no_telepon ?? '');
    setAlamat(cust.alamat ?? '');
    setErrorMsg('');
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const payload = {
      nama_pelanggan: namaPelanggan,
      no_telepon: noTelepon,
      alamat,
    };
    const res = editing
      ? await updateCustomer(editing.id_pelanggan, payload)
      : await addCustomer(payload);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Gagal menyimpan data pelanggan.');
      return;
    }
    setFormOpen(false);
  };

  const customerSales = useMemo(
    () =>
      detailCustomer
        ? sales.filter((s) => s.id_pelanggan === detailCustomer.id_pelanggan)
        : [],
    [detailCustomer, sales]
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Pelanggan"
          value={customers.length}
          helper="Data member terdaftar"
          icon={Users}
          tone="emerald"
        />
        <StatCard
          label="Pelanggan Aktif Belanja"
          value={Array.from(customerStats.values()).filter((s) => s.count > 0).length}
          helper="Memiliki riwayat transaksi"
          icon={ReceiptText}
          tone="sky"
        />
        <StatCard
          label="Total Belanja Member"
          value={formatRupiah(
            Array.from(customerStats.values()).reduce((sum, s) => sum + s.total, 0)
          )}
          helper="Akumulasi transaksi pelanggan"
          icon={ReceiptText}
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
            placeholder="Cari nama pelanggan, telepon, atau alamat..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Tambah Pelanggan
        </Button>
      </div>

      <Card>
        {filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Pelanggan tidak ditemukan"
            description="Tambahkan pelanggan baru atau sesuaikan kata kunci pencarian."
            action={
              <Button variant="secondary" onClick={openAdd}>
                <Plus className="h-4 w-4" />
                Tambah Pelanggan
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Nama Pelanggan</th>
                  <th className="px-4 py-3.5">No. Telepon</th>
                  <th className="px-4 py-3.5">Alamat</th>
                  <th className="px-4 py-3.5 text-center">Transaksi</th>
                  <th className="px-4 py-3.5 text-right">Total Belanja</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((cust) => {
                  const stats = customerStats.get(cust.id_pelanggan) ?? { count: 0, total: 0 };
                  return (
                    <tr key={cust.id_pelanggan} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-semibold text-slate-900">{cust.nama_pelanggan}</p>
                          {customerMemberships[cust.id_pelanggan]?.is_member && (
                            <MemberBadge
                              isMember
                              status={
                                customerMemberships[cust.id_pelanggan]?.membership_status
                              }
                              compact
                            />
                          )}
                        </div>
                        <p className="text-xs text-slate-400">ID #{cust.id_pelanggan}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {cust.no_telepon || <span className="italic text-slate-400">-</span>}
                      </td>
                      <td className="px-4 py-3.5 max-w-xs truncate text-xs text-slate-500">
                        {cust.alamat || <span className="italic text-slate-400">-</span>}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <Badge variant={stats.count > 0 ? 'success' : 'neutral'}>
                          {stats.count}x
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                        {formatRupiah(stats.total)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDetailCustomer(cust)}
                            aria-label={`Detail ${cust.nama_pelanggan}`}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(cust)}
                            aria-label={`Edit ${cust.nama_pelanggan}`}
                          >
                            <Edit3 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-rose-600 hover:bg-rose-50"
                            onClick={() => setDeletingCustomer(cust)}
                            aria-label={`Hapus ${cust.nama_pelanggan}`}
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
        )}
      </Card>

      {/* Form Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Pelanggan' : 'Tambah Pelanggan Baru'}
        subtitle="Nomor telepon dan alamat bersifat opsional"
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Batal
            </Button>
            <Button type="submit" form="customer-form">
              {editing ? 'Simpan Perubahan' : 'Tambah Pelanggan'}
            </Button>
          </>
        }
      >
        <form id="customer-form" onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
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
              placeholder="Contoh: Budi Santoso"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              No. Telepon (Opsional)
            </label>
            <input
              type="text"
              value={noTelepon}
              onChange={(e) => setNoTelepon(e.target.value)}
              placeholder="0812-xxxx-xxxx"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Alamat (Opsional)
            </label>
            <textarea
              rows={3}
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              placeholder="Alamat tempat tinggal pelanggan..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={Boolean(detailCustomer)}
        onClose={() => setDetailCustomer(null)}
        title={detailCustomer?.nama_pelanggan ?? 'Detail Pelanggan'}
        subtitle={`Pelanggan #${detailCustomer?.id_pelanggan ?? ''}`}
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setDetailCustomer(null)}>
            Tutup
          </Button>
        }
      >
        {detailCustomer && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
              <div className="flex items-center gap-2.5 text-slate-700">
                <Phone className="h-4 w-4 text-emerald-600" />
                <span>{detailCustomer.no_telepon || 'Tidak ada no. telepon'}</span>
              </div>
              <div className="flex items-center justify-start sm:justify-end">
                <MemberBadge
                  isMember={customerMemberships[detailCustomer.id_pelanggan]?.is_member}
                  status={
                    customerMemberships[detailCustomer.id_pelanggan]?.membership_status
                  }
                />
              </div>
              <div className="flex items-start gap-2.5 text-slate-700 sm:col-span-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{detailCustomer.alamat || 'Tidak ada alamat'}</span>
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Riwayat Belanja ({customerSales.length} Transaksi)
              </h4>
              {customerSales.length === 0 ? (
                <p className="rounded-xl border border-slate-200 px-4 py-6 text-center text-xs text-slate-500">
                  Pelanggan ini belum memiliki riwayat transaksi.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {customerSales.map((sale) => (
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
        )}
      </Modal>

      {/* Delete Confirmation */}
      <Modal
        open={Boolean(deletingCustomer)}
        onClose={() => setDeletingCustomer(null)}
        title="Hapus Pelanggan"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeletingCustomer(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (deletingCustomer) await deleteCustomer(deletingCustomer.id_pelanggan);
                setDeletingCustomer(null);
              }}
            >
              Hapus Pelanggan
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Apakah Anda yakin ingin menghapus data pelanggan{' '}
          <span className="font-semibold text-slate-900">
            {deletingCustomer?.nama_pelanggan}
          </span>
          ?
        </p>
      </Modal>
    </div>
  );
}
