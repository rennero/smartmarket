'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Edit3,
  FolderKanban,
  Package,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { Kategori } from '@/types';
import { formatRupiah } from '@/lib/utils';

export default function CategoriesPage() {
  const {
    categories,
    deletedCategories,
    products,
    addCategory,
    updateCategory,
    deleteCategory,
    restoreCategory,
  } = useSmartMart();

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Kategori | null>(null);
  const [namaKategori, setNamaKategori] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [viewingCategory, setViewingCategory] = useState<Kategori | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Kategori | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [restoreModalOpen, setRestoreModalOpen] = useState(false);
  const [restoringId, setRestoringId] = useState<number | null>(null);

  const productCountMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const prod of products) {
      map.set(prod.id_kategori, (map.get(prod.id_kategori) ?? 0) + 1);
    }
    return map;
  }, [products]);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.nama_kategori.toLowerCase().includes(q) ||
        (c.deskripsi ?? '').toLowerCase().includes(q)
    );
  }, [categories, search]);

  const openCreateModal = () => {
    setEditing(null);
    setNamaKategori('');
    setErrorMsg('');
    setFormOpen(true);
  };

  const openEditModal = (cat: Kategori) => {
    setEditing(cat);
    setNamaKategori(cat.nama_kategori);
    setErrorMsg('');
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const result = editing
      ? await updateCategory(editing.id_kategori, {
          nama_kategori: namaKategori,
          deskripsi: editing.deskripsi ?? '',
        })
      : await addCategory({ nama_kategori: namaKategori, deskripsi: '' });

    if (!result.ok) {
      setErrorMsg(result.error ?? 'Gagal menyimpan kategori.');
      return;
    }
    setFormOpen(false);
  };

  const confirmDelete = async () => {
    if (!deletingCategory || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteCategory(deletingCategory.id_kategori);
      setDeletingCategory(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRestoreCategory = async (categoryId: number) => {
    if (restoringId !== null) return;
    setRestoringId(categoryId);
    try {
      await restoreCategory(categoryId);
    } finally {
      setRestoringId(null);
    }
  };

  const viewingProducts = useMemo(
    () =>
      viewingCategory
        ? products.filter((p) => p.id_kategori === viewingCategory.id_kategori)
        : [],
    [products, viewingCategory]
  );

  return (
    <div className="space-y-6">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Kategori"
          value={categories.length}
          helper="Klasifikasi katalog supermarket"
          icon={FolderKanban}
          tone="emerald"
        />
        <StatCard
          label="Kategori Aktif Terisi"
          value={categories.filter((c) => (productCountMap.get(c.id_kategori) ?? 0) > 0).length}
          helper="Memiliki minimal 1 produk"
          icon={Package}
          tone="sky"
        />
        <StatCard
          label="Total Produk Terkategorisasi"
          value={products.length}
          helper="Tersebar pada seluruh kategori"
          icon={Package}
          tone="slate"
        />
      </div>

      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau deskripsi kategori..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {deletedCategories.length > 0 && (
            <Button variant="outline" onClick={() => setRestoreModalOpen(true)}>
              <RotateCcw className="h-4 w-4" />
              Pulihkan Kategori ({deletedCategories.length})
            </Button>
          )}
          <Button onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Tambah Kategori
          </Button>
        </div>
      </div>

      {/* Category Table Card */}
      <Card>
        {filteredCategories.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="Kategori tidak ditemukan"
            description="Coba ubah kata kunci pencarian atau tambahkan kategori produk baru."
            action={
              <Button variant="secondary" onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                Tambah Kategori
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">ID</th>
                  <th className="px-4 py-3.5">Nama Kategori</th>
                  <th className="px-4 py-3.5">Deskripsi</th>
                  <th className="px-4 py-3.5 text-center">Jumlah Produk</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCategories.map((cat) => {
                  const count = productCountMap.get(cat.id_kategori) ?? 0;
                  return (
                    <tr key={cat.id_kategori} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5 text-xs font-medium text-slate-400 tabular-nums">
                        #{cat.id_kategori}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {cat.nama_kategori}
                      </td>
                      <td className="px-4 py-3.5 max-w-md text-xs text-slate-600">
                        {cat.deskripsi || <span className="italic text-slate-400">Tidak ada deskripsi</span>}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => setViewingCategory(cat)}
                          className="cursor-pointer"
                        >
                          <Badge variant={count > 0 ? 'success' : 'neutral'}>
                            {count} Produk
                          </Badge>
                        </button>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(cat)}
                            aria-label={`Edit ${cat.nama_kategori}`}
                          >
                            <Edit3 className="h-4 w-4" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() => setDeletingCategory(cat)}
                            aria-label={`Hapus ${cat.nama_kategori}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Kategori' : undefined}
        subtitle="Nama kategori harus unik dan tidak boleh kosong"
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Batal
            </Button>
            <Button type="submit" form="category-form">
              {editing ? 'Simpan Perubahan' : 'Tambah Kategori'}
            </Button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Nama Kategori *
            </label>
            <input
              type="text"
              value={namaKategori}
              onChange={(e) => setNamaKategori(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </form>
      </Modal>

      {/* View Products in Category Modal */}
      <Modal
        open={Boolean(viewingCategory)}
        onClose={() => setViewingCategory(null)}
        title={`Produk di Kategori: ${viewingCategory?.nama_kategori ?? ''}`}
        subtitle={`${viewingProducts.length} produk terdaftar`}
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setViewingCategory(null)}>
            Tutup
          </Button>
        }
      >
        {viewingProducts.length === 0 ? (
          <EmptyState
            icon={Package}
            title="Belum ada produk"
            description="Kategori ini belum memiliki produk yang terdaftar."
          />
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {viewingProducts.map((p) => (
              <div key={p.id_produk} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">{p.nama_produk}</p>
                  <p className="text-xs text-slate-400">
                    {p.kode_produk} • {p.merek} • Stok {p.jumlah_stok} {p.satuan}
                  </p>
                </div>
                <span className="text-sm font-semibold text-emerald-700 tabular-nums">
                  {formatRupiah(p.harga_jual)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal (Soft Delete) */}
      <Modal
        open={Boolean(deletingCategory)}
        onClose={() => {
          if (!isDeleting) setDeletingCategory(null);
        }}
        title="Konfirmasi Hapus Kategori"
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              disabled={isDeleting}
              onClick={() => setDeletingCategory(null)}
            >
              Batal
            </Button>
            <Button variant="danger" disabled={isDeleting} onClick={confirmDelete}>
              {isDeleting ? 'Menghapus...' : 'Ya, Hapus Kategori'}
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-slate-600">
          <p>
            Apakah Anda yakin ingin menghapus kategori{' '}
            <span className="font-semibold text-slate-900">
              {deletingCategory?.nama_kategori}
            </span>
            ?
          </p>
          {(productCountMap.get(deletingCategory?.id_kategori ?? 0) ?? 0) > 0 && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
              Terdapat{' '}
              <span className="font-semibold">
                {productCountMap.get(deletingCategory?.id_kategori ?? 0)} produk
              </span>{' '}
              yang terhubung dengan kategori ini. Produk tidak akan ikut terhapus, namun sementara tidak tersedia di POS hingga kategori dipulihkan atau produk dipindahkan ke kategori aktif lain.
            </p>
          )}
        </div>
      </Modal>

      {/* Restore Deleted Categories Modal (Admin Only) */}
      <Modal
        open={restoreModalOpen}
        onClose={() => {
          if (restoringId === null) setRestoreModalOpen(false);
        }}
        title="Pulihkan Kategori Terhapus"
        subtitle="Kategori yang dipulihkan akan muncul kembali di katalog aktif"
        size="md"
        footer={
          <Button
            variant="outline"
            disabled={restoringId !== null}
            onClick={() => setRestoreModalOpen(false)}
          >
            Tutup
          </Button>
        }
      >
        {deletedCategories.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="Tidak ada kategori terhapus"
            description="Semua kategori saat ini sudah berada pada daftar aktif."
          />
        ) : (
          <div className="space-y-3">
            <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
              Memulihkan kategori tidak akan mengaktifkan kembali produk yang sebelumnya sudah dihapus.
            </p>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {deletedCategories.map((cat) => {
                const linkedCount = productCountMap.get(cat.id_kategori) ?? 0;
                const isRestoring = restoringId === cat.id_kategori;
                return (
                  <div
                    key={cat.id_kategori}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {cat.nama_kategori}
                      </p>
                      <p className="text-xs text-slate-400">
                        #{cat.id_kategori} • {linkedCount} produk terhubung
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={restoringId !== null}
                      onClick={() => void handleRestoreCategory(cat.id_kategori)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {isRestoring ? 'Memulihkan...' : 'Pulihkan'}
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
