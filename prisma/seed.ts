import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { PrismaClient } from "@prisma/client";

/**
 * Seeds the SAMPLE lesson content used by the catalog (S-003).
 *
 * Run with: npm run db:seed
 * The seed is idempotent: lessons are upserted by slug and their words are
 * replaced, so running it twice leaves the same rows. C1 and C2 are absent on
 * purpose — the empty state is tested against real absence.
 */

type SeedWord = {
  term: string;
  meaning: string;
  example?: string;
};

type SeedLesson = {
  slug: string;
  title: string;
  level: string;
  description?: string;
  order?: number;
  words: SeedWord[];
};

type SeedFile = {
  note: string;
  levels: string[];
  lessons: SeedLesson[];
};

const here = dirname(fileURLToPath(import.meta.url));
const seedPath = join(here, "seed", "lessons.json");

function loadSeed(): SeedFile {
  const data = JSON.parse(readFileSync(seedPath, "utf8")) as SeedFile;

  if (!Array.isArray(data.levels) || data.levels.length === 0) {
    throw new Error("seed/lessons.json: `levels` must be a non-empty array");
  }

  const slugs = new Set<string>();

  for (const lesson of data.lessons) {
    if (!data.levels.includes(lesson.level)) {
      throw new Error(
        `seed/lessons.json: lesson "${lesson.slug}" has unknown level "${lesson.level}"`,
      );
    }
    if (slugs.has(lesson.slug)) {
      throw new Error(`seed/lessons.json: duplicate slug "${lesson.slug}"`);
    }
    slugs.add(lesson.slug);

    if (!Array.isArray(lesson.words) || lesson.words.length === 0) {
      throw new Error(
        `seed/lessons.json: lesson "${lesson.slug}" needs at least one word`,
      );
    }
  }

  return data;
}

async function main() {
  const seed = loadSeed();
  const prisma = new PrismaClient();

  try {
    const stats = { created: 0, updated: 0, removed: 0 };

    for (const lesson of seed.lessons) {
      const saved = await prisma.lesson.upsert({
        where: { slug: lesson.slug },
        create: {
          slug: lesson.slug,
          title: lesson.title,
          level: lesson.level,
          description: lesson.description ?? null,
          order: lesson.order ?? 1,
        },
        update: {
          title: lesson.title,
          level: lesson.level,
          description: lesson.description ?? null,
          order: lesson.order ?? 1,
        },
      });

      // AC 8: words are matched by (lessonId, term) and updated in place, so
      // word ids survive a reseed and per-user progress keeps pointing at the
      // same rows. Deleting and re-creating would orphan WordProgress.
      const existing = await prisma.word.findMany({
        where: { lessonId: saved.id },
        select: { id: true, term: true },
      });
      const existingTerms = new Map(existing.map((word) => [word.term, word.id]));
      const seedTerms = new Set(lesson.words.map((word) => word.term));

      const stale = existing.filter((word) => !seedTerms.has(word.term));
      if (stale.length > 0) {
        await prisma.word.deleteMany({
          where: { id: { in: stale.map((word) => word.id) } },
        });
        stats.removed += stale.length;
      }

      for (const [index, word] of lesson.words.entries()) {
        await prisma.word.upsert({
          where: {
            lessonId_term: { lessonId: saved.id, term: word.term },
          },
          create: {
            lessonId: saved.id,
            term: word.term,
            meaning: word.meaning,
            example: word.example ?? null,
            order: index + 1,
          },
          update: {
            meaning: word.meaning,
            example: word.example ?? null,
            order: index + 1,
          },
        });

        if (existingTerms.has(word.term)) stats.updated += 1;
        else stats.created += 1;
      }
    }

    const [lessonCount, wordCount, byLevel] = await Promise.all([
      prisma.lesson.count(),
      prisma.word.count(),
      prisma.lesson.groupBy({
        by: ["level"],
        _count: { _all: true },
        orderBy: { level: "asc" },
      }),
    ]);

    const counts = new Map(byLevel.map((row) => [row.level, row._count._all]));

    console.log(`\nSeeded sample lessons (${seed.lessons.length} in seed file):`);
    for (const level of seed.levels) {
      const lessons = counts.get(level) ?? 0;
      const label =
        lessons === 0 ? "0 lessons — empty on purpose" : `${lessons} lessons`;
      console.log(`  ${level}  ${label}`);
    }
    console.log(
      `\nWords: ${stats.created} created, ${stats.updated} updated in place, ${stats.removed} removed.`,
    );
    console.log(`Total in database: ${lessonCount} lessons, ${wordCount} words\n`);

    for (const level of counts.keys()) {
      if (!seed.levels.includes(level)) {
        console.warn(`Warning: database has lessons at unknown level "${level}"`);
      }
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
