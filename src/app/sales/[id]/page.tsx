'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  Printer,
  ReceiptText,
  UserCheck,
  Users,
} from 'lucide-react';
import { useSmartMart } from '@/context/SmartMartContext';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { MemberBadge } from '@/components/members/MemberBadge';
import { formatDateTime, formatRupiah } from '@/lib/utils';

export default function SaleDetailPage() {
  const params = useParams<{ id: string }>();
  const saleId = Number(params.id);
  const {
    sales,
    saleDetails,
    saleDiscountMeta,
    resolveProduct,
    cashiers,
    customers,
    customerMemberships,
    settings,
    showToast,
  } = useSmartMart();

  const sale = useMemo(
    () => sales.find((s) => s.id_penjualan === saleId) ?? null,
    [saleId, sales]
  );

  const details = useMemo(
    () => (sale ? saleDetails.filter((d) => d.id_penjualan === sale.id_penjualan) : []),
    [sale, saleDetails]
  );

  if (!sale) {
    return (
      <Card>
        <EmptyState
          icon={ReceiptText}
          title="Transaksi penjualan tidak ditemukan"
          description="Nomor transaksi yang Anda buka tidak tersedia saat ini."
          action={
            <Link href="/sales">
              <Button>
                <ArrowLeft className="h-4 w-4" />
                Kembali ke Riwayat Penjualan
              </Button>
            </Link>
          }
        />
      </Card>
    );
  }

  const cashier = cashiers.find((c) => c.id_kasir === sale.id_kasir);
  const customer = sale.id_pelanggan
    ? customers.find((c) => c.id_pelanggan === sale.id_pelanggan)
    : null;
  const customerMeta = sale.id_pelanggan ? customerMemberships[sale.id_pelanggan] : null;
  const discountMeta = saleDiscountMeta[sale.id_penjualan];
  const rawSubtotal =
    discountMeta?.subtotal_before_discount ??
    details.reduce((sum, item) => sum + item.subtotal, 0);
  const discountAmount =
    discountMeta?.discount_amount ?? Math.max(0, rawSubtotal - sale.total_harga);
  const kembalian = Math.max(0, sale.jumlah_bayar - sale.total_harga);

  const methodVariant = 'success' as const;

  const handlePrint = () => {
    showToast(`Membuka dialog cetak untuk struk ${sale.no_struk}.`, 'info');
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href="/sales">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Riwayat Penjualan
          </Button>
        </Link>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handlePrint}>
            <Printer className="h-4 w-4" />
            Cetak / Print Struk
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Detailed Transaction Breakdown */}
        <div className="space-y-6 xl:col-span-8">
          <Card>
            <CardHeader
              title={`Rincian Transaksi ${sale.no_struk}`}
              subtitle={`Dicatat pada ${formatDateTime(sale.tanggal_penjualan)}`}
              action={<Badge variant={methodVariant}>{sale.metode_pembayaran}</Badge>}
            />

            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Tanggal</span>
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-900">
                  {formatDateTime(sale.tanggal_penjualan)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Petugas Kasir</span>
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-900">
                  {cashier ? cashier.nama_kasir : 'Kasir Dihapus'}
                </p>
                {cashier && (
                  <p className="text-[11px] text-slate-400">{cashier.kode_kasir}</p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Users className="h-3.5 w-3.5" />
                  <span>Pelanggan</span>
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-900">
                  {customer ? customer.nama_pelanggan : 'Pelanggan Umum'}
                </p>
                {customer?.no_telepon && (
                  <p className="text-[11px] text-slate-400">{customer.no_telepon}</p>
                )}
                {customerMeta?.is_member && (
                  <div className="mt-1.5">
                    <MemberBadge
                      isMember
                      status={customerMeta.membership_status}
                      compact
                    />
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <CreditCard className="h-3.5 w-3.5" />
                  <span>Metode Pembayaran</span>
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-900">
                  {sale.metode_pembayaran}
                </p>
                <p className="text-[11px] text-emerald-700 font-medium">Lunas</p>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Daftar Produk Dibeli"
              subtitle={`${details.length} jenis produk dalam transaksi ini`}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/90 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Kode & Produk</th>
                    <th className="px-4 py-3.5 text-right">Harga Satuan</th>
                    <th className="px-4 py-3.5 text-right">Jumlah</th>
                    <th className="px-5 py-3.5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {details.map((item) => {
                    const prod = resolveProduct(item.id_produk);
                    return (
                      <tr key={item.id_rincian_penjualan}>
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
                          {formatRupiah(item.harga_satuan)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold text-slate-800 tabular-nums">
                          {item.jumlah_jual}
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-slate-900 tabular-nums">
                          {formatRupiah(item.subtotal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t border-slate-200 bg-slate-50/70">
                  {discountAmount > 0 && (
                    <>
                      <tr>
                        <td colSpan={3} className="px-5 py-2 text-right text-xs font-medium text-slate-500">
                          Subtotal
                        </td>
                        <td className="px-5 py-2 text-right text-sm font-semibold text-slate-800 tabular-nums">
                          {formatRupiah(rawSubtotal)}
                        </td>
                      </tr>
                      <tr>
                        <td colSpan={3} className="px-5 py-2 text-right text-xs font-semibold text-emerald-700">
                          Diskon Member (10%)
                        </td>
                        <td className="px-5 py-2 text-right text-sm font-semibold text-emerald-700 tabular-nums">
                          - {formatRupiah(discountAmount)}
                        </td>
                      </tr>
                    </>
                  )}
                  <tr>
                    <td colSpan={3} className="px-5 py-3 text-right text-xs font-semibold text-slate-600">
                      {discountAmount > 0 ? 'Total Akhir' : 'Total Harga'}
                    </td>
                    <td className="px-5 py-3 text-right text-base font-bold text-slate-900 tabular-nums">
                      {formatRupiah(sale.total_harga)}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={3} className="px-5 py-2 text-right text-xs font-medium text-slate-500">
                      Jumlah Bayar ({sale.metode_pembayaran})
                    </td>
                    <td className="px-5 py-2 text-right text-sm font-semibold text-slate-800 tabular-nums">
                      {formatRupiah(sale.jumlah_bayar)}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={3} className="px-5 py-3 text-right text-xs font-bold text-emerald-700">
                      Kembalian
                    </td>
                    <td className="px-5 py-3 text-right text-base font-bold text-emerald-700 tabular-nums">
                      {formatRupiah(kembalian)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Card>
        </div>

        {/* Right: Embedded Thermal Receipt Preview */}
        <div className="xl:col-span-4">
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-semibold text-slate-900 no-print">
              Preview Struk Digital
            </h3>
            <div className="mx-auto max-w-xs rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-5 font-mono text-xs text-slate-800">
              <div className="border-b border-dashed border-slate-300 pb-3 text-center">
                <p className="text-sm font-bold tracking-wide text-slate-900 uppercase">
                  {settings.nama_toko}
                </p>
                <p className="mt-0.5 font-sans text-[11px] text-slate-500">
                  {settings.alamat_toko}
                </p>
                <p className="font-sans text-[11px] text-slate-500">
                  Telp: {settings.no_telepon_toko}
                </p>
              </div>

              <div className="space-y-1 border-b border-dashed border-slate-300 py-3 text-[11px]">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">No. Struk</span>
                  <span className="font-semibold text-slate-900">{sale.no_struk}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Tanggal</span>
                  <span>{formatDateTime(sale.tanggal_penjualan)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Kasir</span>
                  <span>{cashier ? cashier.nama_kasir : 'Kasir'}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Pelanggan</span>
                  <span className="text-right">
                    {customer ? customer.nama_pelanggan : 'Umum'}
                    {customerMeta?.is_member ? ' (Member)' : ''}
                  </span>
                </div>
              </div>

              <div className="space-y-2 border-b border-dashed border-slate-300 py-3">
                {details.map((item) => {
                  const prod = resolveProduct(item.id_produk);
                  return (
                    <div key={item.id_rincian_penjualan}>
                      <p className="font-sans text-xs font-semibold text-slate-800">
                        {prod?.nama_produk ?? `Produk #${item.id_produk}`}
                      </p>
                      <div className="flex justify-between text-[11px] text-slate-600">
                        <span>
                          {item.jumlah_jual} x {formatRupiah(item.harga_satuan)}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {formatRupiah(item.subtotal)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5 py-3 text-[11px]">
                {discountAmount > 0 && (
                  <>
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span>{formatRupiah(rawSubtotal)}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-emerald-700">
                      <span>Diskon Member (10%)</span>
                      <span>- {formatRupiah(discountAmount)}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between text-xs font-bold text-slate-900">
                  <span>TOTAL</span>
                  <span>{formatRupiah(sale.total_harga)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Bayar ({sale.metode_pembayaran})</span>
                  <span>{formatRupiah(sale.jumlah_bayar)}</span>
                </div>
                <div className="flex justify-between font-semibold text-emerald-700">
                  <span>Kembalian</span>
                  <span>{formatRupiah(kembalian)}</span>
                </div>
              </div>

              <div className="border-t border-dashed border-slate-300 pt-3 text-center font-sans text-[11px] text-slate-500">
                {settings.catatan_struk}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
