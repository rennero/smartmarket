import type {
  CustomerMembershipMeta,
  Kasir,
  Kategori,
  MembershipStatus,
  Pelanggan,
  Pemasok,
  Pembelian,
  Penjualan,
  Produk,
  RincianPembelian,
  RincianPenjualan,
  SaleDiscountMeta,
  SatuanProduk,
} from '@/types';

const VALID_SATUAN: ReadonlySet<string> = new Set<SatuanProduk>([
  'Pcs',
  'Pak',
  'Dus',
  'Kg',
  'Liter',
]);

export interface ApiCategoryRow {
  idKategori: number | string;
  namaKategori: string;
  deskripsi?: string | null;
  isDeleted?: boolean;
}

export interface ApiProductRow {
  idProduk: number | string;
  idKategori: number | string;
  kodeProduk: string;
  namaProduk: string;
  merek?: string | null;
  satuan: string;
  hargaJual: number | string;
  jumlahStok: number | string;
  stokMinimum: number | string;
  statusAktif: boolean;
  isDeleted?: boolean;
  gambarProduk?: string | null;
  kategori?: ApiCategoryRow | null;
}

export interface ApiSupplierRow {
  idPemasok: number | string;
  namaPemasok: string;
  namaKontak?: string | null;
  noTelepon: string;
  alamat: string;
  email?: string | null;
}

export interface ApiCustomerRow {
  idPelanggan: number | string;
  namaPelanggan: string;
  noTelepon?: string | null;
  alamat?: string | null;
  isMember?: boolean;
  tanggalDaftarMember?: string | Date | null;
}

export interface ApiCashierRow {
  idKasir: number | string;
  kodeKasir: string;
  namaKasir: string;
  noTelepon?: string | null;
  statusAktif: boolean;
  _count?: {
    penjualan?: number;
  };
}

export interface ApiPurchaseDetailRow {
  idRincianPembelian: number | string;
  idPembelian: number | string;
  idProduk: number | string;
  jumlahBeli: number | string;
  hargaBeli: number | string;
  subtotal: number | string;
  produk?: ApiProductRow | null;
}

export interface ApiPurchaseRow {
  idPembelian: number | string;
  idPemasok: number | string;
  noFaktur: string;
  tanggalPembelian: string | Date;
  totalPembelian: number | string;
  keterangan?: string | null;
  rincian?: ApiPurchaseDetailRow[];
}

export interface ApiSaleDetailRow {
  idRincianPenjualan: number | string;
  idPenjualan: number | string;
  idProduk: number | string;
  jumlahJual: number | string;
  hargaSatuan: number | string;
  subtotal: number | string;
  produk?: ApiProductRow | null;
}

export interface ApiSaleRow {
  idPenjualan: number | string;
  idKasir: number | string;
  idPelanggan?: number | string | null;
  noStruk: string;
  tanggalPenjualan: string | Date;
  totalHarga: number | string;
  metodePembayaran?: string | null;
  diskonNominal?: number | string | null;
  totalBayar?: number | string | null;
  jumlahBayar: number | string;
  kembalian?: number | string | null;
  rincian?: ApiSaleDetailRow[];
}

function toIsoDate(value: string | Date | null | undefined): string {
  if (!value) return new Date().toISOString();
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

export function mapApiCategory(row: ApiCategoryRow): Kategori {
  return {
    id_kategori: Number(row.idKategori),
    nama_kategori: String(row.namaKategori),
    deskripsi: row.deskripsi ?? undefined,
    is_deleted: Boolean(row.isDeleted ?? false),
  };
}

export function mapApiProduct(
  row: ApiProductRow,
  localImagePreview?: string
): Produk {
  const unit: SatuanProduk = VALID_SATUAN.has(row.satuan)
    ? (row.satuan as SatuanProduk)
    : 'Pcs';

  return {
    id_produk: Number(row.idProduk),
    id_kategori: Number(row.idKategori),
    kode_produk: String(row.kodeProduk),
    nama_produk: String(row.namaProduk),
    merek: row.merek?.trim() || '-',
    satuan: unit,
    harga_jual: Number(row.hargaJual),
    jumlah_stok: Number(row.jumlahStok),
    stok_minimum: Number(row.stokMinimum),
    status_aktif: Boolean(row.statusAktif),
    is_deleted: Boolean(row.isDeleted ?? false),
    gambar_produk: localImagePreview || row.gambarProduk || undefined,
  };
}

export function mapApiSupplier(row: ApiSupplierRow): Pemasok {
  return {
    id_pemasok: Number(row.idPemasok),
    nama_pemasok: String(row.namaPemasok),
    nama_kontak: row.namaKontak?.trim() || '-',
    no_telepon: String(row.noTelepon),
    alamat: String(row.alamat),
    email: row.email?.trim() || '-',
  };
}

export function mapApiCustomer(
  row: ApiCustomerRow,
  existingStatus?: MembershipStatus
): { customer: Pelanggan; membership: CustomerMembershipMeta } {
  const customer: Pelanggan = {
    id_pelanggan: Number(row.idPelanggan),
    nama_pelanggan: String(row.namaPelanggan),
    no_telepon: row.noTelepon ?? undefined,
    alamat: row.alamat ?? undefined,
  };

  const membership: CustomerMembershipMeta = row.isMember
    ? {
        is_member: true,
        registration_date: row.tanggalDaftarMember
          ? toIsoDate(row.tanggalDaftarMember)
          : undefined,
        membership_status: existingStatus ?? 'Active',
      }
    : { is_member: false };

  return { customer, membership };
}

export function mapApiCashier(row: ApiCashierRow): Kasir {
  return {
    id_kasir: Number(row.idKasir),
    kode_kasir: String(row.kodeKasir),
    nama_kasir: String(row.namaKasir),
    no_telepon: row.noTelepon?.trim() ?? '',
    status_aktif: Boolean(row.statusAktif),
  };
}

export function mapApiPurchase(row: ApiPurchaseRow): {
  purchase: Pembelian;
  details: RincianPembelian[];
  referencedProducts: Produk[];
  referencedCategories: Kategori[];
} {
  const purchase: Pembelian = {
    id_pembelian: Number(row.idPembelian),
    id_pemasok: Number(row.idPemasok),
    no_faktur: String(row.noFaktur),
    tanggal_pembelian: toIsoDate(row.tanggalPembelian),
    total_pembelian: Number(row.totalPembelian),
    keterangan: row.keterangan ?? undefined,
  };

  const referencedProducts: Produk[] = [];
  const referencedCategories: Kategori[] = [];
  const details: RincianPembelian[] = (row.rincian ?? []).map((item) => {
    if (item.produk) {
      referencedProducts.push(mapApiProduct(item.produk));
      if (item.produk.kategori) {
        referencedCategories.push(mapApiCategory(item.produk.kategori));
      }
    }
    return {
      id_rincian_pembelian: Number(item.idRincianPembelian),
      id_pembelian: Number(item.idPembelian),
      id_produk: Number(item.idProduk),
      jumlah_beli: Number(item.jumlahBeli),
      harga_beli: Number(item.hargaBeli),
      subtotal: Number(item.subtotal),
    };
  });

  return { purchase, details, referencedProducts, referencedCategories };
}

export function mapApiSale(row: ApiSaleRow): {
  sale: Penjualan;
  details: RincianPenjualan[];
  discountMeta?: SaleDiscountMeta;
  referencedProducts: Produk[];
  referencedCategories: Kategori[];
} {
  const rawSubtotal = Number(row.totalHarga);
  const discountAmount = Number(row.diskonNominal ?? 0);
  const finalTotal =
    row.totalBayar != null
      ? Number(row.totalBayar)
      : Math.max(0, rawSubtotal - discountAmount);

  const sale: Penjualan = {
    id_penjualan: Number(row.idPenjualan),
    id_kasir: Number(row.idKasir),
    id_pelanggan: row.idPelanggan != null ? Number(row.idPelanggan) : null,
    no_struk: String(row.noStruk),
    tanggal_penjualan: toIsoDate(row.tanggalPenjualan),
    total_harga: finalTotal,
    metode_pembayaran: 'Tunai',
    jumlah_bayar: Number(row.jumlahBayar),
  };

  const referencedProducts: Produk[] = [];
  const referencedCategories: Kategori[] = [];
  const details: RincianPenjualan[] = (row.rincian ?? []).map((item) => {
    if (item.produk) {
      referencedProducts.push(mapApiProduct(item.produk));
      if (item.produk.kategori) {
        referencedCategories.push(mapApiCategory(item.produk.kategori));
      }
    }
    return {
      id_rincian_penjualan: Number(item.idRincianPenjualan),
      id_penjualan: Number(item.idPenjualan),
      id_produk: Number(item.idProduk),
      jumlah_jual: Number(item.jumlahJual),
      harga_satuan: Number(item.hargaSatuan),
      subtotal: Number(item.subtotal),
    };
  });

  const discountMeta: SaleDiscountMeta | undefined =
    discountAmount > 0
      ? {
          subtotal_before_discount: rawSubtotal,
          discount_rate: rawSubtotal > 0 ? discountAmount / rawSubtotal : 0.1,
          discount_amount: discountAmount,
          final_total: finalTotal,
          is_member_discount: true,
        }
      : undefined;

  return { sale, details, discountMeta, referencedProducts, referencedCategories };
}
