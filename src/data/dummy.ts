import type {
  CustomerMembershipMeta,
  Kasir,
  Kategori,
  Pelanggan,
  Pemasok,
  Pembelian,
  Penjualan,
  Produk,
  RincianPembelian,
  RincianPenjualan,
  StoreSettings,
} from '@/types';

// Seluruh data awal entitas operasional sengaja dikosongkan.
// Sumber data utama SmartMart sekarang berasal dari database MySQL melalui Prisma API (/api/*).
export const initialCategories: Kategori[] = [];

export const initialProducts: Produk[] = [];

export const initialSuppliers: Pemasok[] = [];

export const initialCustomers: Pelanggan[] = [];

// Struktur awal metadata membership (diisi ulang secara dinamis dari tabel `pelanggan` MySQL)
export const initialCustomerMemberships: Record<number, CustomerMembershipMeta> = {};

export const initialCashiers: Kasir[] = [];

export const initialPurchases: Pembelian[] = [];

export const initialPurchaseDetails: RincianPembelian[] = [];

export const initialSales: Penjualan[] = [];

export const initialSaleDetails: RincianPenjualan[] = [];

// Konfigurasi identitas toko & footer struk (belum memiliki tabel khusus di database)
export const initialStoreSettings: StoreSettings = {
  nama_toko: 'SmartMart Supermarket',
  slogan: 'Segar, Lengkap, dan Terjangkau Setiap Hari',
  alamat_toko: 'Jl. Pulo, Reuleut Tim., Kec. Muara Batu',
  no_telepon_toko: '(021) 5091-8800',
  email_toko: 'halo@smartmart.co.id',
  catatan_struk: 'Terima kasih telah berbelanja di SmartMart! Barang yang sudah dibeli tidak dapat ditukar kecuali ada cacat produksi.',
  mata_uang: 'IDR (Rp)',
  operator_aktif: 'Admin Operasional',
};
