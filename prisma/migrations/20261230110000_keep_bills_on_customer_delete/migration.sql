ALTER TABLE `distributor_bills` DROP FOREIGN KEY `distributor_bills_distributorId_fkey`;

ALTER TABLE `distributor_bills` MODIFY `distributorId` INTEGER NULL;

ALTER TABLE `distributor_bills` ADD CONSTRAINT `distributor_bills_distributorId_fkey` FOREIGN KEY (`distributorId`) REFERENCES `customers`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
