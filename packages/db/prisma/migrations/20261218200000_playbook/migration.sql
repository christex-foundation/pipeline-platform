-- CreateEnum
CREATE TYPE "PlaybookStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'RETIRED');

-- AlterTable
ALTER TABLE "RoadmapMilestone" ADD COLUMN     "playbookEntryId" UUID;

-- CreateTable
CREATE TABLE "PlaybookEntry" (
    "id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" "PlaybookStatus" NOT NULL DEFAULT 'DRAFT',
    "stage" "RoadmapStage" NOT NULL,
    "area" "MilestoneArea" NOT NULL,
    "countries" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sectors" "CompanySector"[] DEFAULT ARRAY[]::"CompanySector"[],
    "paths" "CompanyPath"[] DEFAULT ARRAY[]::"CompanyPath"[],
    "title" TEXT NOT NULL,
    "why" TEXT NOT NULL,
    "doneWhen" TEXT NOT NULL,
    "evidenceNeeded" TEXT NOT NULL DEFAULT '',
    "suggestedTasks" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "completion" "MilestoneCompletion" NOT NULL DEFAULT 'TASKS',
    "metricLabel" TEXT,
    "metricTarget" INTEGER,
    "sourceUrl" TEXT,
    "reviewedBy" TEXT,
    "reviewedAt" DATE,
    "recheckAt" DATE,
    "publishedAt" TIMESTAMP(3),
    "retiredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlaybookEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PlaybookEntry_status_stage_idx" ON "PlaybookEntry"("status", "stage");

-- CreateIndex
CREATE UNIQUE INDEX "PlaybookEntry_key_version_key" ON "PlaybookEntry"("key", "version");

-- AddForeignKey
ALTER TABLE "RoadmapMilestone" ADD CONSTRAINT "RoadmapMilestone_playbookEntryId_fkey" FOREIGN KEY ("playbookEntryId") REFERENCES "PlaybookEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

