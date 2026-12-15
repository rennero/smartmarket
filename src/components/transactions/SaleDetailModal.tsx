'use client';

import React from 'react';
import Link from 'next/link';
import { ExternalLink, ReceiptText } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { MemberBadge } from '@/components/members/MemberBadge';
import { useSmartMart } from '@/context/SmartMartContext';
import { Penjualan, RincianPenjualan } from '@/types';
import { formatDateTime, formatRupiah } from '@/lib/utils';

interface SaleDetailModalProps {
  open: boolean;
  onClose: () => void;
  sale: Penjualan | null;
  details: RincianPenjualan[];
  onPreviewReceipt?: () => void;
}

export function SaleDetailModal({
  open,
  onClose,
  sale,
  details,
  onPreviewReceipt,
}: SaleDetailModalProps) {
  const { cashiers, customers, customerMemberships, saleDiscountMeta, resolveProduct } =
    useSmartMart();

  if (!sale) return null;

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

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Detail Transaksi ${sale.no_struk}`}
      subtitle={`Tanggal ${formatDateTime(sale.tanggal_penjualan)}`}
      size="lg"
      footer={
        <>
          <Link href={`/sales/${sale.id_penjualan}`} onClick={onClose}>
            <Button variant="outline">
              <ExternalLink className="h-4 w-4" />
              Halaman Rincian
            </Button>
          </Link>
          {onPreviewReceipt && (
            <Button variant="secondary" onClick={onPreviewReceipt}>
              <ReceiptText className="h-4 w-4" />
              Preview Struk
            </Button>
          )}
          <Button variant="outline" onClick={onClose}>
            Tutup
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-[11px] font-medium text-slate-500">Nomor Struk</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">{sale.no_struk}</p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Petugas Kasir</p>
            <p className="mt-0.5 text-sm font-medium text-slate-800">
              {cashier ? cashier.nama_kasir : 'Kasir Dihapus'}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Pelanggan</p>
            <p className="mt-0.5 text-sm font-medium text-slate-800">
              {customer ? customer.nama_pelanggan : 'Pelanggan Umum'}
            </p>
            {customerMeta?.is_member && (
              <div className="mt-1">
                <MemberBadge
                  isMember
                  status={customerMeta.membership_status}
                  compact
                />
              </div>
            )}
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Metode Bayar</p>
            <div className="mt-1">
              <Badge variant={methodVariant}>{sale.metode_pembayaran}</Badge>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Produk</th>
                  <th className="px-4 py-3 text-right">Harga Satuan</th>
                  <th className="px-4 py-3 text-right">Jumlah</th>
                  <th className="px-4 py-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {details.map((item) => {
                  const prod = resolveProduct(item.id_produk);
                  return (
                    <tr key={item.id_rincian_penjualan}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">
                          {prod?.nama_produk ?? `Produk #${item.id_produk}`}
                        </p>
                        {prod && (
                          <p className="text-xs text-slate-400">
                            {prod.kode_produk} • {prod.satuan}
                            {prod.is_deleted ? ' • Dihapus dari katalog' : ''}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                        {formatRupiah(item.harga_satuan)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium text-slate-800">
                        {item.jumlah_jual}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-slate-900">
                        {formatRupiah(item.subtotal)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="ml-auto max-w-xs space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-sm">
          {discountAmount > 0 && (
            <>
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-medium text-slate-800 tabular-nums">
                  {formatRupiah(rawSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Diskon Member (10%)</span>
                <span className="font-semibold tabular-nums">
                  - {formatRupiah(discountAmount)}
                </span>
              </div>
            </>
          )}
          <div className="flex justify-between text-slate-600">
            <span>{discountAmount > 0 ? 'Total Akhir' : 'Total Harga'}</span>
            <span className="font-bold text-slate-900 tabular-nums">
              {formatRupiah(sale.total_harga)}
            </span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Jumlah Bayar</span>
            <span className="font-medium text-slate-800 tabular-nums">
              {formatRupiah(sale.jumlah_bayar)}
            </span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold text-emerald-700">
            <span>Kembalian</span>
            <span className="tabular-nums">{formatRupiah(kembalian)}</span>
          </div>
        </div>
      </div>
    </Modal>
  );
}
