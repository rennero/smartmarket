'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Boxes,
  FolderKanban,
  Package,
  ReceiptText,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { StatCard } from '@/components/ui/StatCard';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { SalesChart, SalesChartDatum } from '@/components/dashboard/SalesChart';
import { SaleDetailModal } from '@/components/transactions/SaleDetailModal';
import { ReceiptModal } from '@/components/transactions/ReceiptModal';
import { Penjualan, Produk } from '@/types';
import { cn, formatDateTime, formatNumber, formatRupiah, getStockStatus } from '@/lib/utils';

type ChartPeriod = '7d' | '30d' | 'monthly';

export default function DashboardPage() {
  const router = useRouter();
  const {
    products,
    resolveProduct,
    categories,
    resolveCategory,
    suppliers,
    sales,
    saleDetails,
    cashiers,
    customers,
    activePersona,
  } = useSmartMart();

  const [period, setPeriod] = useState<ChartPeriod>('30d');
  const [selectedSale, setSelectedSale] = useState<Penjualan | null>(null);
  const [receiptSale, setReceiptSale] = useState<Penjualan | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Produk | null>(null);

  const totalPendapatan = useMemo(
    () => sales.reduce((sum, s) => sum + s.total_harga, 0),
    [sales]
  );

  const lowStockItems = useMemo(() => {
    return products
      .filter((p) => p.status_aktif)
      .map((p) => ({
        product: p,
        category: resolveCategory(p.id_kategori)?.nama_kategori ?? '-',
        status: getStockStatus(p.jumlah_stok, p.stok_minimum),
      }))
      .filter((item) => item.status !== 'Tersedia')
      .sort((a, b) => a.product.jumlah_stok - b.product.jumlah_stok);
  }, [products, resolveCategory]);

  const topProducts = useMemo(() => {
    const map = new Map<number, { qty: number; revenue: number }>();
    for (const detail of saleDetails) {
      const current = map.get(detail.id_produk) ?? { qty: 0, revenue: 0 };
      map.set(detail.id_produk, {
        qty: current.qty + detail.jumlah_jual,
        revenue: current.revenue + detail.subtotal,
      });
    }
    return Array.from(map.entries())
      .map(([id_produk, stats]) => ({
        product: resolveProduct(id_produk),
        id_produk,
        ...stats,
      }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);
  }, [resolveProduct, saleDetails]);

  const recentSales = useMemo(() => {
    return [...sales]
      .sort(
        (a, b) =>
          new Date(b.tanggal_penjualan).getTime() - new Date(a.tanggal_penjualan).getTime()
      )
      .slice(0, 6);
  }, [sales]);

  const chartData = useMemo<SalesChartDatum[]>(() => {
    if (sales.length === 0) return [];
    const sorted = [...sales].sort(
      (a, b) =>
        new Date(a.tanggal_penjualan).getTime() - new Date(b.tanggal_penjualan).getTime()
    );
    const latestTs = new Date(sorted[sorted.length - 1].tanggal_penjualan).getTime();

    if (period === 'monthly') {
      const bucket = new Map<string, { label: string; pendapatan: number; transaksi: number }>();
      for (const s of sorted) {
        const d = new Date(s.tanggal_penjualan);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = new Intl.DateTimeFormat('id-ID', {
          month: 'short',
          year: 'numeric',
        }).format(d);
        const curr = bucket.get(key) ?? { label, pendapatan: 0, transaksi: 0 };
        curr.pendapatan += s.total_harga;
        curr.transaksi += 1;
        bucket.set(key, curr);
      }
      return Array.from(bucket.values());
    }

    const days = period === '7d' ? 7 : 30;
    const cutoff = latestTs - days * 24 * 60 * 60 * 1000;
    const bucket = new Map<string, { label: string; pendapatan: number; transaksi: number }>();

    for (const s of sorted) {
      const d = new Date(s.tanggal_penjualan);
      if (d.getTime() < cutoff) continue;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
      }).format(d);
      const curr = bucket.get(key) ?? { label, pendapatan: 0, transaksi: 0 };
      curr.pendapatan += s.total_harga;
      curr.transaksi += 1;
      bucket.set(key, curr);
    }

    return Array.from(bucket.values());
  }, [period, sales]);

  const selectedSaleDetails = useMemo(
    () =>
      selectedSale
        ? saleDetails.filter((d) => d.id_penjualan === selectedSale.id_penjualan)
        : [],
    [saleDetails, selectedSale]
  );

  const receiptSaleDetails = useMemo(
    () =>
      receiptSale
        ? saleDetails.filter((d) => d.id_penjualan === receiptSale.id_penjualan)
        : [],
    [receiptSale, saleDetails]
  );

  return (
    <div className="space-y-6">
      {/* Welcome / Quick Shortcut Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-600 to-emerald-700 p-5 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-emerald-100">
            Selamat datang, {activePersona} SmartMart
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight">
            Dashboard Operasional & Pemantauan Omzet
          </h2>
          <p className="mt-1 text-xs text-emerald-100/90">
            Pantau omzet penjualan, kondisi persediaan stok, produk terlaris, dan laporan performa supermarket.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/reports">
            <Button variant="white" size="sm">
              <BarChart3 className="h-4 w-4" />
              Buka Laporan
            </Button>
          </Link>
          <Link href="/inventory">
            <Button
              size="sm"
              className="bg-emerald-500/35 text-white border border-emerald-300/40 hover:bg-emerald-500/50"
            >
              <Boxes className="h-4 w-4" />
              Pantau Stok
            </Button>
          </Link>
          <Link href="/sales">
            <Button
              size="sm"
              className="bg-emerald-500/35 text-white border border-emerald-300/40 hover:bg-emerald-500/50"
            >
              <ReceiptText className="h-4 w-4" />
              Riwayat Omzet
            </Button>
          </Link>
        </div>
      </div>

      {/* 5 Main KPI Cards (PRD 4.1) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Total Produk"
          value={formatNumber(products.length)}
          helper={`${products.filter((p) => p.status_aktif).length} produk aktif`}
          icon={Package}
          tone="emerald"
          onClick={() => router.push('/inventory')}
        />
        <StatCard
          label="Total Kategori"
          value={formatNumber(categories.length)}
          helper="Klasifikasi katalog"
          icon={FolderKanban}
          tone="sky"
        />
        <StatCard
          label="Total Pemasok"
          value={formatNumber(suppliers.length)}
          helper="Mitra pengadaan barang"
          icon={Truck}
          tone="slate"
        />
        <StatCard
          label="Transaksi Penjualan"
          value={formatNumber(sales.length)}
          helper="Struk tercatat"
          icon={ReceiptText}
          tone="amber"
          onClick={() => router.push('/sales')}
        />
        <StatCard
          label="Total Pendapatan"
          value={formatRupiah(totalPendapatan)}
          helper="Akumulasi omzet penjualan"
          icon={Wallet}
          tone="emerald"
          onClick={() => router.push('/reports')}
        />
      </div>

      {/* Chart + Top Selling Products */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader
            title="Grafik Penjualan"
            subtitle="Tren pendapatan berdasarkan transaksi penjualan"
            action={
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                {(
                  [
                    { key: '7d', label: '7 Hari' },
                    { key: '30d', label: '30 Hari' },
                    { key: 'monthly', label: 'Bulanan' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setPeriod(item.key)}
                    className={cn(
                      'rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer',
                      period === item.key
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            }
          />
          <div className="p-5">
            <SalesChart data={chartData} />
          </div>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader
            title="Produk Terlaris"
            subtitle="Berdasarkan jumlah unit terjual"
            action={
              <Link
                href="/reports"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
              >
                Laporan <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="divide-y divide-slate-100 p-2">
            {topProducts.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">Belum ada penjualan.</p>
            ) : (
              topProducts.map((item, idx) => (
                <button
                  type="button"
                  key={item.id_produk}
                  onClick={() => item.product && setSelectedProduct(item.product)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-emerald-50/50 cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-xs font-bold text-emerald-700">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">
                        {item.product?.nama_produk ?? `Produk #${item.id_produk}`}
                      </p>
                      <p className="text-xs text-slate-400">
                        {formatNumber(item.qty)} {item.product?.satuan ?? 'unit'} terjual
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-semibold text-slate-900 tabular-nums">
                      {formatRupiah(item.revenue)}
                    </p>
                    <TrendingUp className="ml-auto mt-0.5 h-3.5 w-3.5 text-emerald-500" />
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Low Stock Info + Recent Transactions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Low Stock Alert */}
        <Card className="lg:col-span-5">
          <CardHeader
            title="Informasi Stok Menipis"
            subtitle="Produk dengan stok minimum atau habis"
            action={
              <Link
                href="/inventory"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
              >
                Kelola Stok <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="divide-y divide-slate-100">
            {lowStockItems.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-slate-500">
                Seluruh stok produk aktif berada di atas batas minimum.
              </div>
            ) : (
              lowStockItems.map(({ product, category, status }) => (
                <button
                  type="button"
                  key={product.id_produk}
                  onClick={() => setSelectedProduct(product)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-amber-50/40 cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                        status === 'Habis'
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-amber-50 text-amber-600'
                      )}
                    >
                      <AlertTriangle className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">
                        {product.nama_produk}
                      </p>
                      <p className="truncate text-xs text-slate-400">
                        {product.kode_produk} • {category}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <Badge variant={status === 'Habis' ? 'danger' : 'warning'} dot>
                      {status}
                    </Badge>
                    <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                      Sisa {product.jumlah_stok} / Min {product.stok_minimum} {product.satuan}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
          {lowStockItems.length > 0 && (
            <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3">
              <Link
                href="/inventory"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                <Boxes className="h-3.5 w-3.5" />
                Lihat pemantauan stok lengkap di Inventory
              </Link>
            </div>
          )}
        </Card>

        {/* Recent Transactions */}
        <Card className="lg:col-span-7">
          <CardHeader
            title="Transaksi Terbaru"
            subtitle="Klik baris transaksi untuk melihat rincian & struk"
            action={
              <Link
                href="/sales"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
              >
                Semua Transaksi <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">No. Struk</th>
                  <th className="px-4 py-3">Kasir & Pelanggan</th>
                  <th className="px-4 py-3">Metode</th>
                  <th className="px-5 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentSales.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-xs text-slate-500">
                      Belum ada transaksi penjualan tercatat.
                    </td>
                  </tr>
                ) : (
                  recentSales.map((sale) => {
                    const cashier = cashiers.find((c) => c.id_kasir === sale.id_kasir);
                    const customer = sale.id_pelanggan
                      ? customers.find((c) => c.id_pelanggan === sale.id_pelanggan)
                      : null;
                    return (
                      <tr
                        key={sale.id_penjualan}
                        onClick={() => setSelectedSale(sale)}
                        className="cursor-pointer transition-colors hover:bg-emerald-50/40"
                      >
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-800">{sale.no_struk}</p>
                          <p className="text-xs text-slate-400">
                            {formatDateTime(sale.tanggal_penjualan)}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="text-sm text-slate-800">
                            {customer ? customer.nama_pelanggan : 'Pelanggan Umum'}
                          </p>
                          <p className="text-xs text-slate-400">
                            Kasir: {cashier?.nama_kasir ?? '-'}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge variant="success">{sale.metode_pembayaran}</Badge>
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                          {formatRupiah(sale.total_harga)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-500">
            <span>Menampilkan {recentSales.length} transaksi terbaru</span>
            <Link
              href="/reports"
              className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Buka Analitik Laporan
            </Link>
          </div>
        </Card>
      </div>

      {/* Sale Detail & Receipt Modals */}
      <SaleDetailModal
        open={Boolean(selectedSale)}
        onClose={() => setSelectedSale(null)}
        sale={selectedSale}
        details={selectedSaleDetails}
        onPreviewReceipt={() => {
          setReceiptSale(selectedSale);
          setSelectedSale(null);
        }}
      />

      <ReceiptModal
        open={Boolean(receiptSale)}
        onClose={() => setReceiptSale(null)}
        sale={receiptSale}
        details={receiptSaleDetails}
      />

      {/* Quick Product Detail Modal from Top Products / Low Stock */}
      <Modal
        open={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title="Ringkasan Detail Produk"
        subtitle={selectedProduct?.kode_produk}
        footer={
          <>
            {selectedProduct && !selectedProduct.is_deleted && (
              <Link href="/inventory">
                <Button variant="secondary">
                  <Boxes className="h-4 w-4" />
                  Pantau di Inventory
                </Button>
              </Link>
            )}
            <Button onClick={() => setSelectedProduct(null)}>Tutup</Button>
          </>
        }
      >
        {selectedProduct && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-slate-400">Nama Produk</p>
                {selectedProduct.is_deleted && (
                  <Badge variant="neutral">Dihapus dari katalog</Badge>
                )}
              </div>
              <p className="mt-0.5 text-base font-bold text-slate-900">
                {selectedProduct.nama_produk}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Kategori:{' '}
                {resolveCategory(selectedProduct.id_kategori)?.nama_kategori ?? '-'}{' '}
                • Merek: {selectedProduct.merek}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs text-slate-400">Harga Jual</p>
                <p className="mt-1 font-bold text-emerald-700 tabular-nums">
                  {formatRupiah(selectedProduct.harga_jual)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs text-slate-400">Stok Tersedia</p>
                <p className="mt-1 font-bold text-slate-900 tabular-nums">
                  {selectedProduct.jumlah_stok} {selectedProduct.satuan}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs text-slate-400">Stok Minimum</p>
                <p className="mt-1 font-bold text-slate-700 tabular-nums">
                  {selectedProduct.stok_minimum} {selectedProduct.satuan}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
