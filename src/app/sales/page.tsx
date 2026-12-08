'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ExternalLink,
  Eye,
  ReceiptText,
  RotateCcw,
  Search,
  ShoppingCart,
} from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { canAccessPath } from '@/lib/roles';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import { SaleDetailModal } from '@/components/transactions/SaleDetailModal';
import { ReceiptModal } from '@/components/transactions/ReceiptModal';
import { MemberBadge } from '@/components/members/MemberBadge';
import { Penjualan } from '@/types';
import { formatDateTime, formatNumber, formatRupiah, toDateInputValue } from '@/lib/utils';

export default function SalesHistoryPage() {
  const {
    sales,
    saleDetails,
    saleDiscountMeta,
    cashiers,
    customers,
    customerMemberships,
    activePersona,
  } = useSmartMart();
  const canUsePos = canAccessPath(activePersona, '/pos');

  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [detailSale, setDetailSale] = useState<Penjualan | null>(null);
  const [receiptSale, setReceiptSale] = useState<Penjualan | null>(null);

  const cashierMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of cashiers) map.set(c.id_kasir, c.nama_kasir);
    return map;
  }, [cashiers]);

  const customerMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of customers) map.set(c.id_pelanggan, c.nama_pelanggan);
    return map;
  }, [customers]);

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...sales]
      .sort(
        (a, b) =>
          new Date(b.tanggal_penjualan).getTime() - new Date(a.tanggal_penjualan).getTime()
      )
      .filter((sale) => {
        const cashierName = (cashierMap.get(sale.id_kasir) ?? '').toLowerCase();
        const customerName = sale.id_pelanggan
          ? (customerMap.get(sale.id_pelanggan) ?? '').toLowerCase()
          : 'pelanggan umum';
        const matchSearch =
          !q ||
          sale.no_struk.toLowerCase().includes(q) ||
          cashierName.includes(q) ||
          customerName.includes(q);

        const dateOnly = toDateInputValue(sale.tanggal_penjualan);
        const matchFrom = !dateFrom || dateOnly >= dateFrom;
        const matchTo = !dateTo || dateOnly <= dateTo;

        return matchSearch && matchFrom && matchTo;
      });
  }, [cashierMap, customerMap, dateFrom, dateTo, sales, search]);

  const filteredTotal = useMemo(
    () => filteredSales.reduce((sum, s) => sum + s.total_harga, 0),
    [filteredSales]
  );

  const resetFilters = () => {
    setSearch('');
    setDateFrom('');
    setDateTo('');
  };

  const detailItems = useMemo(
    () =>
      detailSale
        ? saleDetails.filter((d) => d.id_penjualan === detailSale.id_penjualan)
        : [],
    [detailSale, saleDetails]
  );

  const receiptItems = useMemo(
    () =>
      receiptSale
        ? saleDetails.filter((d) => d.id_penjualan === receiptSale.id_penjualan)
        : [],
    [receiptSale, saleDetails]
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Transaksi Ditampilkan"
          value={formatNumber(filteredSales.length)}
          helper={`Dari total ${sales.length} transaksi`}
          icon={ReceiptText}
          tone="emerald"
        />
        <StatCard
          label="Total Nilai Penjualan"
          value={formatRupiah(filteredTotal)}
          helper="Berdasarkan filter aktif"
          icon={ReceiptText}
          tone="sky"
        />
        <StatCard
          label="Rata-rata Transaksi"
          value={formatRupiah(
            filteredSales.length > 0 ? Math.round(filteredTotal / filteredSales.length) : 0
          )}
          helper="Nominal per struk"
          icon={ReceiptText}
          tone="slate"
        />
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <label className="mb-1 block text-[11px] font-semibold text-slate-500">
              Cari Nomor Struk / Kasir / Pelanggan
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="STR-2026..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-4 pl-10 text-sm text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-2">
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

          <div className="md:col-span-2">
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

          <div className="flex items-center justify-between gap-2 md:col-span-3">
            <Badge variant="success">Cash Only (Tunai)</Badge>
            <Button variant="outline" onClick={resetFilters}>
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
          </div>
        </div>
      </Card>

      {/* Sales Table */}
      <Card>
        {filteredSales.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="Riwayat transaksi kosong"
            description="Tidak ada transaksi yang cocok dengan filter tanggal atau metode pembayaran."
            action={
              canUsePos ? (
                <Link href="/pos">
                  <Button variant="secondary">
                    <ShoppingCart className="h-4 w-4" />
                    Buat Transaksi POS
                  </Button>
                </Link>
              ) : (
                <Button variant="outline" onClick={resetFilters}>
                  <RotateCcw className="h-4 w-4" />
                  Reset Filter
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Nomor Struk</th>
                  <th className="px-4 py-3.5">Tanggal Transaksi</th>
                  <th className="px-4 py-3.5">Nama Kasir</th>
                  <th className="px-4 py-3.5">Nama Pelanggan</th>
                  <th className="px-4 py-3.5">Metode</th>
                  <th className="px-4 py-3.5 text-right">Total Harga</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSales.map((sale) => (
                  <tr
                    key={sale.id_penjualan}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold">
                      <Link
                        href={`/sales/${sale.id_penjualan}`}
                        className="text-emerald-700 hover:underline"
                      >
                        {sale.no_struk}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {formatDateTime(sale.tanggal_penjualan)}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-800">
                      {cashierMap.get(sale.id_kasir) ?? 'Kasir Dihapus'}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>
                          {sale.id_pelanggan
                            ? (customerMap.get(sale.id_pelanggan) ?? 'Pelanggan Dihapus')
                            : 'Pelanggan Umum'}
                        </span>
                        {sale.id_pelanggan &&
                          customerMemberships[sale.id_pelanggan]?.is_member && (
                            <MemberBadge
                              isMember
                              status={
                                customerMemberships[sale.id_pelanggan]?.membership_status
                              }
                              compact
                            />
                          )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant="success">{sale.metode_pembayaran}</Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums">
                      <p className="font-bold text-slate-900">
                        {formatRupiah(sale.total_harga)}
                      </p>
                      {saleDiscountMeta[sale.id_penjualan]?.is_member_discount && (
                        <p className="text-[11px] font-medium text-emerald-700">
                          Diskon 10% (-{formatRupiah(saleDiscountMeta[sale.id_penjualan].discount_amount)})
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDetailSale(sale)}
                        >
                          <Eye className="h-4 w-4" />
                          Detail
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-emerald-700 hover:bg-emerald-50"
                          onClick={() => setReceiptSale(sale)}
                        >
                          <ReceiptText className="h-4 w-4" />
                          Struk
                        </Button>
                        <Link href={`/sales/${sale.id_penjualan}`} title="Buka halaman rincian">
                          <Button variant="ghost" size="sm" aria-label={`Halaman rincian ${sale.no_struk}`}>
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

      <SaleDetailModal
        open={Boolean(detailSale)}
        onClose={() => setDetailSale(null)}
        sale={detailSale}
        details={detailItems}
        onPreviewReceipt={() => {
          setReceiptSale(detailSale);
          setDetailSale(null);
        }}
      />

      <ReceiptModal
        open={Boolean(receiptSale)}
        onClose={() => setReceiptSale(null)}
        sale={receiptSale}
        details={receiptItems}
      />
    </div>
  );
}
