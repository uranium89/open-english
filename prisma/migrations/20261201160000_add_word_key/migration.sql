-- S-010: give every word a stable key.
--
-- Existing rows are backfilled from their current term, which is exactly the
-- key authored for them in prisma/seed/lessons.json. The default stays on the
-- column because SQLite cannot drop a default without rebuilding the table;
-- Prisma always supplies the value, and the Postgres migration drops it.
ALTER TABLE "Word" ADD COLUMN "key" TEXT NOT NULL DEFAULT '';

UPDATE "Word"
SET "key" = replace(lower(trim("term")), ' ', '-');

-- Identity moves from display text to key. Dropping this index is not
-- destructive: it is a constraint, not data, and WordProgress points at Word.id.
DROP INDEX "Word_lessonId_term_key";

CREATE UNIQUE INDEX "Word_lessonId_key_key" ON "Word"("lessonId", "key");
