-- CreateTable
CREATE TABLE "ObjectDeletionRetry" (
    "id" TEXT NOT NULL,
    "storageBackend" TEXT NOT NULL DEFAULT 'local',
    "storageKey" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastError" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ObjectDeletionRetry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ObjectDeletionRetry_nextAttemptAt_idx" ON "ObjectDeletionRetry"("nextAttemptAt");

-- CreateIndex
CREATE UNIQUE INDEX "ObjectDeletionRetry_storageBackend_storageKey_key" ON "ObjectDeletionRetry"("storageBackend", "storageKey");
