-- S-012: lesson provenance.
--
-- Existing rows are the 64-word sample content, so "sample" is the correct
-- backfill. The default matches the Prisma schema; the seed must still state
-- the source explicitly or validation fails.
ALTER TABLE "Lesson" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'sample';
