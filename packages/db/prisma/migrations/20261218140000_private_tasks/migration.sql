-- AlterTable
ALTER TABLE "RoadmapMilestone" ADD COLUMN     "isPrivate" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Task" ADD COLUMN     "isPrivate" BOOLEAN NOT NULL DEFAULT false;

