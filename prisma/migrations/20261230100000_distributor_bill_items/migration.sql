CREATE TABLE `distributor_bill_items` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `billId` INTEGER NOT NULL,
    `productId` INTEGER NULL,
    `productName` VARCHAR(191) NOT NULL,
    `unitPrice` DECIMAL(10, 2) NOT NULL,
    `quantity` INTEGER NOT NULL DEFAULT 1,
    `isCustomProduct` BOOLEAN NOT NULL DEFAULT false,

    INDEX `distributor_bill_items_billId_idx`(`billId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `distributor_bill_items` ADD CONSTRAINT `distributor_bill_items_billId_fkey` FOREIGN KEY (`billId`) REFERENCES `distributor_bills`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
