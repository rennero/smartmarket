-- AlterTable
ALTER TABLE `kategori` ADD COLUMN `is_deleted` BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX `kategori_is_deleted_idx` ON `kategori`(`is_deleted`);
