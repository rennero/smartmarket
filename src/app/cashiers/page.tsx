'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Edit3,
  Eye,
  Phone,
  Plus,
  Power,
  ReceiptText,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { ApiCashierRow, mapApiCashier } from '@/lib/mappers';
import { Kasir } from '@/types';
import { formatDateTime, formatRupiah } from '@/lib/utils';

interface CashierDetailState {
  cashier: Kasir;
  transactionCount: number;
  loading: boolean;
}

export default function CashiersPage() {
  const {
    cashiers,
    cashierTransactionCounts,
    sales,
    refreshCashiers,
    addCashier,
    updateCashier,
    toggleCashierStatus,
    deleteCashier,
  } = useSmartMart();

  const [search, setSearch] = useState('');
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyCashierId, setBusyCashierId] = useState<number | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Kasir | null>(null);

  const [kodeKasir, setKodeKasir] = useState('');
  const [namaKasir, setNamaKasir] = useState('');
  const [noTelepon, setNoTelepon] = useState('');
  const [statusAktif, setStatusAktif] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [detailState, setDetailState] = useState<CashierDetailState | null>(null);
  const [deletingCashier, setDeletingCashier] = useState<Kasir | null>(null);

  // Muat daftar kasir terbaru langsung dari database melalui GET /api/cashiers
  useEffect(() => {
    let active = true;
    refreshCashiers().then((res) => {
      if (!active) return;
      if (!res.ok) {
        setLoadError(res.error ?? 'Gagal memuat data kasir dari database.');
      } else {
        setLoadError('');
      }
      setIsLoadingList(false);
    });
    return () => {
      active = false;
    };
  }, [refreshCashiers]);

  const handleRetryLoad = useCallback(async () => {
    setIsLoadingList(true);
    setLoadError('');
    const res = await refreshCashiers();
    if (!res.ok) {
      setLoadError(res.error ?? 'Gagal memuat data kasir dari database.');
    }
    setIsLoadingList(false);
  }, [refreshCashiers]);

  const salesCountMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const s of sales) {
      map.set(s.id_kasir, (map.get(s.id_kasir) ?? 0) + 1);
    }
    return map;
  }, [sales]);

  const getTransactionCount = useCallback(
    (cashierId: number): number => {
      if (typeof cashierTransactionCounts[cashierId] === 'number') {
        return cashierTransactionCounts[cashierId];
      }
      return salesCountMap.get(cashierId) ?? 0;
    },
    [cashierTransactionCounts, salesCountMap]
  );

  const totalHandledReceipts = useMemo(() => {
    const sumFromDbCount = cashiers.reduce(
      (sum, c) => sum + getTransactionCount(c.id_kasir),
      0
    );
    return Math.max(sumFromDbCount, sales.length);
  }, [cashiers, getTransactionCount, sales.length]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return cashiers;
    return cashiers.filter(
      (c) =>
        c.nama_kasir.toLowerCase().includes(q) ||
        c.kode_kasir.toLowerCase().includes(q) ||
        (c.no_telepon ?? '').toLowerCase().includes(q)
    );
  }, [cashiers, search]);

  const generateNextCashierCode = () => {
    const used = new Set(cashiers.map((c) => c.kode_kasir.trim().toUpperCase()));
    let seq = cashiers.length + 1;
    let candidate = `KSR-${String(seq).padStart(3, '0')}`;
    while (used.has(candidate)) {
      seq += 1;
      candidate = `KSR-${String(seq).padStart(3, '0')}`;
    }
    return candidate;
  };

  const openAdd = () => {
    setEditing(null);
    setKodeKasir(generateNextCashierCode());
    setNamaKasir('');
    setNoTelepon('');
    setStatusAktif(true);
    setErrorMsg('');
    setFormOpen(true);
  };

  const openEdit = (cashier: Kasir) => {
    setEditing(cashier);
    setKodeKasir(cashier.kode_kasir);
    setNamaKasir(cashier.nama_kasir);
    setNoTelepon(cashier.no_telepon === '-' ? '' : cashier.no_telepon);
    setStatusAktif(cashier.status_aktif);
    setErrorMsg('');
    setFormOpen(true);
  };

  // Ambil detail terbaru berdasarkan ID melalui GET /api/cashiers/[id]
  const openDetail = async (cashier: Kasir) => {
    setDetailState({
      cashier,
      transactionCount: getTransactionCount(cashier.id_kasir),
      loading: true,
    });

    try {
      const res = await fetch(`/api/cashiers/${cashier.id_kasir}`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        setDetailState((prev) => (prev ? { ...prev, loading: false } : null));
        return;
      }
      const row = (await res.json()) as ApiCashierRow;
      const freshCashier = mapApiCashier(row);
      const freshCount =
        typeof row._count?.penjualan === 'number'
          ? row._count.penjualan
          : getTransactionCount(cashier.id_kasir);

      setDetailState((prev) =>
        prev && prev.cashier.id_kasir === cashier.id_kasir
          ? {
              cashier: freshCashier,
              transactionCount: freshCount,
              loading: false,
            }
          : prev
      );
    } catch {
      setDetailState((prev) => (prev ? { ...prev, loading: false } : null));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg('');
    setIsSubmitting(true);

    const payload = {
      kode_kasir: kodeKasir,
      nama_kasir: namaKasir,
      no_telepon: noTelepon,
      status_aktif: statusAktif,
    };

    const res = editing
      ? await updateCashier(editing.id_kasir, payload)
      : await addCashier(payload);

    setIsSubmitting(false);

    if (!res.ok) {
      setErrorMsg(res.error ?? 'Gagal menyimpan data kasir.');
      return;
    }
    setFormOpen(false);
  };

  const handleToggleStatus = async (cashierId: number) => {
    if (busyCashierId !== null) return;
    setBusyCashierId(cashierId);
    await toggleCashierStatus(cashierId);
    setBusyCashierId(null);
  };

  const handleConfirmDeactivate = async () => {
    if (!deletingCashier || busyCashierId !== null) return;
    setBusyCashierId(deletingCashier.id_kasir);
    await deleteCashier(deletingCashier.id_kasir);
    setBusyCashierId(null);
    setDeletingCashier(null);
  };

  const detailCashier = detailState?.cashier ?? null;

  const cashierSales = useMemo(
    () =>
      detailCashier ? sales.filter((s) => s.id_kasir === detailCashier.id_kasir) : [],
    [detailCashier, sales]
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Petugas Kasir"
          value={cashiers.length}
          helper="Terdaftar dalam sistem"
          icon={UserCheck}
          tone="slate"
        />
        <StatCard
          label="Kasir Aktif"
          value={cashiers.filter((c) => c.status_aktif).length}
          helper="Dapat melayani transaksi POS"
          icon={UserCheck}
          tone="emerald"
        />
        <StatCard
          label="Total Struk Dilayani"
          value={totalHandledReceipts}
          helper="Seluruh transaksi penjualan"
          icon={ReceiptText}
          tone="sky"
        />
      </div>

      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => void handleRetryLoad()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Muat Ulang
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode kasir, nama petugas, atau telepon..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Tambah Kasir
        </Button>
      </div>

      <Card>
        {isLoadingList && cashiers.length === 0 ? (
          <div className="px-6 py-14 text-center text-sm text-slate-500">
            Memuat data kasir dari database...
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={UserCheck}
            title="Petugas kasir tidak ditemukan"
            description="Tambahkan petugas kasir baru atau ubah kata kunci pencarian."
            action={
              <Button variant="secondary" onClick={openAdd}>
                <Plus className="h-4 w-4" />
                Tambah Kasir
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Kode Kasir</th>
                  <th className="px-4 py-3.5">Nama Petugas</th>
                  <th className="px-4 py-3.5">No. Telepon</th>
                  <th className="px-4 py-3.5 text-center">Transaksi</th>
                  <th className="px-4 py-3.5 text-center">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((cashier) => {
                  const txCount = getTransactionCount(cashier.id_kasir);
                  const isBusy = busyCashierId === cashier.id_kasir;
                  return (
                    <tr
                      key={cashier.id_kasir}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                        {cashier.kode_kasir}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {cashier.nama_kasir}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {cashier.no_telepon || '-'}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span className="text-xs font-semibold text-slate-700 tabular-nums">
                          {txCount} struk
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <Badge variant={cashier.status_aktif ? 'success' : 'neutral'} dot>
                          {cashier.status_aktif ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void openDetail(cashier)}
                            aria-label={`Detail ${cashier.nama_kasir}`}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(cashier)}
                            disabled={isBusy}
                            aria-label={`Edit ${cashier.nama_kasir}`}
                          >
                            <Edit3 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => void handleToggleStatus(cashier.id_kasir)}
                            className={
                              cashier.status_aktif
                                ? 'text-amber-600 hover:bg-amber-50'
                                : 'text-emerald-600 hover:bg-emerald-50'
                            }
                            title={
                              cashier.status_aktif ? 'Nonaktifkan kasir' : 'Aktifkan kasir'
                            }
                            aria-label={`Toggle status ${cashier.nama_kasir}`}
                          >
                            <Power className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            className="text-rose-600 hover:bg-rose-50"
                            onClick={() => setDeletingCashier(cashier)}
                            title="Nonaktifkan kasir"
                            aria-label={`Nonaktifkan ${cashier.nama_kasir}`}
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

      {/* Form Modal (POST /api/cashiers & PUT /api/cashiers/[id]) */}
      <Modal
        open={formOpen}
        onClose={() => {
          if (!isSubmitting) setFormOpen(false);
        }}
        title={editing ? 'Edit Data Kasir' : 'Tambah Petugas Kasir'}
        subtitle="Kode kasir wajib unik; hanya kasir aktif yang dapat dipilih pada POS"
        footer={
          <>
            <Button
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setFormOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" form="cashier-form" disabled={isSubmitting}>
              {isSubmitting
                ? 'Menyimpan...'
                : editing
                  ? 'Simpan Perubahan'
                  : 'Tambah Kasir'}
            </Button>
          </>
        }
      >
        <form id="cashier-form" onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Kode Kasir *
              </label>
              <input
                type="text"
                value={kodeKasir}
                onChange={(e) => setKodeKasir(e.target.value)}
                placeholder="KSR-001"
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm uppercase text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                No. Telepon
              </label>
              <input
                type="text"
                value={noTelepon}
                onChange={(e) => setNoTelepon(e.target.value)}
                placeholder="0812-xxxx-xxxx"
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Nama Lengkap Kasir *
            </label>
            <input
              type="text"
              value={namaKasir}
              onChange={(e) => setNamaKasir(e.target.value)}
              placeholder="Nama petugas kasir"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-slate-800">Status Aktif Bertugas</p>
              <p className="text-xs text-slate-500">
                Kasir aktif dapat melayani transaksi di halaman Point of Sale.
              </p>
            </div>
            <label className="relative inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                checked={statusAktif}
                onChange={(e) => setStatusAktif(e.target.checked)}
                className="peer sr-only"
              />
              <div className="h-6 w-11 rounded-full bg-slate-300 peer-checked:bg-emerald-600 after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:after:translate-x-5" />
            </label>
          </div>
        </form>
      </Modal>

      {/* Detail Modal (GET /api/cashiers/[id]) */}
      <Modal
        open={Boolean(detailCashier)}
        onClose={() => setDetailState(null)}
        title={detailCashier?.nama_kasir ?? 'Detail Kasir'}
        subtitle={detailCashier?.kode_kasir}
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setDetailState(null)}>
            Tutup
          </Button>
        }
      >
        {detailCashier && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2.5 text-slate-700">
                <Phone className="h-4 w-4 text-emerald-600" />
                <span>{detailCashier.no_telepon || '-'}</span>
              </div>
              <Badge variant={detailCashier.status_aktif ? 'success' : 'neutral'} dot>
                {detailCashier.status_aktif ? 'Aktif' : 'Nonaktif'}
              </Badge>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Transaksi Ditangani ({detailState?.transactionCount ?? cashierSales.length})
              </h4>
              {cashierSales.length === 0 ? (
                <p className="rounded-xl border border-slate-200 px-4 py-6 text-center text-xs text-slate-500">
                  Belum ada transaksi penjualan oleh kasir ini.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {cashierSales.map((sale) => (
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

      {/* Soft-Delete Confirmation (DELETE /api/cashiers/[id]) */}
      <Modal
        open={Boolean(deletingCashier)}
        onClose={() => {
          if (busyCashierId === null) setDeletingCashier(null);
        }}
        title="Nonaktifkan Petugas Kasir"
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              disabled={busyCashierId !== null}
              onClick={() => setDeletingCashier(null)}
            >
              Batal
            </Button>
            <Button
              variant="danger"
              disabled={busyCashierId !== null}
              onClick={() => void handleConfirmDeactivate()}
            >
              {busyCashierId !== null ? 'Memproses...' : 'Nonaktifkan Kasir'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Apakah Anda yakin ingin menonaktifkan kasir{' '}
          <span className="font-semibold text-slate-900">
            {deletingCashier?.nama_kasir}
          </span>
          ? Status kasir akan diubah menjadi <span className="font-semibold">Nonaktif</span>{' '}
          agar tidak dapat melayani transaksi POS, sedangkan riwayat transaksinya tetap terjaga.
        </p>
      </Modal>
    </div>
  );
}
