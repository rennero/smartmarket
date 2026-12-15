'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ImagePlus, Trash2, Upload } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { ProductImage } from '@/components/products/ProductImage';
import { useSmartMart } from '@/context/SmartMartContext';
import { Produk, SatuanProduk } from '@/types';

const SATUAN_OPTIONS: SatuanProduk[] = ['Pcs', 'Pak', 'Dus', 'Kg', 'Liter'];
const MAX_IMAGE_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB
const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

interface ProductFormModalProps {
  open: boolean;
  onClose: () => void;
  editingProduct: Produk | null;
}

function ProductFormInner({
  onClose,
  editingProduct,
}: {
  onClose: () => void;
  editingProduct: Produk | null;
}) {
  const {
    categories,
    resolveCategory,
    isCategoryDeleted,
    products,
    addProduct,
    updateProduct,
  } = useSmartMart();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editingCategoryDeleted = Boolean(
    editingProduct && isCategoryDeleted(editingProduct.id_kategori)
  );
  const deletedCategoryName = editingProduct
    ? resolveCategory(editingProduct.id_kategori)?.nama_kategori
    : undefined;

  const [kodeProduk, setKodeProduk] = useState(editingProduct?.kode_produk ?? '');
  const [namaProduk, setNamaProduk] = useState(editingProduct?.nama_produk ?? '');
  const [idKategori, setIdKategori] = useState<number>(
    editingProduct
      ? editingCategoryDeleted
        ? 0
        : editingProduct.id_kategori
      : categories[0]?.id_kategori ?? 0
  );
  const [merek, setMerek] = useState(editingProduct?.merek ?? '');
  const [satuan, setSatuan] = useState<SatuanProduk>(editingProduct?.satuan ?? 'Pcs');
  const [hargaJual, setHargaJual] = useState(
    editingProduct ? String(editingProduct.harga_jual) : ''
  );
  const [jumlahStok, setJumlahStok] = useState(
    editingProduct ? String(editingProduct.jumlah_stok) : '20'
  );
  const [stokMinimum, setStokMinimum] = useState(
    editingProduct ? String(editingProduct.stok_minimum) : '5'
  );
  const [statusAktif, setStatusAktif] = useState(editingProduct?.status_aktif ?? true);

  // Path permanen yang sudah tersimpan di database (contoh: /uploads/products/...)
  const [savedImageUrl, setSavedImageUrl] = useState<string>(
    editingProduct?.gambar_produk ?? ''
  );
  // File baru yang dipilih pengguna untuk diunggah ke server saat submit
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  // Pratinjau sementara di UI modal saja — TIDAK pernah disimpan ke database
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string>('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageError, setImageError] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Pastikan object URL sementara selalu dibersihkan saat diganti atau modal ditutup
  useEffect(() => {
    return () => {
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
      }
    };
  }, [previewObjectUrl]);

  const displayedImage = previewObjectUrl || savedImageUrl;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
      setImageError('Format gambar harus berupa JPEG, PNG, atau WebP.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setImageError('Ukuran gambar maksimal 3 MB.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const nextPreview = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewObjectUrl(nextPreview);
  };

  const handleRemoveImage = () => {
    setSelectedFile(null);
    setPreviewObjectUrl('');
    setSavedImageUrl('');
    setImageError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMsg('');
    setImageError('');

    const normalizedKode = kodeProduk.trim().toUpperCase();
    const trimmedNama = namaProduk.trim();
    const numericHarga = Number(hargaJual);
    const numericStok = Number(jumlahStok);
    const numericMinStok = Number(stokMinimum);

    // Validasi awal agar file tidak terunggah sia-sia jika field produk belum valid
    if (!normalizedKode) {
      setErrorMsg('Kode produk wajib diisi.');
      return;
    }
    if (
      products.some(
        (p) =>
          p.id_produk !== editingProduct?.id_produk &&
          p.kode_produk.trim().toUpperCase() === normalizedKode
      )
    ) {
      setErrorMsg(`Kode produk "${normalizedKode}" sudah digunakan.`);
      return;
    }
    if (!trimmedNama) {
      setErrorMsg('Nama produk wajib diisi.');
      return;
    }
    if (!idKategori || !categories.some((c) => c.id_kategori === idKategori && !c.is_deleted)) {
      setErrorMsg('Kategori aktif produk wajib dipilih.');
      return;
    }
    if (!Number.isFinite(numericHarga) || numericHarga <= 0) {
      setErrorMsg('Harga jual harus lebih dari nol.');
      return;
    }
    if (!Number.isFinite(numericStok) || numericStok < 0) {
      setErrorMsg('Jumlah stok tidak boleh negatif.');
      return;
    }
    if (!Number.isFinite(numericMinStok) || numericMinStok < 0) {
      setErrorMsg('Stok minimum tidak boleh negatif.');
      return;
    }

    setIsSubmitting(true);
    let finalImageUrl = savedImageUrl;
    let newlyUploadedUrl: string | null = null;

    try {
      if (selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);

        const uploadRes = await fetch('/api/upload/product-image', {
          method: 'POST',
          body: formData,
        });

        const uploadBody = (await uploadRes.json().catch(() => ({}))) as {
          url?: string;
          message?: string;
        };

        if (!uploadRes.ok || !uploadBody.url) {
          setImageError(uploadBody.message ?? 'Gagal mengunggah gambar produk ke server.');
          setIsSubmitting(false);
          return;
        }

        newlyUploadedUrl = uploadBody.url;
        finalImageUrl = uploadBody.url;
      }

      const payload = {
        id_kategori: idKategori,
        kode_produk: normalizedKode,
        nama_produk: trimmedNama,
        merek,
        satuan,
        harga_jual: numericHarga,
        jumlah_stok: numericStok,
        stok_minimum: numericMinStok,
        status_aktif: statusAktif,
        gambar_produk: finalImageUrl || undefined,
      };

      const result = editingProduct
        ? await updateProduct(editingProduct.id_produk, payload)
        : await addProduct(payload);

      if (!result.ok) {
        // Bersihkan file baru yang terlanjur diunggah jika penyimpanan produk gagal
        if (newlyUploadedUrl) {
          void fetch('/api/upload/product-image', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: newlyUploadedUrl }),
          }).catch(() => {});
        }
        setErrorMsg(result.error ?? 'Data produk tidak valid.');
        setIsSubmitting(false);
        return;
      }

      onClose();
    } catch {
      if (newlyUploadedUrl) {
        void fetch('/api/upload/product-image', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: newlyUploadedUrl }),
        }).catch(() => {});
      }
      setErrorMsg('Terjadi kesalahan saat mengunggah gambar atau menyimpan produk.');
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title={editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}
      subtitle="Lengkapi atribut produk dan gambar untuk katalog SmartMart"
      size="lg"
      footer={
        <>
          <Button variant="outline" disabled={isSubmitting} onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="product-form" disabled={isSubmitting}>
            {isSubmitting
              ? selectedFile
                ? 'Mengunggah & Menyimpan...'
                : 'Menyimpan...'
              : editingProduct
                ? 'Simpan Perubahan'
                : 'Tambah Produk'}
          </Button>
        </>
      }
    >
      <form id="product-form" onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Product Image Upload & Live Preview */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="w-full sm:w-44 shrink-0">
              <ProductImage
                src={displayedImage || undefined}
                alt={namaProduk || 'Preview gambar produk'}
                categoryId={idKategori}
                size="card"
                className="h-28"
              />
            </div>

            <div className="flex-1 space-y-2">
              <div>
                <p className="text-xs font-semibold text-slate-800">
                  Gambar Produk (Opsional)
                </p>
                <p className="text-[11px] text-slate-500">
                  Unggah gambar (JPEG, PNG, atau WebP maks. 3 MB). Gambar disimpan permanen di server dan langsung tampil di katalog Admin &amp; Kasir POS.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
                id="product-image-upload"
              />

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {displayedImage ? (
                    <>
                      <Upload className="h-3.5 w-3.5" />
                      Ganti Gambar
                    </>
                  ) : (
                    <>
                      <ImagePlus className="h-3.5 w-3.5" />
                      Unggah Gambar
                    </>
                  )}
                </Button>

                {displayedImage && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isSubmitting}
                    onClick={handleRemoveImage}
                    className="text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus Gambar
                  </Button>
                )}
              </div>

              {imageError && (
                <p className="text-xs font-medium text-rose-600">{imageError}</p>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Kode Produk *
            </label>
            <input
              type="text"
              value={kodeProduk}
              onChange={(e) => setKodeProduk(e.target.value)}
              placeholder="Contoh: SM-1005"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm uppercase text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Kategori *
            </label>
            <select
              value={idKategori}
              onChange={(e) => setIdKategori(Number(e.target.value))}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value={0}>
                {categories.length === 0
                  ? 'Belum ada kategori (tambah di menu Categories)'
                  : '-- Pilih Kategori --'}
              </option>
              {categories.map((cat) => (
                <option key={cat.id_kategori} value={cat.id_kategori}>
                  {cat.nama_kategori}
                </option>
              ))}
            </select>
            {editingCategoryDeleted && idKategori === 0 && (
              <p className="mt-1 text-[11px] font-medium text-amber-700">
                Kategori sebelumnya{deletedCategoryName ? ` ("${deletedCategoryName}")` : ''} sudah dihapus. Pilih kategori aktif untuk menyimpan perubahan.
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Nama Produk *
            </label>
            <input
              type="text"
              value={namaProduk}
              onChange={(e) => setNamaProduk(e.target.value)}
              placeholder="Contoh: Susu Cokelat 1 Liter"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Merek
            </label>
            <input
              type="text"
              value={merek}
              onChange={(e) => setMerek(e.target.value)}
              placeholder="Contoh: Ultra Milk"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Satuan *
            </label>
            <select
              value={satuan}
              onChange={(e) => setSatuan(e.target.value as SatuanProduk)}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              {SATUAN_OPTIONS.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Harga Jual (Rp) *
            </label>
            <input
              type="number"
              min={1}
              value={hargaJual}
              onChange={(e) => setHargaJual(e.target.value)}
              placeholder="0"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm tabular-nums text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Jumlah Stok *
            </label>
            <input
              type="number"
              min={0}
              value={jumlahStok}
              onChange={(e) => setJumlahStok(e.target.value)}
              placeholder="0"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm tabular-nums text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Stok Minimum *
            </label>
            <input
              type="number"
              min={0}
              value={stokMinimum}
              onChange={(e) => setStokMinimum(e.target.value)}
              placeholder="0"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm tabular-nums text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
          <div>
            <p className="text-sm font-medium text-slate-800">Status Produk Aktif</p>
            <p className="text-xs text-slate-500">
              Produk aktif akan tampil di katalog Point of Sale untuk transaksi.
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
  );
}

export function ProductFormModal({ open, onClose, editingProduct }: ProductFormModalProps) {
  if (!open) return null;
  return (
    <ProductFormInner
      key={editingProduct?.id_produk ?? 'new-product'}
      onClose={onClose}
      editingProduct={editingProduct}
    />
  );
}
