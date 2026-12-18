-- CreateEnum
CREATE TYPE "RoadmapStage" AS ENUM ('IDEA', 'MVP', 'FIRST_CUSTOMERS', 'PRODUCT_FIT', 'GROWTH', 'NEW_COUNTRY', 'MATURITY');

-- CreateEnum
CREATE TYPE "RoadmapStatus" AS ENUM ('PLANNED', 'CURRENT', 'DONE');

-- CreateEnum
CREATE TYPE "MilestoneArea" AS ENUM ('PRODUCT', 'CUSTOMERS', 'BUSINESS', 'LEGAL', 'MONEY', 'TEAM');

-- CreateEnum
CREATE TYPE "MilestoneSource" AS ENUM ('FOUNDER', 'PLAYBOOK', 'AGENT');

-- CreateEnum
CREATE TYPE "RoadmapMilestoneState" AS ENUM ('PROPOSED', 'PLANNED', 'DONE', 'DISMISSED');

-- CreateEnum
CREATE TYPE "MilestoneCompletion" AS ENUM ('TASKS', 'DOCUMENT', 'METRIC');

-- AlterTable
ALTER TABLE "Task" ADD COLUMN     "roadmapMilestoneId" UUID;

-- CreateTable
CREATE TABLE "Roadmap" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "stage" "RoadmapStage" NOT NULL,
    "title" TEXT NOT NULL,
    "goal" TEXT NOT NULL DEFAULT '',
    "position" INTEGER NOT NULL,
    "status" "RoadmapStatus" NOT NULL DEFAULT 'PLANNED',
    "revision" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Roadmap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoadmapMilestone" (
    "id" UUID NOT NULL,
    "roadmapId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "why" TEXT NOT NULL DEFAULT '',
    "area" "MilestoneArea" NOT NULL,
    "position" INTEGER NOT NULL,
    "dueDate" DATE,
    "source" "MilestoneSource" NOT NULL DEFAULT 'FOUNDER',
    "state" "RoadmapMilestoneState" NOT NULL DEFAULT 'PLANNED',
    "completion" "MilestoneCompletion" NOT NULL DEFAULT 'TASKS',
    "evidenceUrl" TEXT,
    "evidenceNote" TEXT,
    "metricLabel" TEXT,
    "metricTarget" INTEGER,
    "metricCurrent" INTEGER,
    "dismissReason" TEXT,
    "completedAt" TIMESTAMP(3),
    "completedById" UUID,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoadmapMilestone_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Roadmap_projectId_position_idx" ON "Roadmap"("projectId", "position");

-- CreateIndex
CREATE INDEX "RoadmapMilestone_roadmapId_position_idx" ON "RoadmapMilestone"("roadmapId", "position");

-- CreateIndex
CREATE INDEX "Task_roadmapMilestoneId_idx" ON "Task"("roadmapMilestoneId");

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_roadmapMilestoneId_fkey" FOREIGN KEY ("roadmapMilestoneId") REFERENCES "RoadmapMilestone"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Roadmap" ADD CONSTRAINT "Roadmap_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoadmapMilestone" ADD CONSTRAINT "RoadmapMilestone_roadmapId_fkey" FOREIGN KEY ("roadmapId") REFERENCES "Roadmap"("id") ON DELETE CASCADE ON UPDATE CASCADE;

