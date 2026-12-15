'use client';

import React from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useSmartMart } from '@/context/SmartMartContext';
import { Pembelian, RincianPembelian } from '@/types';
import { formatDateTime, formatRupiah } from '@/lib/utils';

interface PurchaseDetailModalProps {
  open: boolean;
  onClose: () => void;
  purchase: Pembelian | null;
  details: RincianPembelian[];
}

export function PurchaseDetailModal({
  open,
  onClose,
  purchase,
  details,
}: PurchaseDetailModalProps) {
  const { suppliers, resolveProduct } = useSmartMart();

  if (!purchase) return null;

  const supplier = suppliers.find((s) => s.id_pemasok === purchase.id_pemasok);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Detail Pembelian ${purchase.no_faktur}`}
      subtitle={`Tanggal ${formatDateTime(purchase.tanggal_pembelian)}`}
      size="lg"
      footer={
        <>
          <Link href={`/purchases/${purchase.id_pembelian}`} onClick={onClose}>
            <Button variant="secondary">
              <ExternalLink className="h-4 w-4" />
              Buka Halaman Faktur
            </Button>
          </Link>
          <Button variant="outline" onClick={onClose}>
            Tutup
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3">
          <div>
            <p className="text-[11px] font-medium text-slate-500">Nomor Faktur</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">{purchase.no_faktur}</p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Pemasok</p>
            <p className="mt-0.5 text-sm font-medium text-slate-800">
              {supplier ? supplier.nama_pemasok : 'Pemasok Dihapus'}
            </p>
            {supplier && (
              <p className="text-xs text-slate-500">{supplier.nama_kontak}</p>
            )}
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">Total Pembelian</p>
            <p className="mt-0.5 text-base font-bold text-emerald-700 tabular-nums">
              {formatRupiah(purchase.total_pembelian)}
            </p>
          </div>
        </div>

        {purchase.keterangan && (
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
            <span className="font-semibold text-slate-700">Keterangan: </span>
            {purchase.keterangan}
          </div>
        )}

        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Produk</th>
                  <th className="px-4 py-3 text-right">Harga Beli</th>
                  <th className="px-4 py-3 text-right">Jumlah Beli</th>
                  <th className="px-4 py-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {details.map((item) => {
                  const prod = resolveProduct(item.id_produk);
                  return (
                    <tr key={item.id_rincian_pembelian}>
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
                        {formatRupiah(item.harga_beli)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium text-slate-800">
                        {item.jumlah_beli} {prod?.satuan ?? ''}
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
      </div>
    </Modal>
  );
}
