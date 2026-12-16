-- Distributor volume pricing tiers per product (JSON array on product).
ALTER TABLE `products` ADD COLUMN `distributorPriceTiers` JSON NULL;