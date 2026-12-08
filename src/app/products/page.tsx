'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Edit3,
  Eye,
  LayoutGrid,
  List,
  Package,
  Plus,
  Power,
  Search,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { ROLE_CONFIGS } from '@/lib/roles';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProductFormModal } from '@/components/products/ProductFormModal';
import { ProductImage } from '@/components/products/ProductImage';
import { Produk } from '@/types';
import { cn, formatNumber, formatRupiah, getStockStatus } from '@/lib/utils';

export default function ProductsPage() {
  const {
    products,
    categories,
    activePersona,
    deleteProduct,
    toggleProductStatus,
  } = useSmartMart();

  const canManage = ROLE_CONFIGS[activePersona].canManageProducts;

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Produk | null>(null);
  const [detailProduct, setDetailProduct] = useState<Produk | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Produk | null>(null);

  const categoryNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of categories) map.set(c.id_kategori, c.nama_kategori);
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchQuery =
        !q ||
        p.nama_produk.toLowerCase().includes(q) ||
        p.kode_produk.toLowerCase().includes(q) ||
        p.merek.toLowerCase().includes(q);
      const matchCategory =
        categoryFilter === 'all' || p.id_kategori === Number(categoryFilter);
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && p.status_aktif) ||
        (statusFilter === 'inactive' && !p.status_aktif);
      return matchQuery && matchCategory && matchStatus;
    });
  }, [categoryFilter, products, search, statusFilter]);

  const openAdd = () => {
    setEditingProduct(null);
    setFormOpen(true);
  };

  const openEdit = (product: Produk) => {
    setEditingProduct(product);
    setFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingProduct) return;
    await deleteProduct(deletingProduct.id_produk);
    setDeletingProduct(null);
  };

  return (
    <div className="space-y-6">
      {/* Read-Only Banner for Kasir */}
      {!canManage && (
        <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-emerald-900">
              Mode Kasir — Cek Katalog Produk (Read-Only)
            </p>
            <p className="text-xs text-emerald-700">
              Anda dapat mencari produk, melihat gambar, memeriksa harga jual, dan mengecek ketersediaan stok. Pengelolaan data master produk dilakukan oleh akun Admin.
            </p>
          </div>
          <Link href="/pos" className="shrink-0">
            <Button size="sm">
              <ShoppingCart className="h-4 w-4" />
              Kembali ke POS
            </Button>
          </Link>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Produk"
          value={formatNumber(products.length)}
          helper={`${products.filter((p) => p.status_aktif).length} produk aktif`}
          icon={Package}
          tone="emerald"
        />
        <StatCard
          label="Produk Nonaktif"
          value={formatNumber(products.filter((p) => !p.status_aktif).length)}
          helper="Tidak tampil di katalog POS"
          icon={Power}
          tone="slate"
        />
        <StatCard
          label="Total Stok Fisik"
          value={formatNumber(products.reduce((sum, p) => sum + p.jumlah_stok, 0))}
          helper="Akumulasi seluruh unit barang"
          icon={Package}
          tone="sky"
        />
      </div>

      {/* Filter & Action Toolbar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode, nama produk, atau merek..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none"
              aria-label="Filter kategori"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id_kategori} value={cat.id_kategori}>
                  {cat.nama_kategori}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')
              }
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none"
              aria-label="Filter status aktif"
            >
              <option value="all">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            {/* Table vs Card Catalog Toggle */}
            <div className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Tampilan tabel"
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer',
                  viewMode === 'table'
                    ? 'bg-white text-emerald-700 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                )}
              >
                <List className="h-3.5 w-3.5" />
                Tabel
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Tampilan katalog kartu"
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer',
                  viewMode === 'grid'
                    ? 'bg-white text-emerald-700 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Katalog
              </button>
            </div>

            {canManage && (
              <Button onClick={openAdd}>
                <Plus className="h-4 w-4" />
                Tambah Produk
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Product Table or Catalog Grid */}
      {filteredProducts.length === 0 ? (
        <Card>
          <EmptyState
            icon={Package}
            title="Tidak ada produk ditemukan"
            description={
              canManage
                ? 'Sesuaikan filter pencarian Anda atau tambahkan produk baru beserta gambar ke katalog.'
                : 'Belum ada produk yang cocok dengan pencarian atau filter Anda.'
            }
            action={
              canManage ? (
                <Button variant="secondary" onClick={openAdd}>
                  <Plus className="h-4 w-4" />
                  Tambah Produk
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((prod) => {
            const stockStatus = getStockStatus(prod.jumlah_stok, prod.stok_minimum);
            return (
              <Card
                key={prod.id_produk}
                className={cn(
                  'flex flex-col overflow-hidden transition-shadow hover:shadow-md',
                  !prod.status_aktif && 'opacity-75'
                )}
              >
                <div className="relative p-3 pb-0">
                  <ProductImage
                    src={prod.gambar_produk}
                    alt={prod.nama_produk}
                    categoryId={prod.id_kategori}
                    size="card"
                  />
                  <div className="absolute top-5 right-5 flex gap-1.5">
                    <Badge variant={prod.status_aktif ? 'success' : 'neutral'} dot>
                      {prod.status_aktif ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span className="font-mono font-semibold text-slate-500">
                        {prod.kode_produk}
                      </span>
                      <span>{categoryNameMap.get(prod.id_kategori) ?? '-'}</span>
                    </div>
                    <h3 className="mt-1 line-clamp-2 text-sm font-bold text-slate-900">
                      {prod.nama_produk}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-400">{prod.merek}</p>
                  </div>

                  <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
                    <div className="flex items-end justify-between">
                      <div>
                        <p className="text-base font-bold text-emerald-700 tabular-nums">
                          {formatRupiah(prod.harga_jual)}
                        </p>
                        <p className="text-[11px] text-slate-400">per {prod.satuan}</p>
                      </div>
                      <div className="text-right">
                        <Badge
                          variant={
                            stockStatus === 'Habis'
                              ? 'danger'
                              : stockStatus === 'Stok menipis'
                                ? 'warning'
                                : 'success'
                          }
                        >
                          Stok: {formatNumber(prod.jumlah_stok)}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1 border-t border-slate-100 pt-2.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDetailProduct(prod)}
                      >
                        <Eye className="h-4 w-4" />
                        Detail
                      </Button>
                      {canManage && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(prod)}
                            aria-label={`Edit ${prod.nama_produk}`}
                          >
                            <Edit3 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void toggleProductStatus(prod.id_produk)}
                            className={
                              prod.status_aktif
                                ? 'text-amber-600 hover:bg-amber-50'
                                : 'text-emerald-600 hover:bg-emerald-50'
                            }
                            aria-label={`Toggle status ${prod.nama_produk}`}
                          >
                            <Power className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeletingProduct(prod)}
                            className="text-rose-600 hover:bg-rose-50"
                            aria-label={`Hapus ${prod.nama_produk}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Produk</th>
                  <th className="px-4 py-3.5">Kategori</th>
                  <th className="px-4 py-3.5">Satuan</th>
                  <th className="px-4 py-3.5 text-right">Harga Jual</th>
                  <th className="px-4 py-3.5 text-right">Stok</th>
                  <th className="px-4 py-3.5 text-center">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((prod) => {
                  const stockStatus = getStockStatus(prod.jumlah_stok, prod.stok_minimum);
                  return (
                    <tr key={prod.id_produk} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <ProductImage
                            src={prod.gambar_produk}
                            alt={prod.nama_produk}
                            categoryId={prod.id_kategori}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">{prod.nama_produk}</p>
                            <p className="text-xs text-slate-400">
                              <span className="font-mono font-medium text-slate-500">
                                {prod.kode_produk}
                              </span>{' '}
                              • {prod.merek}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {categoryNameMap.get(prod.id_kategori) ?? '-'}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                        {prod.satuan}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                        {formatRupiah(prod.harga_jual)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex flex-col items-end gap-0.5">
                          <span className="font-semibold text-slate-800 tabular-nums">
                            {formatNumber(prod.jumlah_stok)}
                          </span>
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            Min: {prod.stok_minimum} •{' '}
                            <span
                              className={
                                stockStatus === 'Habis'
                                  ? 'text-rose-600 font-medium'
                                  : stockStatus === 'Stok menipis'
                                    ? 'text-amber-600 font-medium'
                                    : 'text-emerald-600'
                              }
                            >
                              {stockStatus}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <Badge variant={prod.status_aktif ? 'success' : 'neutral'} dot>
                          {prod.status_aktif ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDetailProduct(prod)}
                            title="Lihat detail"
                            aria-label={`Detail ${prod.nama_produk}`}
                          >
                            <Eye className="h-4 w-4" />
                            {!canManage && <span>Detail</span>}
                          </Button>
                          {canManage && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEdit(prod)}
                                title="Edit produk"
                                aria-label={`Edit ${prod.nama_produk}`}
                              >
                                <Edit3 className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => void toggleProductStatus(prod.id_produk)}
                                title={
                                  prod.status_aktif
                                    ? 'Nonaktifkan produk'
                                    : 'Aktifkan produk'
                                }
                                aria-label={`Ubah status ${prod.nama_produk}`}
                                className={
                                  prod.status_aktif
                                    ? 'text-amber-600 hover:bg-amber-50'
                                    : 'text-emerald-600 hover:bg-emerald-50'
                                }
                              >
                                <Power className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeletingProduct(prod)}
                                title="Hapus produk"
                                aria-label={`Hapus ${prod.nama_produk}`}
                                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-500">
            <span>
              Menampilkan {filteredProducts.length} dari {products.length} produk
            </span>
          </div>
        </Card>
      )}

      {/* Form Modal (Admin only) */}
      {canManage && (
        <ProductFormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          editingProduct={editingProduct}
        />
      )}

      {/* Product Detail Modal */}
      <Modal
        open={Boolean(detailProduct)}
        onClose={() => setDetailProduct(null)}
        title="Detail Informasi Produk"
        subtitle={detailProduct?.kode_produk}
        footer={
          <>
            {canManage && detailProduct && (
              <Button
                variant="secondary"
                onClick={() => {
                  const target = detailProduct;
                  setDetailProduct(null);
                  openEdit(target);
                }}
              >
                <Edit3 className="h-4 w-4" />
                Edit Produk
              </Button>
            )}
            <Button variant="outline" onClick={() => setDetailProduct(null)}>
              Tutup
            </Button>
          </>
        }
      >
        {detailProduct && (
          <div className="space-y-4 text-sm">
            <ProductImage
              src={detailProduct.gambar_produk}
              alt={detailProduct.nama_produk}
              categoryId={detailProduct.id_kategori}
              size="preview"
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs text-slate-400">Nama Produk</p>
                <p className="mt-0.5 font-semibold text-slate-900">{detailProduct.nama_produk}</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs text-slate-400">Kode & Merek</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {detailProduct.kode_produk} • {detailProduct.merek}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs text-slate-400">Kategori</p>
                <p className="mt-0.5 font-medium text-slate-800">
                  {categoryNameMap.get(detailProduct.id_kategori) ?? '-'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs text-slate-400">Harga Jual</p>
                <p className="mt-0.5 font-bold text-emerald-700 tabular-nums">
                  {formatRupiah(detailProduct.harga_jual)} / {detailProduct.satuan}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs text-slate-400">Persediaan Saat Ini</p>
                <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                  {detailProduct.jumlah_stok} {detailProduct.satuan} (Min.{' '}
                  {detailProduct.stok_minimum})
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3.5">
                <p className="text-xs text-slate-400">Status Produk & Stok</p>
                <div className="mt-1 flex items-center gap-2">
                  <Badge variant={detailProduct.status_aktif ? 'success' : 'neutral'}>
                    {detailProduct.status_aktif ? 'Aktif' : 'Nonaktif'}
                  </Badge>
                  <Badge
                    variant={
                      getStockStatus(detailProduct.jumlah_stok, detailProduct.stok_minimum) ===
                      'Habis'
                        ? 'danger'
                        : getStockStatus(
                              detailProduct.jumlah_stok,
                              detailProduct.stok_minimum
                            ) === 'Stok menipis'
                          ? 'warning'
                          : 'success'
                    }
                  >
                    {getStockStatus(detailProduct.jumlah_stok, detailProduct.stok_minimum)}
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation (Admin only) */}
      <Modal
        open={Boolean(canManage && deletingProduct)}
        onClose={() => setDeletingProduct(null)}
        title="Hapus Produk"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeletingProduct(null)}>
              Batal
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete}>
              Hapus Produk
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Apakah Anda yakin ingin menghapus produk{' '}
          <span className="font-semibold text-slate-900">
            {deletingProduct?.nama_produk}
          </span>
          ? Anda juga dapat menonaktifkannya saja agar tidak tampil di katalog POS.
        </p>
      </Modal>
    </div>
  );
}
