'use client';

import React, { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import {
  AlertCircle,
  ArrowDown,
  Banknote,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ReceiptModal } from '@/components/transactions/ReceiptModal';
import { CashierProductCatalog } from '@/components/products/CashierProductCatalog';
import { ProductImage } from '@/components/products/ProductImage';
import { MemberSelector } from '@/components/members/MemberSelector';
import { MemberRegistrationModal } from '@/components/members/MemberRegistrationModal';
import { MembershipDiscountCard } from '@/components/members/MembershipDiscountCard';
import {
  MemberCustomer,
  Penjualan,
  PosCartItem,
  Produk,
  RincianPenjualan,
} from '@/types';
import { calculateMembershipDiscount } from '@/lib/membership';
import { cn, formatRupiah } from '@/lib/utils';

const CASHIER_ID_STORAGE_KEY = 'idKasir';
let fallbackCashierId = 0;
const cashierIdListeners = new Set<() => void>();

function getStoredCashierIdSnapshot(): number {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.sessionStorage.getItem(CASHIER_ID_STORAGE_KEY);
      if (raw !== null && raw.trim() !== '') {
        const parsed = Number(raw);
        if (Number.isInteger(parsed) && parsed > 0) {
          fallbackCashierId = parsed;
          return parsed;
        }
      }
    } catch {
      // Abaikan jika sessionStorage tidak tersedia
    }
  }
  return fallbackCashierId;
}

function getServerCashierIdSnapshot(): number {
  return 0;
}

function subscribeCashierId(listener: () => void): () => void {
  cashierIdListeners.add(listener);
  return () => {
    cashierIdListeners.delete(listener);
  };
}

function persistSelectedCashierId(nextId: number): void {
  if (!Number.isInteger(nextId) || nextId <= 0) return;
  fallbackCashierId = nextId;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(CASHIER_ID_STORAGE_KEY, String(nextId));
    } catch {
      // Abaikan jika sessionStorage dibatasi browser
    }
  }
  for (const listener of cashierIdListeners) {
    listener();
  }
}

export default function PosPage() {
  const {
    products,
    categories,
    isCategoryDeleted,
    cashiers,
    customers,
    customerMemberships,
    createSale,
    showToast,
  } = useSmartMart();

  const activeCashiers = useMemo(
    () => cashiers.filter((c) => c.status_aktif),
    [cashiers]
  );

  const enrichedCustomers = useMemo<MemberCustomer[]>(() => {
    return customers.map((c) => ({
      ...c,
      ...(customerMemberships[c.id_pelanggan] ?? { is_member: false }),
    }));
  }, [customerMemberships, customers]);

  const [cart, setCart] = useState<PosCartItem[]>([]);
  const selectedCashierId = useSyncExternalStore(
    subscribeCashierId,
    getStoredCashierIdSnapshot,
    getServerCashierIdSnapshot
  );
  const handleSelectCashier = useCallback((nextId: number) => {
    persistSelectedCashierId(nextId);
  }, []);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [registerPrefill, setRegisterPrefill] = useState<string | undefined>(undefined);
  const [jumlahBayarInput, setJumlahBayarInput] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState('');

  const [completedReceipt, setCompletedReceipt] = useState<{
    sale: Penjualan;
    details: RincianPenjualan[];
  } | null>(null);

  const effectiveCashier = useMemo(() => {
    return (
      activeCashiers.find((c) => c.id_kasir === selectedCashierId) ??
      activeCashiers[0] ??
      null
    );
  }, [activeCashiers, selectedCashierId]);

  const selectedCustomer = useMemo(
    () =>
      selectedCustomerId
        ? enrichedCustomers.find((c) => c.id_pelanggan === selectedCustomerId) ?? null
        : null,
    [enrichedCustomers, selectedCustomerId]
  );

  // Sync cart unit prices dynamically and drop products that became deleted/inactive/deleted-category/out-of-stock
  const syncedCart = useMemo<PosCartItem[]>(() => {
    return cart
      .map((item) => {
        const liveProduct = products.find((p) => p.id_produk === item.id_produk);
        if (
          !liveProduct ||
          liveProduct.is_deleted ||
          !liveProduct.status_aktif ||
          isCategoryDeleted(liveProduct.id_kategori) ||
          liveProduct.jumlah_stok <= 0
        ) {
          return null;
        }
        const safeQty = Math.min(item.jumlah_jual, liveProduct.jumlah_stok);
        return {
          id_produk: item.id_produk,
          jumlah_jual: safeQty,
          harga_satuan: liveProduct.harga_jual,
          subtotal: safeQty * liveProduct.harga_jual,
        };
      })
      .filter((item): item is PosCartItem => item !== null);
  }, [cart, isCategoryDeleted, products]);

  // Raw subtotal before membership discount
  const subtotalHarga = useMemo(
    () => syncedCart.reduce((sum, item) => sum + item.subtotal, 0),
    [syncedCart]
  );

  // Automatic single-pass 10% membership discount when subtotal > Rp200,000
  const discountSummary = useMemo(
    () => calculateMembershipDiscount(subtotalHarga, selectedCustomer),
    [selectedCustomer, subtotalHarga]
  );

  const finalTotal = discountSummary.finalTotal;

  const totalItemsCount = useMemo(
    () => syncedCart.reduce((sum, item) => sum + item.jumlah_jual, 0),
    [syncedCart]
  );

  const jumlahBayar = Number(jumlahBayarInput) || 0;
  const kembalian = jumlahBayar - finalTotal;

  const addToCart = (product: Produk) => {
    setErrorMsg('');
    if (product.is_deleted) {
      showToast(`Produk "${product.nama_produk}" sudah dihapus dari katalog.`, 'error');
      return;
    }
    if (isCategoryDeleted(product.id_kategori)) {
      showToast(
        `Produk "${product.nama_produk}" tidak tersedia karena kategorinya sudah dihapus.`,
        'error'
      );
      return;
    }
    if (!product.status_aktif) {
      showToast(`Produk "${product.nama_produk}" sedang nonaktif.`, 'warning');
      return;
    }
    if (product.jumlah_stok <= 0) {
      showToast(`Stok "${product.nama_produk}" habis.`, 'error');
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.id_produk === product.id_produk);
      if (existing) {
        if (existing.jumlah_jual + 1 > product.jumlah_stok) {
          showToast(
            `Stok maksimal "${product.nama_produk}" hanya ${product.jumlah_stok} ${product.satuan}.`,
            'warning'
          );
          return prev;
        }
        const nextQty = existing.jumlah_jual + 1;
        return prev.map((item) =>
          item.id_produk === product.id_produk
            ? {
                ...item,
                jumlah_jual: nextQty,
                harga_satuan: product.harga_jual,
                subtotal: nextQty * product.harga_jual,
              }
            : item
        );
      }
      return [
        ...prev,
        {
          id_produk: product.id_produk,
          jumlah_jual: 1,
          harga_satuan: product.harga_jual,
          subtotal: product.harga_jual,
        },
      ];
    });
  };

  const updateCartQty = (idProduk: number, nextQty: number) => {
    setErrorMsg('');
    const prod = products.find((p) => p.id_produk === idProduk);
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((item) => item.id_produk !== idProduk));
      return;
    }
    if (prod && nextQty > prod.jumlah_stok) {
      showToast(
        `Jumlah melebihi stok tersedia (${prod.jumlah_stok} ${prod.satuan}).`,
        'warning'
      );
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.id_produk === idProduk
          ? {
              ...item,
              jumlah_jual: nextQty,
              harga_satuan: prod?.harga_jual ?? item.harga_satuan,
              subtotal: nextQty * (prod?.harga_jual ?? item.harga_satuan),
            }
          : item
      )
    );
  };

  const removeFromCart = (idProduk: number) => {
    setCart((prev) => prev.filter((item) => item.id_produk !== idProduk));
  };

  const handleCheckout = async () => {
    setErrorMsg('');
    const effectiveCashierId = effectiveCashier?.id_kasir ?? 0;

    if (!effectiveCashierId) {
      setErrorMsg('Setiap penjualan wajib memiliki petugas kasir aktif.');
      return;
    }
    if (syncedCart.length === 0) {
      setErrorMsg('Tambahkan minimal satu produk ke keranjang.');
      return;
    }
    if (jumlahBayar < finalTotal) {
      setErrorMsg('Jumlah pembayaran tidak boleh kurang dari total akhir.');
      return;
    }

    const result = await createSale({
      id_kasir: effectiveCashierId,
      id_pelanggan: selectedCustomerId,
      metode_pembayaran: 'Tunai',
      jumlah_bayar: jumlahBayar,
      items: syncedCart,
    });

    if (!result.ok || !result.data) {
      setErrorMsg(result.error ?? 'Gagal memproses transaksi.');
      return;
    }

    setCompletedReceipt(result.data);
    setCart([]);
    setJumlahBayarInput('');
    setSelectedCustomerId(null);
  };

  const scrollToCart = () => {
    const el = document.getElementById('pos-cart');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-6 pb-16 xl:pb-0">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Cashier Product Catalog */}
        <div className="xl:col-span-7">
          <CashierProductCatalog
            products={products}
            categories={categories}
            cart={syncedCart}
            onAddToCart={addToCart}
          />
        </div>

        {/* Right: Cart & Checkout Panel */}
        <div id="pos-cart" className="xl:col-span-5">
          <Card className="sticky top-20 overflow-hidden">
            <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
                    <ShoppingCart className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Keranjang Belanja</h2>
                    <p className="text-xs text-slate-500">
                      {syncedCart.length} item • {totalItemsCount} total unit
                    </p>
                  </div>
                </div>
                {syncedCart.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-rose-600 hover:bg-rose-50"
                    onClick={() => {
                      setCart([]);
                      setJumlahBayarInput('');
                      setErrorMsg('');
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Kosongkan
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-4 p-5">
              {/* Cashier Selection (Required) */}
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Petugas Kasir *
                </label>
                <select
                  value={effectiveCashier?.id_kasir ?? 0}
                  onChange={(e) => handleSelectCashier(Number(e.target.value))}
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:outline-none"
                >
                  {activeCashiers.length === 0 ? (
                    <option value={0}>Tidak ada kasir aktif</option>
                  ) : (
                    activeCashiers.map((c) => (
                      <option key={c.id_kasir} value={c.id_kasir}>
                        {c.kode_kasir} — {c.nama_kasir}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* Active Cashier Info Strip */}
              {effectiveCashier && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200/70 bg-emerald-50/50 px-3.5 py-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                    <span className="truncate font-semibold text-emerald-900">
                      Kasir Bertugas: {effectiveCashier.nama_kasir}
                    </span>
                    <span className="hidden sm:inline font-mono text-[11px] text-emerald-700">
                      ({effectiveCashier.kode_kasir})
                    </span>
                  </div>
                  <span className="text-[11px] text-emerald-700 shrink-0">
                    {effectiveCashier.no_telepon}
                  </span>
                </div>
              )}

              {/* Member Search, Selector & Registration Trigger */}
              <MemberSelector
                customers={enrichedCustomers}
                selectedCustomerId={selectedCustomerId}
                onSelectCustomer={(id) => {
                  setSelectedCustomerId(id);
                  setErrorMsg('');
                }}
                onOpenRegisterModal={(prefill) => {
                  setRegisterPrefill(prefill);
                  setRegisterModalOpen(true);
                }}
              />

              {/* Cart Items */}
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                {syncedCart.length === 0 ? (
                  <div className="px-4 py-9 text-center text-xs text-slate-400">
                    Pilih produk dari katalog di sebelah kiri untuk memulai transaksi.
                  </div>
                ) : (
                  syncedCart.map((item) => {
                    const prod = products.find((p) => p.id_produk === item.id_produk);
                    return (
                      <div
                        key={item.id_produk}
                        className="flex items-center justify-between gap-2.5 px-3 py-3"
                      >
                        <ProductImage
                          src={prod?.gambar_produk}
                          alt={prod?.nama_produk ?? `Produk #${item.id_produk}`}
                          categoryId={prod?.id_kategori}
                          size="xs"
                        />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-slate-900">
                            {prod?.nama_produk ?? `Produk #${item.id_produk}`}
                          </p>
                          <p className="text-[11px] text-slate-400 tabular-nums">
                            {formatRupiah(item.harga_satuan)} / {prod?.satuan ?? 'unit'}
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id_produk, item.jumlah_jual - 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                            aria-label="Kurangi jumlah"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <input
                            type="number"
                            min={1}
                            max={prod?.jumlah_stok ?? 999}
                            value={item.jumlah_jual}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10);
                              if (!Number.isNaN(val) && val >= 1) {
                                updateCartQty(item.id_produk, val);
                              }
                            }}
                            className="h-7 w-11 rounded-lg border border-slate-200 text-center text-xs font-semibold tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id_produk, item.jumlah_jual + 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                            aria-label="Tambah jumlah"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="w-20 text-right">
                          <p className="text-xs font-bold text-slate-900 tabular-nums">
                            {formatRupiah(item.subtotal)}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id_produk)}
                            className="text-[11px] font-medium text-rose-500 hover:text-rose-700 cursor-pointer"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Membership Discount Eligibility Status Card */}
              <MembershipDiscountCard
                summary={discountSummary}
                memberName={selectedCustomer?.nama_pelanggan}
              />

              {/* Payment Summary & Cash Only Calculation */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Subtotal Transaksi</span>
                    <span className="font-semibold text-slate-800 tabular-nums">
                      {formatRupiah(subtotalHarga)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        discountSummary.isEligible
                          ? 'font-semibold text-emerald-700'
                          : 'text-slate-500'
                      )}
                    >
                      Diskon Member ({discountSummary.isEligible ? '10%' : '0%'})
                    </span>
                    <span
                      className={cn(
                        'font-semibold tabular-nums',
                        discountSummary.isEligible ? 'text-emerald-700' : 'text-slate-400'
                      )}
                    >
                      {discountSummary.isEligible
                        ? `- ${formatRupiah(discountSummary.discountAmount)}`
                        : 'Rp0'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 pt-2.5">
                  <span className="text-sm font-semibold text-slate-700">Total Akhir</span>
                  <span className="text-2xl font-bold text-emerald-700 tabular-nums">
                    {formatRupiah(finalTotal)}
                  </span>
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-semibold text-slate-700">
                    Metode Pembayaran
                  </p>
                  <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                      <Banknote className="h-4 w-4 text-emerald-600" />
                      <span>Tunai (Cash Only)</span>
                    </div>
                    <Badge variant="success">Aktif</Badge>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Jumlah Bayar (Rp) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={jumlahBayarInput}
                    onChange={(e) => {
                      setJumlahBayarInput(e.target.value);
                      setErrorMsg('');
                    }}
                    placeholder="Masukkan nominal pembayaran..."
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                  {finalTotal > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setJumlahBayarInput(String(finalTotal))}
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                      >
                        Uang Pas ({formatRupiah(finalTotal)})
                      </button>
                      {[50000, 100000, 200000, 300000, 500000].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setJumlahBayarInput(String(preset))}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 cursor-pointer tabular-nums"
                        >
                          {formatRupiah(preset)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-sm">
                  <span className="font-medium text-slate-600">Kembalian</span>
                  <span
                    className={cn(
                      'text-base font-bold tabular-nums',
                      finalTotal === 0
                        ? 'text-slate-400'
                        : kembalian >= 0
                          ? 'text-emerald-700'
                          : 'text-rose-600'
                    )}
                  >
                    {finalTotal === 0
                      ? 'Rp0'
                      : kembalian >= 0
                        ? formatRupiah(kembalian)
                        : `Kurang ${formatRupiah(Math.abs(kembalian))}`}
                  </span>
                </div>
              </div>

              {errorMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <Button size="lg" className="w-full" onClick={handleCheckout}>
                <ShoppingCart className="h-4 w-4" />
                Selesaikan Pembayaran & Preview Struk
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Mobile Floating Cart Summary Bar */}
      {syncedCart.length > 0 && (
        <div className="fixed right-4 bottom-4 left-4 z-30 xl:hidden">
          <button
            type="button"
            onClick={scrollToCart}
            className="flex w-full items-center justify-between rounded-2xl bg-emerald-600 px-4 py-3 text-white shadow-xl shadow-emerald-900/20 cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/20 text-xs font-bold tabular-nums">
                {totalItemsCount}
              </span>
              <div className="text-left">
                <p className="text-xs font-medium text-emerald-100">
                  {syncedCart.length} produk
                  {discountSummary.isEligible ? ' • Diskon Member 10%' : ''}
                </p>
                <p className="text-sm font-bold tabular-nums">
                  {formatRupiah(finalTotal)}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-emerald-700">
              Bayar <ArrowDown className="h-3.5 w-3.5" />
            </span>
          </button>
        </div>
      )}

      {/* Quick Member Registration Modal */}
      <MemberRegistrationModal
        open={registerModalOpen}
        onClose={() => setRegisterModalOpen(false)}
        initialPhoneOrName={registerPrefill}
        onRegistered={(newMember) => {
          setSelectedCustomerId(newMember.id_pelanggan);
          setErrorMsg('');
        }}
      />

      {/* Receipt Preview Modal after Checkout */}
      <ReceiptModal
        open={Boolean(completedReceipt)}
        onClose={() => setCompletedReceipt(null)}
        sale={completedReceipt?.sale ?? null}
        details={completedReceipt?.details ?? []}
      />
    </div>
  );
}
