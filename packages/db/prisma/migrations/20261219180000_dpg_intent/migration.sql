-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "dpgIntent" BOOLEAN;

-- Owners who already worked on a DPG application keep it: they edited or confirmed an answer, reported a
-- submission, or are in the registry. Everyone else starts as "not answered".
UPDATE "Project" p SET "dpgIntent" = true
WHERE EXISTS (SELECT 1 FROM "ExternalApplicationStatus" e WHERE e."projectId" = p.id)
   OR EXISTS (SELECT 1 FROM "RegistryVerification" v WHERE v."projectId" = p.id AND v."revokedAt" IS NULL)
   OR EXISTS (
     SELECT 1 FROM "ApplicationDraft" d JOIN "ApplicationAnswer" a ON a."draftId" = d.id
     WHERE d."projectId" = p.id AND a.state IN ('OWNER_EDITED', 'OWNER_CONFIRMED')
   );
