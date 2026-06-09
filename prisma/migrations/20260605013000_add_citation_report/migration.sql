ALTER TABLE "Session" ADD COLUMN "citationReportJson" TEXT;
ALTER TABLE "Session" ADD COLUMN "citationStatus" TEXT NOT NULL DEFAULT 'not_requested';
