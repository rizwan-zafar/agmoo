CREATE TABLE `distributor_bills` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `billNumber` VARCHAR(191) NOT NULL,
    `idempotencyKey` VARCHAR(191) NULL,
    `distributorId` INTEGER NOT NULL,
    `billDate` DATETIME(3) NOT NULL,
    `shopkeeperName` VARCHAR(191) NOT NULL,
    `shopName` VARCHAR(191) NOT NULL,
    `shopPhone` VARCHAR(191) NOT NULL,
    `shopAddress` TEXT NOT NULL,
    `customerName` VARCHAR(191) NOT NULL,
    `customerEmail` VARCHAR(191) NOT NULL,
    `customerPhone` VARCHAR(191) NOT NULL,
    `productId` INTEGER NULL,
    `productName` VARCHAR(191) NOT NULL,
    `isCustomProduct` BOOLEAN NOT NULL DEFAULT false,
    `warrantyStartDate` DATETIME(3) NOT NULL,
    `warrantyEndDate` DATETIME(3) NOT NULL,
    `emailSentAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `distributor_bills_billNumber_key`(`billNumber`),
    UNIQUE INDEX `distributor_bills_idempotencyKey_key`(`idempotencyKey`),
    INDEX `distributor_bills_distributorId_createdAt_idx`(`distributorId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `distributor_bills` ADD CONSTRAINT `distributor_bills_distributorId_fkey` FOREIGN KEY (`distributorId`) REFERENCES `customers`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;