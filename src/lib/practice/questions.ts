/**
 * Practice question generation (S-005).
 *
 * Pure so it can be tested without a database or a browser. The rule is:
 * one question per lesson word, four options, exactly one correct, no two
 * options carrying the same meaning. Distractors come from the same lesson
 * first, then from other lessons at the same level when a lesson has fewer
 * than four words.
 */

export type PracticeWord = {
  id: string;
  term: string;
  meaning: string;
};

export type PracticeOption = {
  /** Word id of the option; the correct one is the question's own word id. */
  id: string;
  text: string;
};

export type PracticeQuestion = {
  wordId: string;
  term: string;
  options: PracticeOption[];
};

export type Shuffle = <T>(items: T[]) => T[];

const OPTION_COUNT = 4;

function shuffleWithRandom<T>(items: T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

function uniqueByMeaning(words: PracticeWord[]): PracticeWord[] {
  const seen = new Set<string>();
  return words.filter((word) => {
    if (seen.has(word.meaning)) return false;
    seen.add(word.meaning);
    return true;
  });
}

/**
 * Builds one multiple-choice question per lesson word.
 *
 * `fallbackWords` are other words at the same level, used only as extra
 * distractors. They never become questions themselves.
 */
export function buildQuestions(
  lessonWords: PracticeWord[],
  fallbackWords: PracticeWord[] = [],
  options: { shuffle?: Shuffle; optionCount?: number } = {},
): PracticeQuestion[] {
  const shuffle = options.shuffle ?? shuffleWithRandom;
  const optionCount = Math.max(2, options.optionCount ?? OPTION_COUNT);

  const questionOrder = shuffle([...lessonWords]);

  return questionOrder.map((word) => {
    const pool = uniqueByMeaning(
      [...lessonWords, ...fallbackWords].filter(
        (candidate) =>
          candidate.id !== word.id && candidate.meaning !== word.meaning,
      ),
    );
    const distractors = shuffle([...pool]).slice(0, optionCount - 1);
    const choices = shuffle([word, ...distractors]);

    return {
      wordId: word.id,
      term: word.term,
      options: choices.map((choice) => ({
        id: choice.id,
        text: choice.meaning,
      })),
    };
  });
}

/** True when the chosen option is the question's own word (the correct meaning). */
export function isCorrect(
  answer: { wordId: string; chosenId: string },
): boolean {
  return answer.wordId === answer.chosenId;
}

/** Number of correct answers in a finished set. */
export function countCorrect(
  answers: { wordId: string; chosenId: string }[],
): number {
  return answers.filter(isCorrect).length;
}
