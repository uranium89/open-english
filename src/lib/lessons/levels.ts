/**
 * CEFR level taxonomy for the lesson catalog (S-003).
 *
 * Levels are stored as plain strings (`A1`…`C2`) so the database stays
 * provider-portable; this module is the single place that knows the order,
 * the friendly label and how a level arrives from the URL.
 */

export const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

export type LevelCode = (typeof LEVELS)[number];

/** Friendly labels; rendered as code first, then label: `A1 — Beginner`. */
export const LEVEL_LABELS: Record<LevelCode, string> = {
  A1: "Beginner",
  A2: "Elementary",
  B1: "Intermediate",
  B2: "Upper intermediate",
  C1: "Advanced",
  C2: "Proficient",
};

export function isLevelCode(value: unknown): value is LevelCode {
  return (
    typeof value === "string" && (LEVELS as readonly string[]).includes(value)
  );
}

export function levelName(code: LevelCode): string {
  return `${code} — ${LEVEL_LABELS[code]}`;
}

/**
 * Turns the `?level=` search param into a level, or `null` for "all levels".
 * Unknown, empty and repeated values all mean "all" — a bad URL bookmarks the
 * whole catalog instead of erroring.
 */
export function parseLevelParam(
  value: string | string[] | undefined | null,
): LevelCode | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== "string") return null;

  const normalised = raw.trim().toUpperCase();
  return isLevelCode(normalised) ? normalised : null;
}
