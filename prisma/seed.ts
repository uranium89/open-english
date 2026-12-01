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

/** Persisted provenance. `draft` is an authoring state, never a database row. */
export type SeedSource = "sample" | "reviewed";
export type DraftSource = SeedSource | "draft";

export type SeedLesson = {
  slug: string;
  title: string;
  level: string;
  description?: string;
  order?: number;
  source: DraftSource;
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

/** Reviewed content is exactly ten words (CONTENT.md). */
export const WORDS_PER_LESSON = 10;

/**
 * Temporary until S-012 adds `source` to the schema: the eight sample lessons
 * shipped before the ten-word rule are 8 words each. They are listed by slug so
 * the exemption cannot leak to new content. S-012 replaces this set with the
 * lesson's source field.
 */
export const LEGACY_SAMPLE_SLUGS = new Set([
  "a1-greetings-and-introductions",
  "a1-numbers-and-days",
  "a2-shopping-and-money",
  "a2-travel-and-directions",
  "b1-work-and-meetings",
  "b1-health-and-habits",
  "b2-news-and-opinions",
  "b2-environment-and-society",
]);

export function expectedWordCount(slug: string): number {
  return LEGACY_SAMPLE_SLUGS.has(slug) ? 8 : WORDS_PER_LESSON;
}

export function loadSeed(path = defaultSeedPath): SeedFile {
  const data = JSON.parse(readFileSync(path, "utf8")) as SeedFile;
  return validateSeed(data, path);
}

/**
 * `allowDraft` is only for files under prisma/seed/drafts: they may say
 * `"source": "draft"` while they are being reviewed. Promotion rewrites that
 * to `"reviewed"`; a draft source in lessons.json is rejected.
 */
export function validateSeed(
  data: SeedFile,
  label = "seed file",
  { allowDraft = false }: { allowDraft?: boolean } = {},
): SeedFile {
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

    if (lesson.source === undefined) {
      throw new Error(
        `${label}: lesson "${lesson.slug}" must declare source "sample" or "reviewed"`,
      );
    }
    if (lesson.source === "draft") {
      if (!allowDraft) {
        throw new Error(
          `${label}: lesson "${lesson.slug}" is still a draft and cannot enter lessons.json`,
        );
      }
    } else if (lesson.source !== "sample" && lesson.source !== "reviewed") {
      throw new Error(
        `${label}: lesson "${lesson.slug}" has unknown source "${lesson.source}"`,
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

    const expectedWords = expectedWordCount(lesson.slug);
    if (lesson.words.length !== expectedWords) {
      throw new Error(
        `${label}: lesson "${lesson.slug}" has ${lesson.words.length} words, expected ${expectedWords}`,
      );
    }

    const keys = new Set<string>();
    const terms = new Map<string, string>();

    for (const word of lesson.words) {
      if (typeof word.term !== "string" || word.term.trim().length === 0) {
        throw new Error(
          `${label}: lesson "${lesson.slug}" has a word with an empty term`,
        );
      }

      // "Apple", "apple" and " apple " are the same display word. Two rows for
      // one word would make the practice options ambiguous.
      const normalisedTerm = word.term.trim().replace(/\s+/g, " ").toLowerCase();
      const otherTerm = terms.get(normalisedTerm);
      if (otherTerm !== undefined) {
        throw new Error(
          `${label}: lesson "${lesson.slug}" has duplicate terms "${otherTerm}" and "${word.term}"`,
        );
      }
      terms.set(normalisedTerm, word.term);

      if (typeof word.meaning !== "string" || word.meaning.trim().length === 0) {
        throw new Error(
          `${label}: word "${word.term}" in lesson "${lesson.slug}" has an empty meaning`,
        );
      }
      if (
        word.example !== undefined &&
        (typeof word.example !== "string" || word.example.trim().length === 0)
      ) {
        throw new Error(
          `${label}: word "${word.term}" in lesson "${lesson.slug}" has an empty example`,
        );
      }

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
  // One transaction for the whole file, not one per lesson: S-011 AC 5 says a
  // failure mid-file leaves every row unchanged, including lessons already
  // processed. 300 words is far inside the 30s budget.
  return prisma.$transaction(
    async (tx) => {
      const stats: SeedStats = { created: 0, updated: 0, removed: 0 };

      for (const lesson of seed.lessons) {
        const source = lesson.source;
        if (source === "draft") {
          throw new Error(
            `lesson "${lesson.slug}" is still a draft; validate and promote it first`,
          );
        }

        const saved = await tx.lesson.upsert({
          where: { slug: lesson.slug },
          create: {
            slug: lesson.slug,
            title: lesson.title,
            level: lesson.level,
            description: lesson.description ?? null,
            order: lesson.order ?? 1,
            source,
          },
          update: {
            title: lesson.title,
            level: lesson.level,
            description: lesson.description ?? null,
            order: lesson.order ?? 1,
            source,
          },
        });

        // Identity is the key, so a term correction updates the same row and
        // WordProgress keeps pointing at it. A word removed from the seed is
        // still deleted; that is intentional content removal, not a rename.
        const existing = await tx.word.findMany({
          where: { lessonId: saved.id },
          select: { id: true, key: true },
        });
        const existingKeys = new Map(existing.map((word) => [word.key, word.id]));
        const seedKeys = new Set(lesson.words.map((word) => word.key));

        const stale = existing.filter((word) => !seedKeys.has(word.key));
        if (stale.length > 0) {
          await tx.word.deleteMany({
            where: { id: { in: stale.map((word) => word.id) } },
          });
          stats.removed += stale.length;
        }

        for (const [index, word] of lesson.words.entries()) {
          await tx.word.upsert({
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
    },
    { timeout: 30_000, maxWait: 10_000 },
  );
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
