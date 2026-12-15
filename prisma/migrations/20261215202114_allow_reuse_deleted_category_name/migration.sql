-- DropIndex
DROP INDEX `kategori_nama_kategori_key` ON `kategori`;

-- CreateIndex
CREATE INDEX `kategori_nama_kategori_is_deleted_idx` ON `kategori`(`nama_kategori`, `is_deleted`);
