'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ExternalLink, Eye, Plus, RotateCcw, Search, ShoppingBag } from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import { PurchaseFormModal } from '@/components/transactions/PurchaseFormModal';
import { PurchaseDetailModal } from '@/components/transactions/PurchaseDetailModal';
import { Pembelian } from '@/types';
import { formatDateTime, formatNumber, formatRupiah, toDateInputValue } from '@/lib/utils';

interface PurchasesPageClientProps {
  restockProductId: number | null;
}

export function PurchasesPageClient({ restockProductId }: PurchasesPageClientProps) {
  const router = useRouter();
  const { purchases, purchaseDetails, suppliers } = useSmartMart();

  const [search, setSearch] = useState('');
  const [supplierFilter, setSupplierFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [manualFormOpen, setManualFormOpen] = useState(false);
  const [dismissedRestockId, setDismissedRestockId] = useState<number | null>(null);
  const [selectedPurchase, setSelectedPurchase] = useState<Pembelian | null>(null);

  const activeRestockProductId =
    restockProductId !== null && restockProductId !== dismissedRestockId
      ? restockProductId
      : null;

  const formOpen = manualFormOpen || activeRestockProductId !== null;

  const handleCloseForm = () => {
    setManualFormOpen(false);
    if (restockProductId !== null) {
      setDismissedRestockId(restockProductId);
      router.replace('/purchases');
    }
  };

  const supplierMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const s of suppliers) map.set(s.id_pemasok, s.nama_pemasok);
    return map;
  }, [suppliers]);

  const itemCountMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const d of purchaseDetails) {
      map.set(d.id_pembelian, (map.get(d.id_pembelian) ?? 0) + 1);
    }
    return map;
  }, [purchaseDetails]);

  const filteredPurchases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...purchases]
      .sort(
        (a, b) =>
          new Date(b.tanggal_pembelian).getTime() - new Date(a.tanggal_pembelian).getTime()
      )
      .filter((pur) => {
        const supName = (supplierMap.get(pur.id_pemasok) ?? '').toLowerCase();
        const matchSearch =
          !q ||
          pur.no_faktur.toLowerCase().includes(q) ||
          supName.includes(q) ||
          (pur.keterangan ?? '').toLowerCase().includes(q);
        const matchSupplier =
          supplierFilter === 'all' || pur.id_pemasok === Number(supplierFilter);
        const dateOnly = toDateInputValue(pur.tanggal_pembelian);
        const matchFrom = !dateFrom || dateOnly >= dateFrom;
        const matchTo = !dateTo || dateOnly <= dateTo;
        return matchSearch && matchSupplier && matchFrom && matchTo;
      });
  }, [dateFrom, dateTo, purchases, search, supplierFilter, supplierMap]);

  const filteredNominal = useMemo(
    () => filteredPurchases.reduce((sum, p) => sum + p.total_pembelian, 0),
    [filteredPurchases]
  );

  const selectedDetails = useMemo(
    () =>
      selectedPurchase
        ? purchaseDetails.filter((d) => d.id_pembelian === selectedPurchase.id_pembelian)
        : [],
    [purchaseDetails, selectedPurchase]
  );

  const resetFilters = () => {
    setSearch('');
    setSupplierFilter('all');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Faktur Pembelian"
          value={formatNumber(filteredPurchases.length)}
          helper={`Dari total ${purchases.length} faktur`}
          icon={ShoppingBag}
          tone="emerald"
        />
        <StatCard
          label="Total Nilai Pembelian"
          value={formatRupiah(filteredNominal)}
          helper="Berdasarkan filter aktif"
          icon={ShoppingBag}
          tone="sky"
        />
        <StatCard
          label="Item Masuk Tercatat"
          value={formatNumber(
            purchaseDetails.reduce((sum, d) => sum + d.jumlah_beli, 0)
          )}
          helper="Total unit dibeli dari pemasok"
          icon={ShoppingBag}
          tone="slate"
        />
      </div>

      {/* Filters & Action */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-3">
            <label className="mb-1 block text-[11px] font-semibold text-slate-500">
              Cari Faktur / Pemasok
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="INV-PB-... atau pemasok"
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label className="mb-1 block text-[11px] font-semibold text-slate-500">
              Pemasok
            </label>
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">Semua Pemasok</option>
              {suppliers.map((sup) => (
                <option key={sup.id_pemasok} value={sup.id_pemasok}>
                  {sup.nama_pemasok}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="mb-1 block text-[11px] font-semibold text-slate-500">
              Dari Tanggal
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="mb-1 block text-[11px] font-semibold text-slate-500">
              Sampai Tanggal
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 lg:col-span-2 lg:justify-end">
            {(search || supplierFilter !== 'all' || dateFrom || dateTo) && (
              <Button variant="outline" onClick={resetFilters} title="Reset filter">
                <RotateCcw className="h-4 w-4" />
              </Button>
            )}
            <Button onClick={() => setManualFormOpen(true)} className="flex-1 lg:flex-none">
              <Plus className="h-4 w-4" />
              Buat Pembelian
            </Button>
          </div>
        </div>
      </Card>

      {/* Purchases Table */}
      <Card>
        {filteredPurchases.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Belum ada transaksi pembelian"
            description="Catat transaksi pembelian barang dari pemasok untuk menambah stok produk."
            action={
              <Button variant="secondary" onClick={() => setManualFormOpen(true)}>
                <Plus className="h-4 w-4" />
                Buat Pembelian
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Nomor Faktur</th>
                  <th className="px-4 py-3.5">Tanggal</th>
                  <th className="px-4 py-3.5">Pemasok</th>
                  <th className="px-4 py-3.5 text-center">Jenis Item</th>
                  <th className="px-4 py-3.5 text-right">Total Pembelian</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPurchases.map((pur) => (
                  <tr
                    key={pur.id_pembelian}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/purchases/${pur.id_pembelian}`}
                        className="font-mono text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        {pur.no_faktur}
                      </Link>
                      {pur.keterangan && (
                        <p className="mt-0.5 max-w-xs truncate text-xs text-slate-400">
                          {pur.keterangan}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {formatDateTime(pur.tanggal_pembelian)}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-800">
                      {supplierMap.get(pur.id_pemasok) ?? 'Pemasok Dihapus'}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <Badge variant="neutral">
                        {itemCountMap.get(pur.id_pembelian) ?? 0} produk
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-emerald-700 tabular-nums">
                      {formatRupiah(pur.total_pembelian)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedPurchase(pur)}
                        >
                          <Eye className="h-4 w-4" />
                          Rincian
                        </Button>
                        <Link
                          href={`/purchases/${pur.id_pembelian}`}
                          title="Buka halaman faktur"
                        >
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Halaman faktur ${pur.no_faktur}`}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <PurchaseFormModal
        open={formOpen}
        onClose={handleCloseForm}
        preselectedProductId={activeRestockProductId}
      />
      <PurchaseDetailModal
        open={Boolean(selectedPurchase)}
        onClose={() => setSelectedPurchase(null)}
        purchase={selectedPurchase}
        details={selectedDetails}
      />
    </div>
  );
}
