'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  CheckCircle2,
  Eye,
  PackageX,
  Search,
  ShoppingBag,
} from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { ROLE_CONFIGS } from '@/lib/roles';
import { StatCard } from '@/components/ui/StatCard';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProductImage } from '@/components/products/ProductImage';
import { Produk, StockStatus } from '@/types';
import { cn, formatNumber, formatRupiah, getStockStatus } from '@/lib/utils';

export default function InventoryPage() {
  const { products, categories, resolveCategory, isCategoryDeleted, activePersona } =
    useSmartMart();
  const canRestock = ROLE_CONFIGS[activePersona].canRestock;

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<'all' | StockStatus>('all');
  const [selectedProduct, setSelectedProduct] = useState<Produk | null>(null);

  const inventoryList = useMemo(() => {
    return products.map((p) => {
      const cat = resolveCategory(p.id_kategori);
      const name = cat?.nama_kategori ?? '-';
      return {
        product: p,
        categoryName: isCategoryDeleted(p.id_kategori) ? `${name} (Dihapus)` : name,
        stockStatus: getStockStatus(p.jumlah_stok, p.stok_minimum),
      };
    });
  }, [isCategoryDeleted, products, resolveCategory]);

  const summary = useMemo(() => {
    let tersedia = 0;
    let menipis = 0;
    let habis = 0;
    for (const item of inventoryList) {
      if (item.stockStatus === 'Tersedia') tersedia += 1;
      else if (item.stockStatus === 'Stok menipis') menipis += 1;
      else habis += 1;
    }
    return { total: inventoryList.length, tersedia, menipis, habis };
  }, [inventoryList]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventoryList.filter(({ product, stockStatus }) => {
      const matchSearch =
        !q ||
        product.nama_produk.toLowerCase().includes(q) ||
        product.kode_produk.toLowerCase().includes(q) ||
        product.merek.toLowerCase().includes(q);
      const matchCategory =
        categoryFilter === 'all' || product.id_kategori === Number(categoryFilter);
      const matchStock = stockFilter === 'all' || stockStatus === stockFilter;
      return matchSearch && matchCategory && matchStock;
    });
  }, [categoryFilter, inventoryList, search, stockFilter]);

  const badgeVariant = (status: StockStatus) => {
    if (status === 'Tersedia') return 'success';
    if (status === 'Stok menipis') return 'warning';
    return 'danger';
  };

  return (
    <div className="space-y-6">
      {/* Stock Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total SKU Produk"
          value={formatNumber(summary.total)}
          helper="Seluruh item persediaan"
          icon={Boxes}
          tone="slate"
          onClick={() => setStockFilter('all')}
        />
        <StatCard
          label="Tersedia"
          value={formatNumber(summary.tersedia)}
          helper="Di atas batas minimum"
          icon={CheckCircle2}
          tone="emerald"
          onClick={() => setStockFilter('Tersedia')}
        />
        <StatCard
          label="Stok Menipis"
          value={formatNumber(summary.menipis)}
          helper="Sama dengan / di bawah minimum"
          icon={AlertTriangle}
          tone="amber"
          onClick={() => setStockFilter('Stok menipis')}
        />
        <StatCard
          label="Stok Habis"
          value={formatNumber(summary.habis)}
          helper="Perlu segera restok"
          icon={PackageX}
          tone="rose"
          onClick={() => setStockFilter('Habis')}
        />
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama produk atau kode produk..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id_kategori} value={cat.id_kategori}>
                  {cat.nama_kategori}
                </option>
              ))}
            </select>

            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as 'all' | StockStatus)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">Semua Status Stok</option>
              <option value="Tersedia">Tersedia</option>
              <option value="Stok menipis">Stok menipis</option>
              <option value="Habis">Habis</option>
            </select>
          </div>

          {canRestock ? (
            <Link href="/purchases">
              <Button variant="secondary">
                <ShoppingBag className="h-4 w-4" />
                Restok via Pembelian
              </Button>
            </Link>
          ) : (
            <Link href="/reports">
              <Button variant="secondary">
                <BarChart3 className="h-4 w-4" />
                Ringkasan di Laporan
              </Button>
            </Link>
          )}
        </div>
      </Card>

      {/* Inventory Table */}
      <Card>
        {filtered.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title="Tidak ada data persediaan"
            description="Tidak ada produk yang cocok dengan filter pencarian maupun status stok."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Kode Produk</th>
                  <th className="px-4 py-3.5">Nama Produk</th>
                  <th className="px-4 py-3.5">Kategori</th>
                  <th className="px-4 py-3.5 text-right">Jumlah Stok</th>
                  <th className="px-4 py-3.5 text-right">Stok Minimum</th>
                  <th className="px-4 py-3.5 text-center">Status Persediaan</th>
                  <th className="px-5 py-3.5 text-right">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(({ product, categoryName, stockStatus }) => (
                  <tr
                    key={product.id_produk}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-600">
                      {product.kode_produk}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <ProductImage
                          src={product.gambar_produk}
                          alt={product.nama_produk}
                          categoryId={product.id_kategori}
                          size="xs"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">{product.nama_produk}</p>
                          <p className="text-xs text-slate-400">
                            {product.merek} • {product.status_aktif ? 'Aktif' : 'Nonaktif'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{categoryName}</td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="flex flex-col items-end gap-1">
                        <span className="font-bold text-slate-900 tabular-nums">
                          {formatNumber(product.jumlah_stok)}{' '}
                          <span className="font-normal text-xs text-slate-400">
                            {product.satuan}
                          </span>
                        </span>
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all',
                              stockStatus === 'Habis'
                                ? 'bg-rose-500'
                                : stockStatus === 'Stok menipis'
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                            )}
                            style={{
                              width: `${Math.min(
                                100,
                                product.stok_minimum > 0
                                  ? Math.round(
                                      (product.jumlah_stok / (product.stok_minimum * 2)) * 100
                                    )
                                  : product.jumlah_stok > 0
                                    ? 100
                                    : 0
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right text-slate-600 tabular-nums">
                      {formatNumber(product.stok_minimum)} {product.satuan}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <Badge variant={badgeVariant(stockStatus)} dot>
                        {stockStatus}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        {canRestock &&
                          !isCategoryDeleted(product.id_kategori) &&
                          stockStatus !== 'Tersedia' && (
                          <Link href={`/purchases?restock=${product.id_produk}`}>
                            <Button variant="secondary" size="sm">
                              <ShoppingBag className="h-3.5 w-3.5" />
                              Restok
                            </Button>
                          </Link>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedProduct(product)}
                        >
                          <Eye className="h-4 w-4" />
                          Detail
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

      {/* Product Detail Modal */}
      <Modal
        open={Boolean(selectedProduct)}
        onClose={() => setSelectedProduct(null)}
        title="Detail Persediaan Produk"
        subtitle={selectedProduct?.kode_produk}
        footer={
          <>
            {canRestock &&
              selectedProduct &&
              !isCategoryDeleted(selectedProduct.id_kategori) && (
              <Link href={`/purchases?restock=${selectedProduct.id_produk}`}>
                <Button variant="secondary">
                  <ShoppingBag className="h-4 w-4" />
                  Buat Pembelian Restok
                </Button>
              </Link>
            )}
            <Button variant="outline" onClick={() => setSelectedProduct(null)}>
              Tutup
            </Button>
          </>
        }
      >
        {selectedProduct && (
          <div className="space-y-4 text-sm">
            <ProductImage
              src={selectedProduct.gambar_produk}
              alt={selectedProduct.nama_produk}
              categoryId={selectedProduct.id_kategori}
              size="preview"
            />
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs text-slate-400">Nama Produk</p>
              <p className="text-base font-bold text-slate-900">{selectedProduct.nama_produk}</p>
              <p className="mt-1 text-xs text-slate-500">
                Kategori:{' '}
                {resolveCategory(selectedProduct.id_kategori)?.nama_kategori ?? '-'}
                {isCategoryDeleted(selectedProduct.id_kategori) ? ' (Dihapus)' : ''} • Merek:{' '}
                {selectedProduct.merek}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs text-slate-400">Stok Tersedia</p>
                <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                  {selectedProduct.jumlah_stok} {selectedProduct.satuan}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs text-slate-400">Stok Minimum</p>
                <p className="mt-1 text-lg font-bold text-slate-700 tabular-nums">
                  {selectedProduct.stok_minimum} {selectedProduct.satuan}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs text-slate-400">Harga Jual</p>
                <p className="mt-1 text-base font-bold text-emerald-700 tabular-nums">
                  {formatRupiah(selectedProduct.harga_jual)}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
