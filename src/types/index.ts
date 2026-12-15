export type SatuanProduk = 'Pcs' | 'Pak' | 'Dus' | 'Kg' | 'Liter';

export type StockStatus = 'Tersedia' | 'Stok menipis' | 'Habis';

export type MetodePembayaran = 'Tunai';

export interface Kategori {
  id_kategori: number;
  nama_kategori: string;
  deskripsi?: string;
  /** Soft delete flag: true jika kategori dihapus dari katalog aktif namun tetap dipertahankan untuk riwayat */
  is_deleted?: boolean;
}

export interface Produk {
  id_produk: number;
  id_kategori: number;
  kode_produk: string;
  nama_produk: string;
  merek: string;
  satuan: SatuanProduk;
  harga_jual: number;
  jumlah_stok: number;
  stok_minimum: number;
  status_aktif: boolean;
  /** Soft delete flag: true jika produk dihapus dari katalog namun tetap dipertahankan untuk riwayat transaksi */
  is_deleted?: boolean;
  /** Optional frontend-only product image preview (Data URL or image path) */
  gambar_produk?: string;
}

export interface Pemasok {
  id_pemasok: number;
  nama_pemasok: string;
  nama_kontak: string;
  no_telepon: string;
  alamat: string;
  email: string;
}

export interface Pembelian {
  id_pembelian: number;
  id_pemasok: number;
  no_faktur: string;
  tanggal_pembelian: string;
  total_pembelian: number;
  keterangan?: string;
}

export interface RincianPembelian {
  id_rincian_pembelian: number;
  id_pembelian: number;
  id_produk: number;
  jumlah_beli: number;
  harga_beli: number;
  subtotal: number;
}

export interface Pelanggan {
  id_pelanggan: number;
  nama_pelanggan: string;
  no_telepon?: string;
  alamat?: string;
}

export interface Kasir {
  id_kasir: number;
  kode_kasir: string;
  nama_kasir: string;
  no_telepon: string;
  status_aktif: boolean;
}

export interface Penjualan {
  id_penjualan: number;
  id_kasir: number;
  id_pelanggan: number | null;
  no_struk: string;
  tanggal_penjualan: string;
  total_harga: number;
  metode_pembayaran: MetodePembayaran;
  jumlah_bayar: number;
}

export interface RincianPenjualan {
  id_rincian_penjualan: number;
  id_penjualan: number;
  id_produk: number;
  jumlah_jual: number;
  harga_satuan: number;
  subtotal: number;
}

export interface StoreSettings {
  nama_toko: string;
  slogan: string;
  alamat_toko: string;
  no_telepon_toko: string;
  email_toko: string;
  catatan_struk: string;
  mata_uang: string;
  operator_aktif: string;
}

export interface PurchaseCartItem {
  id_produk: number;
  jumlah_beli: number;
  harga_beli: number;
  subtotal: number;
}

export interface PosCartItem {
  id_produk: number;
  jumlah_jual: number;
  harga_satuan: number;
  subtotal: number;
}

// Frontend-only Customer Membership extensions (compatible with Pelanggan entity)
export type MembershipStatus = 'Active' | 'Inactive';

export interface CustomerMembershipMeta {
  is_member: boolean;
  registration_date?: string;
  membership_status?: MembershipStatus;
}

export type MemberCustomer = Pelanggan & CustomerMembershipMeta;

// Frontend-only Sale discount breakdown metadata (preserves Penjualan entity structure)
export interface SaleDiscountMeta {
  subtotal_before_discount: number;
  discount_rate: number;
  discount_amount: number;
  final_total: number;
  is_member_discount: boolean;
}

export interface MembershipDiscountSummary {
  subtotal: number;
  isEligible: boolean;
  discountRate: number;
  discountAmount: number;
  finalTotal: number;
  remainingForDiscount: number;
  reason:
    | 'eligible'
    | 'non_member'
    | 'inactive_member'
    | 'below_threshold'
    | 'empty_cart';
}
