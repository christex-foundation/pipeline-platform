-- CreateEnum
CREATE TYPE "CompanySector" AS ENUM ('AGRICULTURE', 'COMMERCE', 'EDUCATION', 'ENERGY', 'FINANCE', 'GOVERNMENT', 'HEALTH', 'LOGISTICS', 'MEDIA', 'SOFTWARE', 'OTHER');

-- CreateEnum
CREATE TYPE "CompanyRegistration" AS ENUM ('NOT_REGISTERED', 'SOLE_PROPRIETOR', 'PARTNERSHIP', 'PRIVATE_COMPANY', 'PUBLIC_COMPANY', 'NONPROFIT', 'COOPERATIVE', 'OTHER');

-- CreateEnum
CREATE TYPE "CompanyPath" AS ENUM ('INVESTORS', 'GRANTS', 'SALES');

-- CreateTable
CREATE TABLE "CompanyProfile" (
    "projectId" UUID NOT NULL,
    "stage" "RoadmapStage",
    "country" CHAR(2),
    "expansionCountries" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sector" "CompanySector",
    "registration" "CompanyRegistration",
    "path" "CompanyPath",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyProfile_pkey" PRIMARY KEY ("projectId")
);

-- AddForeignKey
ALTER TABLE "CompanyProfile" ADD CONSTRAINT "CompanyProfile_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

