'use client';

import React from 'react';
import Link from 'next/link';
import { Printer, CheckCircle2, ExternalLink } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useSmartMart } from '@/context/SmartMartContext';
import { Penjualan, RincianPenjualan } from '@/types';
import { formatDateTime, formatRupiah } from '@/lib/utils';

interface ReceiptModalProps {
  open: boolean;
  onClose: () => void;
  sale: Penjualan | null;
  details: RincianPenjualan[];
}

export function ReceiptModal({ open, onClose, sale, details }: ReceiptModalProps) {
  const {
    cashiers,
    customers,
    customerMemberships,
    saleDiscountMeta,
    products,
    settings,
    showToast,
  } = useSmartMart();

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

  const handleSimulatedPrint = () => {
    showToast(`Preview struk ${sale.no_struk} siap dicetak.`, 'info');
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Preview Struk Pembayaran"
      subtitle="Tampilan struk transaksi SmartMart"
      size="sm"
      footer={
        <>
          <Link href={`/sales/${sale.id_penjualan}`} onClick={onClose}>
            <Button variant="ghost" size="sm">
              <ExternalLink className="h-4 w-4" />
              Rincian
            </Button>
          </Link>
          <Button variant="outline" onClick={handleSimulatedPrint}>
            <Printer className="h-4 w-4" />
            Cetak Struk
          </Button>
          <Button onClick={onClose}>
            <CheckCircle2 className="h-4 w-4" />
            Selesai
          </Button>
        </>
      }
    >
      <div className="mx-auto max-w-xs rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-5 font-mono text-xs text-slate-800">
        <div className="text-center border-b border-dashed border-slate-300 pb-3">
          <p className="text-sm font-bold tracking-wide text-slate-900 uppercase">
            {settings.nama_toko}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 font-sans">{settings.alamat_toko}</p>
          <p className="text-[11px] text-slate-500 font-sans">Telp: {settings.no_telepon_toko}</p>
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
            <span>{cashier ? `${cashier.nama_kasir} (${cashier.kode_kasir})` : 'Kasir'}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Pelanggan</span>
            <span className="text-right">
              {customer ? customer.nama_pelanggan : 'Pelanggan Umum'}
              {customerMeta?.is_member ? ' (Member)' : ''}
            </span>
          </div>
        </div>

        <div className="space-y-2 border-b border-dashed border-slate-300 py-3">
          {details.map((item) => {
            const product = products.find((p) => p.id_produk === item.id_produk);
            return (
              <div key={item.id_rincian_penjualan}>
                <p className="font-sans text-xs font-semibold text-slate-800">
                  {product?.nama_produk ?? `Produk #${item.id_produk}`}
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
            <span>Metode ({sale.metode_pembayaran})</span>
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
    </Modal>
  );
}
