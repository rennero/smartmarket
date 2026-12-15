'use client';

import React, { useMemo, useState } from 'react';
import { Check, Plus, Search, ShoppingCart } from 'lucide-react';
import { Kategori, PosCartItem, Produk } from '@/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProductImage } from '@/components/products/ProductImage';
import { cn, formatNumber, formatRupiah, getStockStatus } from '@/lib/utils';

type AvailabilityFilter = 'all' | 'available' | 'low' | 'out';

interface CashierProductCatalogProps {
  products: Produk[];
  categories: Kategori[];
  cart: PosCartItem[];
  onAddToCart: (product: Produk) => void;
}

export function CashierProductCatalog({
  products,
  categories,
  cart,
  onAddToCart,
}: CashierProductCatalogProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>('all');

  const activeCategoryIds = useMemo(
    () => new Set(categories.filter((c) => !c.is_deleted).map((c) => c.id_kategori)),
    [categories]
  );

  // Soft-deleted products, inactive products, and products in soft-deleted categories never appear in cashier POS catalog
  const activeProducts = useMemo(
    () =>
      products.filter(
        (p) => p.status_aktif && !p.is_deleted && activeCategoryIds.has(p.id_kategori)
      ),
    [activeCategoryIds, products]
  );

  const categoryNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of categories) map.set(c.id_kategori, c.nama_kategori);
    return map;
  }, [categories]);

  const cartQtyMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of cart) map.set(item.id_produk, item.jumlah_jual);
    return map;
  }, [cart]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeProducts.filter((p) => {
      const matchSearch =
        !q ||
        p.nama_produk.toLowerCase().includes(q) ||
        p.kode_produk.toLowerCase().includes(q) ||
        p.merek.toLowerCase().includes(q);
      if (!matchSearch) return false;

      const matchCategory =
        selectedCategory === 'all' || p.id_kategori === Number(selectedCategory);
      if (!matchCategory) return false;

      const stockStatus = getStockStatus(p.jumlah_stok, p.stok_minimum);
      if (availabilityFilter === 'available') return p.jumlah_stok > 0;
      if (availabilityFilter === 'low') return stockStatus === 'Stok menipis';
      if (availabilityFilter === 'out') return p.jumlah_stok <= 0;
      return true;
    });
  }, [activeProducts, availabilityFilter, search, selectedCategory]);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    const q = search.trim().toLowerCase();
    if (!q) return;

    const exactCodeMatch = activeProducts.find(
      (p) => p.kode_produk.toLowerCase() === q
    );
    const target =
      exactCodeMatch ?? (filteredProducts.length === 1 ? filteredProducts[0] : null);

    if (target) {
      e.preventDefault();
      onAddToCart(target);
      setSearch('');
    }
  };

  return (
    <div className="space-y-4">
      {/* Search, Availability Filter, and Category Filter */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Cari nama produk, merek, atau ketik kode lalu Enter..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <select
            value={availabilityFilter}
            onChange={(e) =>
              setAvailabilityFilter(e.target.value as AvailabilityFilter)
            }
            aria-label="Filter ketersediaan stok"
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">Semua Ketersediaan ({activeProducts.length})</option>
            <option value="available">
              Siap Dijual ({activeProducts.filter((p) => p.jumlah_stok > 0).length})
            </option>
            <option value="low">
              Stok Menipis (
              {
                activeProducts.filter(
                  (p) => getStockStatus(p.jumlah_stok, p.stok_minimum) === 'Stok menipis'
                ).length
              }
              )
            </option>
            <option value="out">
              Stok Habis ({activeProducts.filter((p) => p.jumlah_stok <= 0).length})
            </option>
          </select>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={cn(
              'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
              selectedCategory === 'all'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            )}
          >
            Semua Kategori ({activeProducts.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id_kategori}
              type="button"
              onClick={() => setSelectedCategory(String(cat.id_kategori))}
              className={cn(
                'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                selectedCategory === String(cat.id_kategori)
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {cat.nama_kategori}
            </button>
          ))}
        </div>
      </Card>

      {/* Responsive Product Grid */}
      {filteredProducts.length === 0 ? (
        <Card>
          <EmptyState
            icon={ShoppingCart}
            title={
              activeProducts.length === 0
                ? 'Belum ada produk aktif di katalog'
                : 'Produk tidak ditemukan'
            }
            description={
              activeProducts.length === 0
                ? 'Tambahkan produk aktif beserta harga dan stok melalui akun Admin agar tampil di katalog kasir.'
                : 'Sesuaikan kata kunci pencarian, kategori, atau filter ketersediaan stok.'
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => {
            const stockStatus = getStockStatus(product.jumlah_stok, product.stok_minimum);
            const inCartQty = cartQtyMap.get(product.id_produk) ?? 0;
            const isOutOfStock = product.jumlah_stok <= 0;
            const reachedMaxStock = !isOutOfStock && inCartQty >= product.jumlah_stok;
            const canAdd = product.status_aktif && !isOutOfStock && !reachedMaxStock;

            return (
              <div
                key={product.id_produk}
                className={cn(
                  'flex flex-col overflow-hidden rounded-2xl border bg-white transition-all',
                  isOutOfStock
                    ? 'border-slate-200 bg-slate-50/70 opacity-75'
                    : 'border-slate-200/90 hover:border-emerald-300 hover:shadow-sm',
                  inCartQty > 0 && 'ring-2 ring-emerald-500/35 border-emerald-400'
                )}
              >
                {/* Product Image Header */}
                <div className="relative p-3 pb-0">
                  <ProductImage
                    src={product.gambar_produk}
                    alt={product.nama_produk}
                    categoryId={product.id_kategori}
                    size="card"
                  />

                  {/* Top-Left Stock Status Badge */}
                  <div className="absolute top-5 left-5">
                    <Badge
                      variant={
                        stockStatus === 'Habis'
                          ? 'danger'
                          : stockStatus === 'Stok menipis'
                            ? 'warning'
                            : 'success'
                      }
                      dot
                    >
                      {stockStatus}
                    </Badge>
                  </div>

                  {/* Top-Right In-Cart Counter */}
                  {inCartQty > 0 && (
                    <div className="absolute top-5 right-5 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white shadow-xs tabular-nums">
                      <Check className="h-3 w-3" />
                      {inCartQty} di keranjang
                    </div>
                  )}
                </div>

                {/* Product Body */}
                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono font-semibold text-slate-400">
                        {product.kode_produk}
                      </span>
                      <span className="truncate text-slate-400">
                        {categoryNameMap.get(product.id_kategori) ?? '-'}
                      </span>
                    </div>

                    <h3 className="mt-1 line-clamp-2 text-sm font-bold text-slate-900">
                      {product.nama_produk}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-400">{product.merek}</p>
                  </div>

                  <div className="mt-3.5 space-y-3 border-t border-slate-100 pt-3">
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <p className="text-base font-bold text-emerald-700 tabular-nums">
                          {formatRupiah(product.harga_jual)}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          per {product.satuan}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] text-slate-400">Stok Tersedia</p>
                        <p
                          className={cn(
                            'text-xs font-bold tabular-nums',
                            isOutOfStock
                              ? 'text-rose-600'
                              : stockStatus === 'Stok menipis'
                                ? 'text-amber-600'
                                : 'text-slate-800'
                          )}
                        >
                          {formatNumber(product.jumlah_stok)} {product.satuan}
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant={canAdd ? 'primary' : 'outline'}
                      disabled={!canAdd}
                      onClick={() => onAddToCart(product)}
                      className="w-full"
                    >
                      {isOutOfStock ? (
                        <span>Stok Habis</span>
                      ) : reachedMaxStock ? (
                        <span>Maks. Stok ({product.jumlah_stok})</span>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          <span>
                            {inCartQty > 0 ? 'Tambah Lagi (+1)' : 'Tambah ke Keranjang'}
                          </span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
