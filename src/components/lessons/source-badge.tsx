/**
 * Learner-facing provenance (S-012).
 *
 * Text carries the meaning; the border style is a second, non-colour cue, so
 * the two states stay distinguishable in greyscale and for colour-blind users.
 */
export function SourceBadge({ source }: { source: string }) {
  const reviewed = source === "reviewed";

  return (
    <span
      className={
        reviewed
          ? "inline-flex items-center rounded-full border border-solid bg-muted/40 px-2 py-0.5 text-xs font-medium"
          : "inline-flex items-center rounded-full border border-dashed px-2 py-0.5 text-xs font-medium text-muted-foreground"
      }
    >
      {reviewed ? "Reviewed content" : "Sample content"}
    </span>
  );
}
