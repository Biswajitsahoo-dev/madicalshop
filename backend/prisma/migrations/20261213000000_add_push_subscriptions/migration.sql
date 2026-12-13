CREATE TABLE `push_subscriptions` (
  `id` VARCHAR(191) NOT NULL,
  `tenantId` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `storeId` VARCHAR(191) NULL,
  `endpoint` TEXT NOT NULL,
  `endpointHash` VARCHAR(64) NOT NULL,
  `p256dh` VARCHAR(255) NOT NULL,
  `auth` VARCHAR(255) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `push_subscriptions_endpointHash_key`(`endpointHash`),
  INDEX `push_subscriptions_tenantId_userId_idx`(`tenantId`, `userId`),
  INDEX `push_subscriptions_tenantId_storeId_idx`(`tenantId`, `storeId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `push_subscriptions`
  ADD CONSTRAINT `push_subscriptions_tenantId_fkey`
  FOREIGN KEY (`tenantId`) REFERENCES `tenants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `push_subscriptions`
  ADD CONSTRAINT `push_subscriptions_userId_fkey`
  FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
