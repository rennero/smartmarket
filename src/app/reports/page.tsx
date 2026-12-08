'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  BarChart3,
  Download,
  FileText,
  Package,
  Printer,
  ReceiptText,
  RotateCcw,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { StatCard } from '@/components/ui/StatCard';
import { Modal } from '@/components/ui/Modal';
import {
  cn,
  downloadCsv,
  formatDateTime,
  formatNumber,
  formatRupiah,
  getStockStatus,
  toDateInputValue,
} from '@/lib/utils';

type ReportPeriod = 'daily' | 'weekly' | 'monthly';

const emptySubscribe = () => () => {};

export default function ReportsPage() {
  const {
    sales,
    saleDetails,
    products,
    categories,
    cashiers,
    customers,
    settings,
    showToast,
  } = useSmartMart();

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [period, setPeriod] = useState<ReportPeriod>('daily');
  const [previewOpen, setPreviewOpen] = useState(false);

  const filteredSales = useMemo(() => {
    return sales.filter((sale) => {
      const dateOnly = toDateInputValue(sale.tanggal_penjualan);
      const matchFrom = !dateFrom || dateOnly >= dateFrom;
      const matchTo = !dateTo || dateOnly <= dateTo;
      return matchFrom && matchTo;
    });
  }, [dateFrom, dateTo, sales]);

  const filteredSaleIds = useMemo(
    () => new Set(filteredSales.map((s) => s.id_penjualan)),
    [filteredSales]
  );

  const filteredDetails = useMemo(
    () => saleDetails.filter((d) => filteredSaleIds.has(d.id_penjualan)),
    [filteredSaleIds, saleDetails]
  );

  const totalRevenue = useMemo(
    () => filteredSales.reduce((sum, s) => sum + s.total_harga, 0),
    [filteredSales]
  );

  const totalItemsSold = useMemo(
    () => filteredDetails.reduce((sum, d) => sum + d.jumlah_jual, 0),
    [filteredDetails]
  );

  const periodChartData = useMemo(() => {
    const sorted = [...filteredSales].sort(
      (a, b) =>
        new Date(a.tanggal_penjualan).getTime() - new Date(b.tanggal_penjualan).getTime()
    );
    const map = new Map<string, { label: string; pendapatan: number; transaksi: number }>();

    for (const s of sorted) {
      const d = new Date(s.tanggal_penjualan);
      let key = '';
      let label = '';

      if (period === 'monthly') {
        key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        label = new Intl.DateTimeFormat('id-ID', {
          month: 'short',
          year: 'numeric',
        }).format(d);
      } else if (period === 'weekly') {
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        const weekStart = new Date(d);
        weekStart.setDate(diff);
        key = `${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(
          2,
          '0'
        )}-${String(weekStart.getDate()).padStart(2, '0')}`;
        label = `Mgg ${new Intl.DateTimeFormat('id-ID', {
          day: '2-digit',
          month: 'short',
        }).format(weekStart)}`;
      } else {
        key = toDateInputValue(s.tanggal_penjualan);
        label = new Intl.DateTimeFormat('id-ID', {
          day: '2-digit',
          month: 'short',
        }).format(d);
      }

      const curr = map.get(key) ?? { label, pendapatan: 0, transaksi: 0 };
      curr.pendapatan += s.total_harga;
      curr.transaksi += 1;
      map.set(key, curr);
    }

    return Array.from(map.values());
  }, [filteredSales, period]);

  const topProducts = useMemo(() => {
    const map = new Map<number, { qty: number; revenue: number }>();
    for (const d of filteredDetails) {
      const curr = map.get(d.id_produk) ?? { qty: 0, revenue: 0 };
      map.set(d.id_produk, {
        qty: curr.qty + d.jumlah_jual,
        revenue: curr.revenue + d.subtotal,
      });
    }
    return Array.from(map.entries())
      .map(([id_produk, stats]) => ({
        id_produk,
        product: products.find((p) => p.id_produk === id_produk),
        ...stats,
      }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);
  }, [filteredDetails, products]);

  const categorySalesBreakdown = useMemo(() => {
    const map = new Map<number, { revenue: number; qty: number }>();
    for (const d of filteredDetails) {
      const prod = products.find((p) => p.id_produk === d.id_produk);
      if (!prod) continue;
      const curr = map.get(prod.id_kategori) ?? { revenue: 0, qty: 0 };
      map.set(prod.id_kategori, {
        revenue: curr.revenue + d.subtotal,
        qty: curr.qty + d.jumlah_jual,
      });
    }
    return Array.from(map.entries())
      .map(([id_kategori, stats]) => ({
        id_kategori,
        nama_kategori:
          categories.find((c) => c.id_kategori === id_kategori)?.nama_kategori ??
          'Lainnya',
        ...stats,
      }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [categories, filteredDetails, products]);

  const stockSummary = useMemo(() => {
    let tersedia = 0;
    let menipis = 0;
    let habis = 0;
    const criticalList: Array<{
      id: number;
      kode: string;
      nama: string;
      kategori: string;
      stok: number;
      min: number;
      satuan: string;
      status: 'Stok menipis' | 'Habis';
    }> = [];

    for (const p of products) {
      const status = getStockStatus(p.jumlah_stok, p.stok_minimum);
      if (status === 'Tersedia') tersedia += 1;
      else if (status === 'Stok menipis') {
        menipis += 1;
        criticalList.push({
          id: p.id_produk,
          kode: p.kode_produk,
          nama: p.nama_produk,
          kategori: categories.find((c) => c.id_kategori === p.id_kategori)?.nama_kategori ?? '-',
          stok: p.jumlah_stok,
          min: p.stok_minimum,
          satuan: p.satuan,
          status: 'Stok menipis',
        });
      } else {
        habis += 1;
        criticalList.push({
          id: p.id_produk,
          kode: p.kode_produk,
          nama: p.nama_produk,
          kategori: categories.find((c) => c.id_kategori === p.id_kategori)?.nama_kategori ?? '-',
          stok: p.jumlah_stok,
          min: p.stok_minimum,
          satuan: p.satuan,
          status: 'Habis',
        });
      }
    }

    return { tersedia, menipis, habis, criticalList };
  }, [categories, products]);

  const handleExportCsv = () => {
    const headers = [
      'No Struk',
      'Tanggal Transaksi',
      'Kasir',
      'Pelanggan',
      'Metode Pembayaran',
      'Total Harga',
      'Jumlah Bayar',
    ];
    const rows = filteredSales.map((s) => [
      s.no_struk,
      formatDateTime(s.tanggal_penjualan),
      cashiers.find((c) => c.id_kasir === s.id_kasir)?.nama_kasir ?? '-',
      s.id_pelanggan
        ? (customers.find((c) => c.id_pelanggan === s.id_pelanggan)?.nama_pelanggan ?? '-')
        : 'Pelanggan Umum',
      s.metode_pembayaran,
      s.total_harga,
      s.jumlah_bayar,
    ]);
    downloadCsv('laporan-penjualan-smartmart.csv', headers, rows);
    showToast('Ekspor CSV laporan penjualan berhasil diunduh.');
  };

  return (
    <div className="space-y-6">
      {/* Filter & Export Controls */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex lg:items-end">
            <div>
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
            <div>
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
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                Periode Grafik
              </label>
              <div className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
                {(
                  [
                    { key: 'daily', label: 'Harian' },
                    { key: 'weekly', label: 'Mingguan' },
                    { key: 'monthly', label: 'Bulanan' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setPeriod(item.key)}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                      period === item.key
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            {(dateFrom || dateTo) && (
              <Button
                variant="outline"
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                }}
              >
                <RotateCcw className="h-4 w-4" />
                Reset
              </Button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setPreviewOpen(true)}>
              <FileText className="h-4 w-4" />
              Preview Laporan
            </Button>
            <Button onClick={handleExportCsv}>
              <Download className="h-4 w-4" />
              Ekspor CSV
            </Button>
          </div>
        </div>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Pendapatan Penjualan"
          value={formatRupiah(totalRevenue)}
          helper="Berdasarkan data penjualan"
          icon={Wallet}
          tone="emerald"
        />
        <StatCard
          label="Jumlah Transaksi"
          value={formatNumber(filteredSales.length)}
          helper="Struk selesai"
          icon={ReceiptText}
          tone="sky"
        />
        <StatCard
          label="Rata-rata Nilai Struk"
          value={formatRupiah(
            filteredSales.length > 0 ? Math.round(totalRevenue / filteredSales.length) : 0
          )}
          helper="Pendapatan per transaksi"
          icon={TrendingUp}
          tone="amber"
        />
        <StatCard
          label="Total Unit Terjual"
          value={formatNumber(totalItemsSold)}
          helper="Akumulasi rincian penjualan"
          icon={Package}
          tone="slate"
        />
      </div>

      {/* Sales Trend Chart */}
      <Card>
        <CardHeader
          title="Penjualan Berdasarkan Periode"
          subtitle={`Agregasi ${
            period === 'daily' ? 'Harian' : period === 'weekly' ? 'Mingguan' : 'Bulanan'
          } dari data transaksi penjualan`}
        />
        <div className="p-5">
          {!mounted ? (
            <div className="flex h-72 items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-400">
              Memuat grafik laporan...
            </div>
          ) : periodChartData.length === 0 ? (
            <div className="flex h-72 items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-400">
              Tidak ada transaksi pada rentang tanggal yang dipilih.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={periodChartData} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={76}
                    tickFormatter={(val: number) =>
                      val >= 1000000
                        ? `Rp${(val / 1000000).toFixed(1)}jt`
                        : val >= 1000
                          ? `Rp${Math.round(val / 1000)}rb`
                          : `Rp${val}`
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [formatRupiah(Number(val ?? 0)), 'Pendapatan']}
                  />
                  <Bar dataKey="pendapatan" fill="#16a34a" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </Card>

      {/* Top Selling Products & Stock Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader
            title="Produk Terlaris"
            subtitle="Produk dengan volume penjualan tertinggi"
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Produk</th>
                  <th className="px-4 py-3 text-right">Terjual</th>
                  <th className="px-5 py-3 text-right">Pendapatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topProducts.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-5 py-8 text-center text-xs text-slate-500">
                      Belum ada rincian penjualan.
                    </td>
                  </tr>
                ) : (
                  topProducts.map((item) => (
                    <tr key={item.id_produk}>
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-900">
                          {item.product?.nama_produk ?? `Produk #${item.id_produk}`}
                        </p>
                        <p className="text-xs text-slate-400">
                          {item.product?.kode_produk ?? '-'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-800 tabular-nums">
                        {formatNumber(item.qty)} {item.product?.satuan ?? 'unit'}
                      </td>
                      <td className="px-5 py-3 text-right font-bold text-emerald-700 tabular-nums">
                        {formatRupiah(item.revenue)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader
            title="Informasi Stok Produk"
            subtitle="Ringkasan status ketersediaan barang di supermarket"
          />
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-center">
                <p className="text-xs font-medium text-emerald-700">Tersedia</p>
                <p className="mt-1 text-xl font-bold text-emerald-800 tabular-nums">
                  {stockSummary.tersedia}
                </p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-center">
                <p className="text-xs font-medium text-amber-700">Stok Menipis</p>
                <p className="mt-1 text-xl font-bold text-amber-800 tabular-nums">
                  {stockSummary.menipis}
                </p>
              </div>
              <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3 text-center">
                <p className="text-xs font-medium text-rose-700">Habis</p>
                <p className="mt-1 text-xl font-bold text-rose-800 tabular-nums">
                  {stockSummary.habis}
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {stockSummary.criticalList.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-slate-500">
                  Tidak ada produk berstatus menipis atau habis.
                </p>
              ) : (
                stockSummary.criticalList.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <AlertTriangle
                        className={cn(
                          'h-4 w-4 shrink-0',
                          item.status === 'Habis' ? 'text-rose-500' : 'text-amber-500'
                        )}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800">{item.nama}</p>
                        <p className="text-slate-400">
                          {item.kode} • {item.kategori}
                        </p>
                      </div>
                    </div>
                    <Badge variant={item.status === 'Habis' ? 'danger' : 'warning'}>
                      {item.stok} / {item.min} {item.satuan}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Category Sales Breakdown */}
      <Card>
        <CardHeader
          title="Penjualan Berdasarkan Kategori"
          subtitle="Kontribusi pendapatan dan volume unit per kategori produk"
        />
        <div className="p-5">
          {categorySalesBreakdown.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              Belum ada data penjualan kategori pada rentang tanggal ini.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {categorySalesBreakdown.map((cat) => {
                const share =
                  totalRevenue > 0 ? Math.round((cat.revenue / totalRevenue) * 100) : 0;
                return (
                  <div
                    key={cat.id_kategori}
                    className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-800 truncate">
                        {cat.nama_kategori}
                      </span>
                      <span className="font-bold text-emerald-700 tabular-nums shrink-0">
                        {formatRupiah(cat.revenue)} ({share}%)
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all"
                        style={{ width: `${Math.max(4, share)}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500 tabular-nums">
                      {formatNumber(cat.qty)} unit terjual
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      {/* Transaction Summary Table */}
      <Card>
        <CardHeader
          title="Tabel Ringkasan Transaksi"
          subtitle={`Menampilkan ${filteredSales.length} transaksi penjualan dalam periode laporan`}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">No. Struk</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Kasir</th>
                <th className="px-4 py-3">Pelanggan</th>
                <th className="px-4 py-3">Metode</th>
                <th className="px-5 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-500">
                    Belum ada transaksi penjualan pada periode ini.
                  </td>
                </tr>
              ) : (
                filteredSales.map((s) => (
                  <tr key={s.id_penjualan} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-mono text-xs font-semibold">
                      <Link
                        href={`/sales/${s.id_penjualan}`}
                        className="text-emerald-700 hover:underline"
                      >
                        {s.no_struk}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {formatDateTime(s.tanggal_penjualan)}
                    </td>
                    <td className="px-4 py-3 text-slate-800">
                      {cashiers.find((c) => c.id_kasir === s.id_kasir)?.nama_kasir ?? '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {s.id_pelanggan
                        ? (customers.find((c) => c.id_pelanggan === s.id_pelanggan)
                            ?.nama_pelanggan ?? '-')
                        : 'Pelanggan Umum'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="success">{s.metode_pembayaran}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-slate-900 tabular-nums">
                      {formatRupiah(s.total_harga)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Report Preview Modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Preview Laporan Penjualan & Stok"
        subtitle={settings.nama_toko}
        size="lg"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                showToast('Membuka dialog cetak laporan.', 'info');
                if (typeof window !== 'undefined') window.print();
              }}
            >
              <Printer className="h-4 w-4" />
              Cetak Laporan
            </Button>
            <Button variant="secondary" onClick={handleExportCsv}>
              <Download className="h-4 w-4" />
              Unduh CSV
            </Button>
            <Button onClick={() => setPreviewOpen(false)}>Tutup Preview</Button>
          </>
        }
      >
        <div className="space-y-5 text-sm">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-emerald-700 font-bold">
              <BarChart3 className="h-5 w-5" />
              <span>{settings.nama_toko} — Ringkasan Laporan</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Periode filter:{' '}
              {dateFrom || dateTo
                ? `${dateFrom || 'Awal'} s/d ${dateTo || 'Sekarang'}`
                : 'Seluruh Periode'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-[11px] text-slate-500">Total Pendapatan</p>
              <p className="mt-1 font-bold text-emerald-700 tabular-nums">
                {formatRupiah(totalRevenue)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-[11px] text-slate-500">Jumlah Transaksi</p>
              <p className="mt-1 font-bold text-slate-900 tabular-nums">
                {filteredSales.length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-[11px] text-slate-500">Unit Terjual</p>
              <p className="mt-1 font-bold text-slate-900 tabular-nums">
                {totalItemsSold}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <p className="text-[11px] text-slate-500">Stok Menipis/Habis</p>
              <p className="mt-1 font-bold text-amber-700 tabular-nums">
                {stockSummary.menipis + stockSummary.habis} Produk
              </p>
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Top Produk Terlaris
            </h4>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {topProducts.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-slate-500">
                  Belum ada data produk terjual pada periode laporan ini.
                </p>
              ) : (
                topProducts.map((item, i) => (
                  <div
                    key={item.id_produk}
                    className="flex items-center justify-between px-4 py-2.5 text-xs"
                  >
                    <span>
                      <span className="font-bold text-emerald-700 mr-2">#{i + 1}</span>
                      <span className="font-medium text-slate-800">
                        {item.product?.nama_produk ?? `Produk #${item.id_produk}`}
                      </span>
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {item.qty} terjual • {formatRupiah(item.revenue)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
