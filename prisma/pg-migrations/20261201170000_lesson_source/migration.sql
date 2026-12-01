-- S-012: lesson provenance (Postgres mirror of prisma/migrations).
ALTER TABLE "Lesson" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'sample';
