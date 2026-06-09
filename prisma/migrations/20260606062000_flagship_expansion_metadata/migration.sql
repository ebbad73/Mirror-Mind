ALTER TABLE "Session" ADD COLUMN "parentSessionId" TEXT;
ALTER TABLE "Session" ADD COLUMN "revisionNumber" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Session" ADD COLUMN "revisionSummaryJson" TEXT;
ALTER TABLE "Session" ADD COLUMN "rubricJson" TEXT;
ALTER TABLE "Session" ADD COLUMN "languageProfileJson" TEXT;
