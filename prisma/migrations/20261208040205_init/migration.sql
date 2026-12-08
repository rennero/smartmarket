-- CreateTable
CREATE TABLE `kategori` (
    `id_kategori` INTEGER NOT NULL AUTO_INCREMENT,
    `nama_kategori` VARCHAR(100) NOT NULL,
    `deskripsi` TEXT NULL,

    UNIQUE INDEX `kategori_nama_kategori_key`(`nama_kategori`),
    PRIMARY KEY (`id_kategori`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `produk` (
    `id_produk` INTEGER NOT NULL AUTO_INCREMENT,
    `id_kategori` INTEGER NOT NULL,
    `kode_produk` VARCHAR(50) NOT NULL,
    `nama_produk` VARCHAR(150) NOT NULL,
    `merek` VARCHAR(100) NULL,
    `satuan` VARCHAR(20) NOT NULL,
    `harga_jual` DECIMAL(12, 2) NOT NULL,
    `jumlah_stok` DECIMAL(10, 3) NOT NULL DEFAULT 0,
    `stok_minimum` DECIMAL(10, 3) NOT NULL DEFAULT 0,
    `status_aktif` BOOLEAN NOT NULL DEFAULT true,
    `gambar_produk` VARCHAR(255) NULL,

    UNIQUE INDEX `produk_kode_produk_key`(`kode_produk`),
    INDEX `produk_id_kategori_idx`(`id_kategori`),
    PRIMARY KEY (`id_produk`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pemasok` (
    `id_pemasok` INTEGER NOT NULL AUTO_INCREMENT,
    `nama_pemasok` VARCHAR(150) NOT NULL,
    `nama_kontak` VARCHAR(100) NULL,
    `no_telepon` VARCHAR(20) NOT NULL,
    `alamat` TEXT NOT NULL,
    `email` VARCHAR(150) NULL,

    PRIMARY KEY (`id_pemasok`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pembelian` (
    `id_pembelian` INTEGER NOT NULL AUTO_INCREMENT,
    `id_pemasok` INTEGER NOT NULL,
    `no_faktur` VARCHAR(100) NOT NULL,
    `tanggal_pembelian` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `total_pembelian` DECIMAL(14, 2) NOT NULL DEFAULT 0,
    `keterangan` TEXT NULL,

    INDEX `pembelian_tanggal_pembelian_idx`(`tanggal_pembelian`),
    UNIQUE INDEX `pembelian_id_pemasok_no_faktur_key`(`id_pemasok`, `no_faktur`),
    PRIMARY KEY (`id_pembelian`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pelanggan` (
    `id_pelanggan` INTEGER NOT NULL AUTO_INCREMENT,
    `nama_pelanggan` VARCHAR(150) NOT NULL,
    `no_telepon` VARCHAR(20) NULL,
    `alamat` TEXT NULL,
    `is_member` BOOLEAN NOT NULL DEFAULT false,
    `tanggal_daftar_member` DATETIME(0) NULL,

    PRIMARY KEY (`id_pelanggan`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kasir` (
    `id_kasir` INTEGER NOT NULL AUTO_INCREMENT,
    `kode_kasir` VARCHAR(50) NOT NULL,
    `nama_kasir` VARCHAR(150) NOT NULL,
    `no_telepon` VARCHAR(20) NULL,
    `status_aktif` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `kasir_kode_kasir_key`(`kode_kasir`),
    PRIMARY KEY (`id_kasir`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `penjualan` (
    `id_penjualan` INTEGER NOT NULL AUTO_INCREMENT,
    `id_kasir` INTEGER NOT NULL,
    `id_pelanggan` INTEGER NULL,
    `no_struk` VARCHAR(100) NOT NULL,
    `tanggal_penjualan` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `total_harga` DECIMAL(14, 2) NOT NULL,
    `metode_pembayaran` VARCHAR(20) NOT NULL DEFAULT 'tunai',
    `diskon_nominal` DECIMAL(14, 2) NOT NULL DEFAULT 0,
    `total_bayar` DECIMAL(14, 2) NOT NULL,
    `jumlah_bayar` DECIMAL(14, 2) NOT NULL,
    `kembalian` DECIMAL(14, 2) NOT NULL DEFAULT 0,

    UNIQUE INDEX `penjualan_no_struk_key`(`no_struk`),
    INDEX `penjualan_tanggal_penjualan_idx`(`tanggal_penjualan`),
    INDEX `penjualan_id_pelanggan_idx`(`id_pelanggan`),
    PRIMARY KEY (`id_penjualan`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rincian_pembelian` (
    `id_rincian_pembelian` INTEGER NOT NULL AUTO_INCREMENT,
    `id_pembelian` INTEGER NOT NULL,
    `id_produk` INTEGER NOT NULL,
    `jumlah_beli` DECIMAL(10, 3) NOT NULL,
    `harga_beli` DECIMAL(12, 2) NOT NULL,
    `subtotal` DECIMAL(14, 2) NOT NULL,

    UNIQUE INDEX `rincian_pembelian_id_pembelian_id_produk_key`(`id_pembelian`, `id_produk`),
    PRIMARY KEY (`id_rincian_pembelian`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rincian_penjualan` (
    `id_rincian_penjualan` INTEGER NOT NULL AUTO_INCREMENT,
    `id_penjualan` INTEGER NOT NULL,
    `id_produk` INTEGER NOT NULL,
    `jumlah_jual` DECIMAL(10, 3) NOT NULL,
    `harga_satuan` DECIMAL(12, 2) NOT NULL,
    `subtotal` DECIMAL(14, 2) NOT NULL,

    UNIQUE INDEX `rincian_penjualan_id_penjualan_id_produk_key`(`id_penjualan`, `id_produk`),
    PRIMARY KEY (`id_rincian_penjualan`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `produk` ADD CONSTRAINT `produk_id_kategori_fkey` FOREIGN KEY (`id_kategori`) REFERENCES `kategori`(`id_kategori`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `pembelian` ADD CONSTRAINT `pembelian_id_pemasok_fkey` FOREIGN KEY (`id_pemasok`) REFERENCES `pemasok`(`id_pemasok`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `penjualan` ADD CONSTRAINT `penjualan_id_kasir_fkey` FOREIGN KEY (`id_kasir`) REFERENCES `kasir`(`id_kasir`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `penjualan` ADD CONSTRAINT `penjualan_id_pelanggan_fkey` FOREIGN KEY (`id_pelanggan`) REFERENCES `pelanggan`(`id_pelanggan`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rincian_pembelian` ADD CONSTRAINT `rincian_pembelian_id_pembelian_fkey` FOREIGN KEY (`id_pembelian`) REFERENCES `pembelian`(`id_pembelian`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rincian_pembelian` ADD CONSTRAINT `rincian_pembelian_id_produk_fkey` FOREIGN KEY (`id_produk`) REFERENCES `produk`(`id_produk`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rincian_penjualan` ADD CONSTRAINT `rincian_penjualan_id_penjualan_fkey` FOREIGN KEY (`id_penjualan`) REFERENCES `penjualan`(`id_penjualan`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `rincian_penjualan` ADD CONSTRAINT `rincian_penjualan_id_produk_fkey` FOREIGN KEY (`id_produk`) REFERENCES `produk`(`id_produk`) ON DELETE RESTRICT ON UPDATE CASCADE;
