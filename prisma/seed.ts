import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { PrismaClient } from "@prisma/client";

/**
 * Seeds the SAMPLE lesson content used by the catalog (S-003).
 *
 * Run with: npm run db:seed
 * The seed is idempotent: lessons are upserted by slug and words by their
 * stable `key`, so running it twice leaves the same rows. C1 and C2 are absent
 * on purpose — the empty state is tested against real absence.
 *
 * S-010: `key` is the identity; `term` is display text and may be corrected
 * without deleting the word or the learner progress that points at it.
 */

export type SeedWord = {
  key: string;
  term: string;
  meaning: string;
  example?: string;
};

export type SeedLesson = {
  slug: string;
  title: string;
  level: string;
  description?: string;
  order?: number;
  words: SeedWord[];
};

export type SeedFile = {
  note: string;
  levels: string[];
  lessons: SeedLesson[];
};

export type SeedStats = {
  created: number;
  updated: number;
  removed: number;
};

const here = dirname(fileURLToPath(import.meta.url));
export const defaultSeedPath = join(here, "seed", "lessons.json");

/** Keys are authored slugs: lowercase words joined by single dashes. */
export const KEY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function loadSeed(path = defaultSeedPath): SeedFile {
  const data = JSON.parse(readFileSync(path, "utf8")) as SeedFile;
  return validateSeed(data, path);
}

export function validateSeed(data: SeedFile, label = "seed file"): SeedFile {
  if (!Array.isArray(data.levels) || data.levels.length === 0) {
    throw new Error(`${label}: \`levels\` must be a non-empty array`);
  }

  const slugs = new Set<string>();

  for (const lesson of data.lessons) {
    if (!data.levels.includes(lesson.level)) {
      throw new Error(
        `${label}: lesson "${lesson.slug}" has unknown level "${lesson.level}"`,
      );
    }
    if (slugs.has(lesson.slug)) {
      throw new Error(`${label}: duplicate slug "${lesson.slug}"`);
    }
    slugs.add(lesson.slug);

    if (!Array.isArray(lesson.words) || lesson.words.length === 0) {
      throw new Error(
        `${label}: lesson "${lesson.slug}" needs at least one word`,
      );
    }

    const keys = new Set<string>();

    for (const word of lesson.words) {
      if (typeof word.key !== "string" || word.key.length === 0) {
        throw new Error(
          `${label}: word "${word.term}" in lesson "${lesson.slug}" is missing a key`,
        );
      }
      if (!KEY_PATTERN.test(word.key)) {
        throw new Error(
          `${label}: word "${word.term}" in lesson "${lesson.slug}" has invalid key "${word.key}" (use lowercase words joined by dashes)`,
        );
      }
      if (keys.has(word.key)) {
        throw new Error(
          `${label}: lesson "${lesson.slug}" uses key "${word.key}" twice`,
        );
      }
      keys.add(word.key);
    }
  }

  return data;
}

/**
 * Writes the seed with key-based identity.
 *
 * Exported for tests: an integration test proves a term rename keeps the row
 * id and the learner's WordProgress.
 */
export async function seedDatabase(
  prisma: PrismaClient,
  seed: SeedFile,
): Promise<SeedStats> {
  const stats: SeedStats = { created: 0, updated: 0, removed: 0 };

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

    // Identity is the key, so a term correction updates the same row and
    // WordProgress keeps pointing at it. A word removed from the seed is still
    // deleted; that is an intentional content removal, not a rename.
    const existing = await prisma.word.findMany({
      where: { lessonId: saved.id },
      select: { id: true, key: true },
    });
    const existingKeys = new Map(existing.map((word) => [word.key, word.id]));
    const seedKeys = new Set(lesson.words.map((word) => word.key));

    const stale = existing.filter((word) => !seedKeys.has(word.key));
    if (stale.length > 0) {
      await prisma.word.deleteMany({
        where: { id: { in: stale.map((word) => word.id) } },
      });
      stats.removed += stale.length;
    }

    for (const [index, word] of lesson.words.entries()) {
      await prisma.word.upsert({
        where: {
          lessonId_key: { lessonId: saved.id, key: word.key },
        },
        create: {
          lessonId: saved.id,
          key: word.key,
          term: word.term,
          meaning: word.meaning,
          example: word.example ?? null,
          order: index + 1,
        },
        update: {
          term: word.term,
          meaning: word.meaning,
          example: word.example ?? null,
          order: index + 1,
        },
      });

      if (existingKeys.has(word.key)) stats.updated += 1;
      else stats.created += 1;
    }
  }

  return stats;
}

async function main() {
  const seed = loadSeed();
  const prisma = new PrismaClient();

  try {
    const stats = await seedDatabase(prisma, seed);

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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
