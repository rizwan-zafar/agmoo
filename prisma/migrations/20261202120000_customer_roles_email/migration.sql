-- AlterTable: customer roles, email, status, optional shop fields
ALTER TABLE `customers`
    MODIFY `shopName` VARCHAR(191) NOT NULL DEFAULT '',
    ADD COLUMN `email` VARCHAR(191) NOT NULL DEFAULT '',
    ADD COLUMN `shopPic` VARCHAR(191) NULL,
    ADD COLUMN `role` ENUM('RETAIL', 'DISTRIBUTOR') NOT NULL DEFAULT 'RETAIL',
    ADD COLUMN `status` ENUM('PENDING', 'ACTIVE', 'DECLINED', 'BLOCKED') NOT NULL DEFAULT 'ACTIVE';

-- Backfill email and role for existing rows
UPDATE `customers`
SET
    `email` = CONCAT('legacy-', `id`, '@customers.agmoo.local'),
    `role` = IF(TRIM(`shopName`) = '', 'RETAIL', 'DISTRIBUTOR'),
    `status` = 'ACTIVE'
WHERE `email` = '' OR `email` IS NULL;

CREATE UNIQUE INDEX `customers_email_key` ON `customers`(`email`);