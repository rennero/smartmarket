'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Calendar,
  Mail,
  MapPin,
  Phone,
  Printer,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDateTime, formatNumber, formatRupiah } from '@/lib/utils';

export default function PurchaseDetailPage() {
  const params = useParams<{ id: string }>();
  const purchaseId = Number(params.id);
  const { purchases, purchaseDetails, suppliers, resolveProduct, showToast } = useSmartMart();

  const purchase = useMemo(
    () => purchases.find((p) => p.id_pembelian === purchaseId) ?? null,
    [purchaseId, purchases]
  );

  const details = useMemo(
    () =>
      purchase
        ? purchaseDetails.filter((d) => d.id_pembelian === purchase.id_pembelian)
        : [],
    [purchase, purchaseDetails]
  );

  if (!purchase) {
    return (
      <Card>
        <EmptyState
          icon={ShoppingBag}
          title="Transaksi pembelian tidak ditemukan"
          description="Faktur pembelian yang Anda cari tidak tersedia saat ini."
          action={
            <Link href="/purchases">
              <Button>
                <ArrowLeft className="h-4 w-4" />
                Kembali ke Daftar Pembelian
              </Button>
            </Link>
          }
        />
      </Card>
    );
  }

  const supplier = suppliers.find((s) => s.id_pemasok === purchase.id_pemasok);
  const totalUnit = details.reduce((sum, d) => sum + d.jumlah_beli, 0);

  const handlePrint = () => {
    showToast(`Membuka dialog cetak faktur ${purchase.no_faktur}.`, 'info');
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href="/purchases">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Pembelian
          </Button>
        </Link>
        <Button variant="secondary" size="sm" onClick={handlePrint}>
          <Printer className="h-4 w-4" />
          Cetak Faktur Pembelian
        </Button>
      </div>

      {/* Header Info & Supplier Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title={`Faktur ${purchase.no_faktur}`}
            subtitle="Informasi dokumen pengadaan barang masuk"
            action={<Badge variant="success">Tercatat</Badge>}
          />
          <div className="space-y-4 p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Tanggal Pembelian</span>
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-900">
                  {formatDateTime(purchase.tanggal_pembelian)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <p className="text-xs text-slate-400">Total Unit Dibeli</p>
                <p className="mt-1 text-base font-bold text-slate-900 tabular-nums">
                  {formatNumber(totalUnit)} unit ({details.length} SKU)
                </p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
                <p className="text-xs text-emerald-700">Total Pembelian</p>
                <p className="mt-1 text-base font-bold text-emerald-800 tabular-nums">
                  {formatRupiah(purchase.total_pembelian)}
                </p>
              </div>
            </div>

            {purchase.keterangan && (
              <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Keterangan: </span>
                {purchase.keterangan}
              </div>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Informasi Pemasok"
            subtitle={supplier ? `PIC: ${supplier.nama_kontak}` : 'Data pemasok tidak ditemukan'}
            action={
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Truck className="h-5 w-5" />
              </div>
            }
          />
          <div className="space-y-2.5 p-5 text-xs text-slate-600">
            <p className="text-sm font-bold text-slate-900">
              {supplier ? supplier.nama_pemasok : 'Pemasok Dihapus'}
            </p>
            {supplier && (
              <>
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{supplier.no_telepon}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{supplier.email}</span>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{supplier.alamat}</span>
                </div>
              </>
            )}
          </div>
        </Card>
      </div>

      {/* Itemized Purchase Table */}
      <Card>
        <CardHeader
          title="Rincian Pembelian Produk"
          subtitle="Daftar produk, harga beli satuan, kuantitas, dan subtotal"
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Kode & Produk</th>
                <th className="px-4 py-3.5 text-right">Harga Beli</th>
                <th className="px-4 py-3.5 text-right">Jumlah Beli</th>
                <th className="px-5 py-3.5 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {details.map((item) => {
                const prod = resolveProduct(item.id_produk);
                return (
                  <tr key={item.id_rincian_pembelian}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {prod?.nama_produk ?? `Produk #${item.id_produk}`}
                      </p>
                      <p className="text-xs text-slate-400">
                        {prod
                          ? `${prod.kode_produk} • ${prod.merek} • ${prod.satuan}${prod.is_deleted ? ' • Dihapus dari katalog' : ''}`
                          : '-'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-right text-slate-600 tabular-nums">
                      {formatRupiah(item.harga_beli)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-slate-800 tabular-nums">
                      {formatNumber(item.jumlah_beli)} {prod?.satuan ?? ''}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-slate-900 tabular-nums">
                      {formatRupiah(item.subtotal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="border-t border-slate-200 bg-slate-50/80">
              <tr>
                <td
                  colSpan={3}
                  className="px-5 py-3.5 text-right text-xs font-bold uppercase text-slate-600"
                >
                  Total Pembelian
                </td>
                <td className="px-5 py-3.5 text-right text-lg font-bold text-emerald-700 tabular-nums">
                  {formatRupiah(purchase.total_pembelian)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
    </div>
  );
}
