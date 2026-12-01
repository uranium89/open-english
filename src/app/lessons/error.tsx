"use client";

import { Button } from "@/components/ui/button";

/**
 * Route-level error state for the catalog (ui-spec §7.2).
 *
 * A database failure must never render as the empty-level panel, or a data
 * problem gets reported as "the catalog is empty". Solid border + retry button
 * keep the two states visually distinct. The message is logged, not shown.
 */
export default function LessonsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  console.error("Lesson catalog failed to load", error);

  return (
    <div className="container max-w-2xl py-10 md:py-14">
      <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
        Lesson catalog
      </h1>
      <div
        role="alert"
        className="mt-6 rounded-xl border bg-card p-6 shadow-sm"
      >
        <p className="font-medium">The catalog could not load.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          This is usually temporary. Try again, or come back in a moment.
        </p>
        <Button type="button" onClick={reset} className="mt-4">
          Try again
        </Button>
      </div>
    </div>
  );
}
