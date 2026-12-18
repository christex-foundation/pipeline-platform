-- AlterTable
ALTER TABLE "RoadmapMilestone" ADD COLUMN     "suggestedTasks" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "suggestionReason" TEXT;

