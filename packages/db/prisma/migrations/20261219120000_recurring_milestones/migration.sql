-- CreateEnum
CREATE TYPE "MilestoneRepeat" AS ENUM ('MONTHLY', 'QUARTERLY', 'YEARLY');

-- AlterTable
ALTER TABLE "PlaybookEntry" ADD COLUMN     "dueDay" INTEGER,
ADD COLUMN     "dueMonth" INTEGER,
ADD COLUMN     "repeatEvery" "MilestoneRepeat";

-- AlterTable
ALTER TABLE "RoadmapMilestone" ADD COLUMN     "repeatEvery" "MilestoneRepeat";

