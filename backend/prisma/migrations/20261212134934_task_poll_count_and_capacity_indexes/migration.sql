-- AlterTable
ALTER TABLE "RouteAttempt" ADD COLUMN     "pollCount" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "GenerationTask_ownerId_status_idx" ON "GenerationTask"("ownerId", "status");

-- CreateIndex
CREATE INDEX "GenerationTask_channelId_status_idx" ON "GenerationTask"("channelId", "status");
