-- S-010: stable word key (Postgres mirror of prisma/migrations).
ALTER TABLE "Word" ADD COLUMN "key" TEXT NOT NULL DEFAULT '';

UPDATE "Word"
SET "key" = replace(lower(trim("term")), ' ', '-');

DROP INDEX "Word_lessonId_term_key";

CREATE UNIQUE INDEX "Word_lessonId_key_key" ON "Word"("lessonId", "key");

ALTER TABLE "Word" ALTER COLUMN "key" DROP DEFAULT;
