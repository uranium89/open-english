// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  LEGACY_SAMPLE_SLUGS,
  loadSeed,
  validateSeed,
  type SeedFile,
} from "../../../prisma/seed";

/**
 * S-011 AC 1–3 & 6 — the validator refuses bad content before any write, and
 * the committed drafts are held to the same rules as lessons.json.
 */

function makeSeed(wordCount: number): SeedFile {
  return {
    note: "test",
    levels: ["A1", "A2"],
    lessons: [
      {
        slug: "test-lesson",
        title: "Test lesson",
        level: "A1",
        description: "A test",
        order: 1,
        source: "sample",
        words: Array.from({ length: wordCount }, (_, index) => ({
          key: `word-${index}`,
          term: `word ${index}`,
          meaning: `meaning ${index}`,
          example: `This is word ${index}.`,
        })),
      },
    ],
  };
}

describe("seed validation", () => {
  it("accepts exactly ten words", () => {
    expect(() => validateSeed(makeSeed(10), "test")).not.toThrow();
  });

  it("rejects nine words and names the lesson", () => {
    expect(() => validateSeed(makeSeed(9), "test")).toThrow(
      /lesson "test-lesson" has 9 words, expected 10/,
    );
  });

  it("rejects eleven words and names the lesson", () => {
    expect(() => validateSeed(makeSeed(11), "test")).toThrow(
      /lesson "test-lesson" has 11 words, expected 10/,
    );
  });

  it("rejects terms that differ only by case or surrounding spaces", () => {
    const seed = makeSeed(10);
    seed.lessons[0].words[1].term = "  WORD 0 ";

    expect(() => validateSeed(seed, "test")).toThrow(
      /duplicate terms "word 0" and "  WORD 0 "/,
    );
  });

  it("rejects a blank meaning and names the word", () => {
    const seed = makeSeed(10);
    seed.lessons[0].words[3].meaning = "   ";

    expect(() => validateSeed(seed, "test")).toThrow(
      /word "word 3" in lesson "test-lesson" has an empty meaning/,
    );
  });

  it("rejects a blank example and names the word", () => {
    const seed = makeSeed(10);
    seed.lessons[0].words[4].example = "";

    expect(() => validateSeed(seed, "test")).toThrow(
      /word "word 4" in lesson "test-lesson" has an empty example/,
    );
  });

  it("keeps the eight-word shape only for the known sample lessons", () => {
    const sampleSlug = [...LEGACY_SAMPLE_SLUGS][0];
    const sample = makeSeed(8);
    sample.lessons[0].slug = sampleSlug;
    expect(() => validateSeed(sample, "test")).not.toThrow();

    sample.lessons[0].words.push({
      key: "word-8",
      term: "word 8",
      meaning: "meaning 8",
    });
    expect(() => validateSeed(sample, "test")).toThrow(/has 9 words, expected 8/);
  });

  it("rejects a lesson with no source instead of defaulting silently", () => {
    const seed = makeSeed(10);
    delete (seed.lessons[0] as { source?: string }).source;

    expect(() => validateSeed(seed, "test")).toThrow(
      /lesson "test-lesson" must declare source/,
    );
  });

  it("rejects draft provenance in lessons.json", () => {
    const seed = makeSeed(10);
    seed.lessons[0].source = "draft";

    expect(() => validateSeed(seed, "test")).toThrow(
      /is still a draft and cannot enter lessons.json/,
    );
  });

  it("accepts draft provenance only when validating a drafts file", () => {
    const seed = makeSeed(10);
    seed.lessons[0].source = "draft";

    expect(() =>
      validateSeed(seed, "drafts/a1.json", { allowDraft: true }),
    ).not.toThrow();
  });

  it("passes the real lessons.json, with both provenances present", () => {
    const seed = loadSeed();
    expect(seed.lessons.length).toBeGreaterThan(0);

    // This assertion used to read `every(lesson => lesson.source === "sample")`.
    // That encoded the state of the world before S-007, when all content was
    // placeholder, and it would have failed the moment reviewed content landed.
    // Replaced by the two facts that must stay true in both directions: the
    // sample lessons are still there, and reviewed content really is reviewed.
    const sources = new Set(seed.lessons.map((lesson) => lesson.source));
    expect(sources.has("sample")).toBe(true);
    expect(sources.has("reviewed")).toBe(true);

    const reviewed = seed.lessons.filter((lesson) => lesson.source === "reviewed");
    expect(reviewed.length).toBeGreaterThan(0);
    for (const lesson of reviewed) {
      expect(lesson.words, `${lesson.slug} is reviewed`).toHaveLength(10);
    }

    // The shipped samples predate the ten-word rule and stay exempt on purpose.
    for (const lesson of seed.lessons) {
      if (!LEGACY_SAMPLE_SLUGS.has(lesson.slug)) continue;
      expect(lesson.source, `${lesson.slug} is a legacy sample`).toBe("sample");
    }
  });

  it("validates committed drafts with the same rules", () => {
    const drafts = join(process.cwd(), "prisma/seed/drafts");
    if (!existsSync(drafts)) return;

    for (const file of readdirSync(drafts).filter((name) => name.endsWith(".json"))) {
      const path = join(drafts, file);
      const parsed = JSON.parse(readFileSync(path, "utf8")) as SeedFile;
      expect(() => validateSeed(parsed, path, { allowDraft: true })).not.toThrow();
    }
  });
});
