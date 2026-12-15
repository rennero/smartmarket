'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Trash2, AlertCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useSmartMart } from '@/context/SmartMartContext';
import { PurchaseCartItem } from '@/types';
import { formatRupiah, generateInvoiceNumber } from '@/lib/utils';

interface PurchaseFormModalProps {
  open: boolean;
  onClose: () => void;
  preselectedProductId?: number | null;
}

function getLocalDateTimeValue(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
}

function PurchaseFormInner({
  onClose,
  preselectedProductId,
}: {
  onClose: () => void;
  preselectedProductId?: number | null;
}) {
  const {
    suppliers,
    products,
    isCategoryDeleted,
    purchases,
    createPurchase,
    showToast,
  } = useSmartMart();

  const purchasableProducts = useMemo(
    () => products.filter((p) => !p.is_deleted && !isCategoryDeleted(p.id_kategori)),
    [isCategoryDeleted, products]
  );

  const initialProduct =
    (preselectedProductId
      ? purchasableProducts.find((p) => p.id_produk === preselectedProductId)
      : null) ?? purchasableProducts[0];

  const [idPemasok, setIdPemasok] = useState<number>(suppliers[0]?.id_pemasok ?? 0);
  const [noFaktur, setNoFaktur] = useState(() =>
    generateInvoiceNumber(purchases.map((p) => p.no_faktur))
  );
  const [tanggalPembelian, setTanggalPembelian] = useState(getLocalDateTimeValue);
  const [keterangan, setKeterangan] = useState(() =>
    preselectedProductId && initialProduct
      ? `Restok cepat produk ${initialProduct.nama_produk}`
      : ''
  );

  const [selectedProdukId, setSelectedProdukId] = useState<number>(
    initialProduct?.id_produk ?? 0
  );
  const [jumlahBeli, setJumlahBeli] = useState<string>('10');
  const [hargaBeli, setHargaBeli] = useState<string>(() =>
    initialProduct ? String(Math.round(initialProduct.harga_jual * 0.8)) : ''
  );
  const [items, setItems] = useState<PurchaseCartItem[]>(() => {
    if (!preselectedProductId || !initialProduct) return [];
    const suggestedQty = Math.max(10, initialProduct.stok_minimum * 2);
    const suggestedCost = Math.max(1000, Math.round(initialProduct.harga_jual * 0.8));
    return [
      {
        id_produk: initialProduct.id_produk,
        jumlah_beli: suggestedQty,
        harga_beli: suggestedCost,
        subtotal: suggestedQty * suggestedCost,
      },
    ];
  });
  const [errorMsg, setErrorMsg] = useState<string>('');

  const handleSelectProduct = (prodId: number) => {
    setSelectedProdukId(prodId);
    const prod = products.find((p) => p.id_produk === prodId);
    if (prod) {
      setHargaBeli(String(Math.round(prod.harga_jual * 0.8)));
    }
  };

  const handleAddItem = () => {
    setErrorMsg('');
    const qty = Number(jumlahBeli);
    const cost = Number(hargaBeli);

    if (!selectedProdukId) {
      setErrorMsg('Pilih produk terlebih dahulu.');
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setErrorMsg('Jumlah pembelian harus lebih dari nol.');
      return;
    }
    if (!Number.isFinite(cost) || cost <= 0) {
      setErrorMsg('Harga beli harus lebih dari nol.');
      return;
    }

    const product = products.find((p) => p.id_produk === selectedProdukId);
    const existing = items.find((i) => i.id_produk === selectedProdukId);

    if (existing) {
      const nextQty = existing.jumlah_beli + qty;
      setItems((prev) =>
        prev.map((item) =>
          item.id_produk === selectedProdukId
            ? {
                ...item,
                jumlah_beli: nextQty,
                harga_beli: cost,
                subtotal: nextQty * cost,
              }
            : item
        )
      );
      showToast(
        `${product?.nama_produk ?? 'Produk'} sudah ada di daftar — jumlah diakumulasikan menjadi ${nextQty}.`,
        'info'
      );
    } else {
      setItems((prev) => [
        ...prev,
        {
          id_produk: selectedProdukId,
          jumlah_beli: qty,
          harga_beli: cost,
          subtotal: qty * cost,
        },
      ]);
    }

    setJumlahBeli('1');
  };

  const handleUpdateRow = (idProduk: number, nextQty: number, nextCost: number) => {
    if (nextQty <= 0 || nextCost <= 0) return;
    setItems((prev) =>
      prev.map((item) =>
        item.id_produk === idProduk
          ? {
              ...item,
              jumlah_beli: nextQty,
              harga_beli: nextCost,
              subtotal: nextQty * nextCost,
            }
          : item
      )
    );
  };

  const handleRemoveItem = (idProduk: number) => {
    setItems((prev) => prev.filter((item) => item.id_produk !== idProduk));
  };

  const totalPembelian = useMemo(
    () => items.reduce((sum, item) => sum + item.subtotal, 0),
    [items]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const result = await createPurchase({
      id_pemasok: idPemasok,
      no_faktur: noFaktur,
      tanggal_pembelian: tanggalPembelian,
      keterangan,
      items,
    });
    if (!result.ok) {
      setErrorMsg(result.error ?? 'Gagal menyimpan transaksi pembelian.');
      return;
    }
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Buat Transaksi Pembelian"
      subtitle="Catat pengadaan barang dari pemasok dan perbarui stok otomatis"
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="purchase-form">
            Simpan Pembelian ({formatRupiah(totalPembelian)})
          </Button>
        </>
      }
    >
      <form id="purchase-form" onSubmit={handleSubmit} className="space-y-5">
        {errorMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Pemasok *
            </label>
            <select
              value={idPemasok}
              onChange={(e) => setIdPemasok(Number(e.target.value))}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              {suppliers.length === 0 ? (
                <option value={0}>Belum ada pemasok (tambahkan di menu Suppliers)</option>
              ) : (
                suppliers.map((sup) => (
                  <option key={sup.id_pemasok} value={sup.id_pemasok}>
                    {sup.nama_pemasok}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Nomor Faktur *
            </label>
            <input
              type="text"
              value={noFaktur}
              onChange={(e) => setNoFaktur(e.target.value)}
              placeholder="INV-PB-..."
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Tanggal Pembelian *
            </label>
            <input
              type="datetime-local"
              value={tanggalPembelian}
              onChange={(e) => setTanggalPembelian(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Keterangan (Opsional)
          </label>
          <input
            type="text"
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            placeholder="Catatan pengiriman atau periode restok..."
            className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4">
          <p className="mb-3 text-xs font-semibold text-emerald-900">
            Tambah Produk ke Daftar Pembelian
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-5">
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Pilih Produk
              </label>
              <select
                value={selectedProdukId}
                onChange={(e) => handleSelectProduct(Number(e.target.value))}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none"
              >
                {purchasableProducts.length === 0 ? (
                  <option value={0}>Belum ada produk dengan kategori aktif</option>
                ) : (
                  purchasableProducts.map((prod) => (
                    <option key={prod.id_produk} value={prod.id_produk}>
                      [{prod.kode_produk}] {prod.nama_produk} (Stok: {prod.jumlah_stok})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Jumlah Beli
              </label>
              <input
                type="number"
                min={1}
                value={jumlahBeli}
                onChange={(e) => setJumlahBeli(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-800 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Harga Beli / Satuan (Rp)
              </label>
              <input
                type="number"
                min={1}
                value={hargaBeli}
                onChange={(e) => setHargaBeli(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm tabular-nums text-slate-800 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <Button type="button" onClick={handleAddItem} className="w-full">
                <Plus className="h-4 w-4" />
                Tambah
              </Button>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            Catatan: Jika produk yang sama ditambahkan kembali, jumlah pembelian otomatis diakumulasikan.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Produk</th>
                  <th className="px-4 py-3 text-right">Jumlah Beli</th>
                  <th className="px-4 py-3 text-right">Harga Beli</th>
                  <th className="px-4 py-3 text-right">Subtotal</th>
                  <th className="px-4 py-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-xs text-slate-500">
                      Belum ada produk ditambahkan ke daftar pembelian ini.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => {
                    const prod = products.find((p) => p.id_produk === item.id_produk);
                    return (
                      <tr key={item.id_produk}>
                        <td className="px-4 py-2.5">
                          <p className="font-medium text-slate-800">
                            {prod?.nama_produk ?? `Produk #${item.id_produk}`}
                          </p>
                          <p className="text-xs text-slate-400">
                            {prod?.kode_produk} • {prod?.satuan}
                          </p>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <input
                            type="number"
                            min={1}
                            value={item.jumlah_beli}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10);
                              if (!Number.isNaN(val) && val >= 1) {
                                handleUpdateRow(item.id_produk, val, item.harga_beli);
                              }
                            }}
                            className="h-8 w-20 rounded-lg border border-slate-200 px-2 text-right text-sm tabular-nums"
                          />
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <input
                            type="number"
                            min={1}
                            value={item.harga_beli}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10);
                              if (!Number.isNaN(val) && val >= 1) {
                                handleUpdateRow(item.id_produk, item.jumlah_beli, val);
                              }
                            }}
                            className="h-8 w-28 rounded-lg border border-slate-200 px-2 text-right text-sm tabular-nums"
                          />
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                          {formatRupiah(item.subtotal)}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id_produk)}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 cursor-pointer"
                            aria-label="Hapus item"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {items.length > 0 && (
                <tfoot className="bg-slate-50/90 border-t border-slate-200">
                  <tr>
                    <td
                      colSpan={3}
                      className="px-4 py-3 text-right text-xs font-bold uppercase text-slate-600"
                    >
                      Total Pembelian
                    </td>
                    <td className="px-4 py-3 text-right text-base font-bold text-emerald-700 tabular-nums">
                      {formatRupiah(totalPembelian)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </form>
    </Modal>
  );
}

export function PurchaseFormModal({
  open,
  onClose,
  preselectedProductId,
}: PurchaseFormModalProps) {
  if (!open) return null;
  return (
    <PurchaseFormInner
      key={preselectedProductId ?? 'new-purchase'}
      onClose={onClose}
      preselectedProductId={preselectedProductId}
    />
  );
}
