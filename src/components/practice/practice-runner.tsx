"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import type { PracticeQuestion } from "@/lib/practice/questions";
import { finishPractice, submitPracticeAnswer } from "@/server/practice/actions";
import { cn } from "@/lib/utils";

type Answer = { wordId: string; chosenId: string };

type Feedback = {
  chosenId: string;
  correct: boolean;
  correctOptionId: string;
};

/**
 * One-question-at-a-time practice (S-005).
 *
 * Correctness comes from a server action per answer, so the payload rendered
 * here never says which option is right. Feedback is textual as well as
 * coloured, announced through a live region, and focus moves to the "next"
 * control so a keyboard user is not sent back to the top of the page.
 */
export function PracticeRunner({
  lessonSlug,
  lessonTitle,
  questions,
}: {
  lessonSlug: string;
  lessonTitle: string;
  questions: PracticeQuestion[];
}) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [result, setResult] = useState<{ score: number; total: number } | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const question = questions[index];
  const isLast = index === questions.length - 1;
  const nextRef = useRef<HTMLButtonElement>(null);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const shouldFocusQuestion = useRef(false);

  useEffect(() => {
    if (feedback && !pending) nextRef.current?.focus();
  }, [feedback, pending]);

  useEffect(() => {
    if (shouldFocusQuestion.current) {
      shouldFocusQuestion.current = false;
      questionRef.current?.focus();
    }
  }, [index]);

  // The question view is replaced, so the button that had focus is gone.
  // Move focus to the result heading instead of letting it fall to <body>.
  useEffect(() => {
    if (result) resultRef.current?.focus();
  }, [result]);

  function choose(optionId: string) {
    if (feedback || pending) return;
    setError(null);

    startTransition(async () => {
      try {
        const verdict = await submitPracticeAnswer({
          lessonSlug,
          wordId: question.wordId,
          chosenId: optionId,
        });
        setFeedback({
          chosenId: optionId,
          correct: verdict.correct,
          correctOptionId: verdict.correctOptionId,
        });
        setAnswers((previous) => [
          ...previous,
          { wordId: question.wordId, chosenId: optionId },
        ]);
      } catch {
        setError("The answer could not be checked. Please try again.");
      }
    });
  }

  function goNext() {
    setError(null);

    if (!isLast) {
      shouldFocusQuestion.current = true;
      setIndex((current) => current + 1);
      setFeedback(null);
      return;
    }

    startTransition(async () => {
      try {
        const attempt = await finishPractice({ lessonSlug, answers });
        setResult({ score: attempt.score, total: attempt.total });
      } catch {
        setError("The score could not be saved. Please try again.");
      }
    });
  }

  /**
   * A soft link to the same URL keeps this component's state, so "Practise
   * again" used to leave the learner on the score screen. A plain anchor
   * reloads the route instead: new shuffled questions from the server (AC 5),
   * and no prop swap under someone who has already started answering.
   */
  if (result) {
    return (
      <div className="container max-w-2xl py-10 md:py-14">
        <h1
          ref={resultRef}
          tabIndex={-1}
          className="rounded-sm text-3xl font-bold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Practice complete
        </h1>
        <p className="mt-4 text-lg">
          You scored{" "}
          <strong>
            {result.score} of {result.total}
          </strong>
          .
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Your score is saved.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild>
            <Link href={`/lessons/${lessonSlug}`}>Back to the lesson</Link>
          </Button>
          <Button variant="outline" asChild>
            <a href={`/lessons/${lessonSlug}/practice`}>Practise again</a>
          </Button>
        </div>
      </div>
    );
  }

  const optionLabelClass = "flex-1 text-left";
  const feedbackId = `feedback-${question.wordId}`;

  return (
    <div className="container max-w-2xl py-10 md:py-14">
      <Link
        href={`/lessons/${lessonSlug}`}
        className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline underline-offset-4"
      >
        Back to the lesson
      </Link>

      <h1 className="mt-4 text-2xl font-semibold tracking-tight">
        Practice: {lessonTitle}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Question {index + 1} of {questions.length}
      </p>

      <h2
        ref={questionRef}
        id={`question-${question.wordId}`}
        tabIndex={-1}
        className="mt-6 rounded-sm text-3xl font-bold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        {question.term}
      </h2>
      <p className="mt-2 text-muted-foreground">Choose the correct meaning.</p>

      <div
        role="group"
        aria-labelledby={`question-${question.wordId}`}
        aria-busy={pending}
        className="mt-6 space-y-3"
      >
        {question.options.map((option) => {
          const isChosen = feedback?.chosenId === option.id;
          const isCorrectOption = feedback?.correctOptionId === option.id;
          const showCorrect = Boolean(feedback) && isCorrectOption;
          const showWrong = Boolean(feedback) && isChosen && !isCorrectOption;

          return (
            <Button
              key={option.id}
              type="button"
              variant="outline"
              aria-disabled={Boolean(feedback) || pending}
              onClick={() => choose(option.id)}
              className={cn(
                "h-auto min-h-11 w-full justify-start whitespace-normal py-3 text-left",
                // Note: the colour tokens have no <alpha-value> placeholder, so
                // `bg-primary/10` renders SOLID primary here. Use full tokens.
                showCorrect && "border-2 border-primary bg-secondary text-foreground",
                showWrong && "border-2 border-destructive bg-background text-foreground",
                feedback && !showCorrect && !showWrong && "opacity-70",
              )}
            >
              <span className={optionLabelClass}>{option.text}</span>
              {showCorrect ? (
                <span className="ml-3 shrink-0 text-xs font-semibold uppercase tracking-wide text-foreground">
                  Correct answer
                </span>
              ) : null}
              {showWrong ? (
                <span className="ml-3 shrink-0 text-xs font-semibold uppercase tracking-wide text-foreground">
                  Your answer
                </span>
              ) : null}
            </Button>
          );
        })}
      </div>

      <div
        id={feedbackId}
        role="status"
        aria-live="polite"
        className="mt-6 min-h-11"
      >
        {feedback ? (
          <p className="font-medium text-foreground">
            {feedback.correct ? (
              <span className="text-primary">Correct.</span>
            ) : (
              <>
                <span className="text-foreground">Not quite.</span> The correct
                answer is{" "}
                {`\u201c${
                  question.options.find(
                    (option) => option.id === feedback.correctOptionId,
                  )?.text ?? ""
                }\u201d`}
                .
              </>
            )}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="mt-2 text-sm font-medium text-foreground">
            {error}
          </p>
        ) : null}
      </div>

      {feedback ? (
        <Button ref={nextRef} type="button" onClick={goNext} disabled={pending}>
          {isLast ? "See my score" : "Next question"}
        </Button>
      ) : null}
    </div>
  );
}
