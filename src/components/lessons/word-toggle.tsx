"use client";

import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { toggleWordLearned } from "@/server/lessons/actions";

/**
 * Per-word toggle (AC 2/3/7).
 *
 * A real `button` with `aria-pressed`, not a styled checkbox: the state is
 * announced, Space and Enter both work, and it is one tab stop per word.
 * The word's term is in the accessible name via `sr-only`, so a screen reader
 * user hears which word the button belongs to.
 */
export function WordToggle({
  wordId,
  term,
  learned,
  slug,
}: {
  wordId: string;
  term: string;
  learned: boolean;
  slug: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant={learned ? "secondary" : "outline"}
      aria-pressed={learned}
      // `disabled` would blur the focused button the moment it is activated,
      // dropping a keyboard user back to the top of the document.
      // `aria-disabled` keeps focus and still tells assistive tech it is busy.
      aria-disabled={pending}
      className={pending ? "opacity-60" : undefined}
      onClick={() => {
        if (pending) return;
        startTransition(async () => {
          await toggleWordLearned({ wordId, learned: !learned, slug });
        });
      }}
    >
      {learned ? "Learned" : "Mark as learned"}
      <span className="sr-only"> — {term}</span>
    </Button>
  );
}
