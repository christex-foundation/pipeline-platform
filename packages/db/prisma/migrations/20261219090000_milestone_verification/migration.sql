-- CreateEnum
CREATE TYPE "MilestoneVerification" AS ENUM ('NONE', 'REQUESTED', 'VERIFIED', 'CHANGES_REQUESTED');

-- AlterTable
ALTER TABLE "RoadmapMilestone" ADD COLUMN     "verification" "MilestoneVerification" NOT NULL DEFAULT 'NONE',
ADD COLUMN     "verificationReason" TEXT,
ADD COLUMN     "verificationRequestedAt" TIMESTAMP(3),
ADD COLUMN     "verifiedAt" TIMESTAMP(3),
ADD COLUMN     "verifiedById" UUID;

-- CreateIndex
CREATE INDEX "RoadmapMilestone_verification_idx" ON "RoadmapMilestone"("verification");

