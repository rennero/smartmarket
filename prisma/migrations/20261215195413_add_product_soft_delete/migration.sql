-- AlterTable
ALTER TABLE `produk` ADD COLUMN `is_deleted` BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX `produk_is_deleted_idx` ON `produk`(`is_deleted`);
