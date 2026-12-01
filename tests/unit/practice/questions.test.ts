import { describe, expect, it } from "vitest";

import {
  buildQuestions,
  countCorrect,
  isCorrect,
  type PracticeWord,
} from "@/lib/practice/questions";

const identity = <T,>(items: T[]): T[] => items;
const reverse = <T,>(items: T[]): T[] => [...items].reverse();

function words(count: number, prefix: string): PracticeWord[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `${prefix}-${index}`,
    term: `${prefix} term ${index}`,
    meaning: `${prefix} meaning ${index}`,
  }));
}

describe("buildQuestions", () => {
  it("builds one question per lesson word with four distinct options", () => {
    const lesson = words(8, "a1");
    const questions = buildQuestions(lesson, [], { shuffle: identity });

    expect(questions).toHaveLength(8);
    for (const question of questions) {
      expect(question.options).toHaveLength(4);
      expect(new Set(question.options.map((option) => option.id)).size).toBe(4);
      expect(new Set(question.options.map((option) => option.text)).size).toBe(4);
    }
  });

  it("marks exactly one correct option per question", () => {
    const questions = buildQuestions(words(8, "a1"), [], { shuffle: identity });

    for (const question of questions) {
      const correct = question.options.filter(
        (option) => option.id === question.wordId,
      );
      expect(correct).toHaveLength(1);
      expect(correct[0].text).toBe(
        question.options.find((option) => option.id === question.wordId)?.text,
      );
    }
  });

  it("carries no answer key in the generated payload", () => {
    const questions = buildQuestions(words(8, "a1"), [], { shuffle: identity });
    const payload = JSON.stringify(questions);

    expect(payload).not.toContain("correct");
    expect(payload).not.toContain("isCorrect");
    for (const question of questions) {
      for (const option of question.options) {
        expect(Object.keys(option).sort()).toEqual(["id", "text"]);
      }
      expect(Object.keys(question).sort()).toEqual(["options", "term", "wordId"]);
    }
  });

  it("never offers two options with the same meaning", () => {
    const lesson: PracticeWord[] = [
      { id: "w1", term: "hello", meaning: "a greeting" },
      { id: "w2", term: "hi", meaning: "a greeting" },
      { id: "w3", term: "bye", meaning: "what you say when you leave" },
      { id: "w4", term: "please", meaning: "a polite word" },
      { id: "w5", term: "sorry", meaning: "an apology" },
    ];

    for (const question of buildQuestions(lesson, [], { shuffle: identity })) {
      const texts = question.options.map((option) => option.text);
      expect(new Set(texts).size).toBe(texts.length);
    }
  });

  it("borrows distractors from the same level when the lesson is short", () => {
    const lesson = words(2, "short");
    const fallback = words(6, "level");

    const questions = buildQuestions(lesson, fallback, { shuffle: identity });

    expect(questions).toHaveLength(2);
    for (const question of questions) {
      expect(question.options).toHaveLength(4);
      // Fallback words are only ever options, never questions.
      expect(question.options.some((option) => option.id.startsWith("level"))).toBe(
        true,
      );
    }
  });

  it("degrades to fewer options when there are not enough words anywhere", () => {
    const questions = buildQuestions(words(2, "tiny"), [], { shuffle: identity });

    expect(questions).toHaveLength(2);
    expect(questions[0].options).toHaveLength(2);
  });

  it("changes option order between attempts (AC 5)", () => {
    const lesson = words(8, "a1");
    const first = buildQuestions(lesson, [], { shuffle: identity });
    const second = buildQuestions(lesson, [], { shuffle: reverse });

    expect(first[0].wordId).not.toBe(second[0].wordId);
    expect(first[0].options.map((option) => option.id)).not.toEqual(
      second[0].options.map((option) => option.id),
    );
  });
});

describe("scoring", () => {
  it("is correct only when the chosen option is the question's own word", () => {
    expect(isCorrect({ wordId: "w1", chosenId: "w1" })).toBe(true);
    expect(isCorrect({ wordId: "w1", chosenId: "w2" })).toBe(false);
  });

  it("counts correct answers", () => {
    expect(
      countCorrect([
        { wordId: "w1", chosenId: "w1" },
        { wordId: "w2", chosenId: "w3" },
        { wordId: "w3", chosenId: "w3" },
      ]),
    ).toBe(2);
    expect(countCorrect([])).toBe(0);
  });
});
