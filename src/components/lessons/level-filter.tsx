import Link from "next/link";

import { LEVELS, LEVEL_LABELS, type LevelCode } from "@/lib/lessons/levels";
import { cn } from "@/lib/utils";

const baseClass =
  "flex min-h-11 flex-col items-center justify-center rounded-md border px-3 py-1.5 text-center text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const activeClass = "border-primary bg-primary text-primary-foreground";
const idleClass =
  "border-input bg-background text-foreground hover:bg-muted";

/**
 * Level filter rendered as plain links, so filtering works without client
 * state, is shareable (`?level=A1`) and is keyboard-operable by default.
 *
 * Chips are stacked code + label for width, but the accessible name is the
 * full `A1 — Beginner` form so it matches the section headings.
 */
export function LevelFilter({ selected }: { selected: LevelCode | null }) {
  return (
    <nav aria-label="Filter lessons by level" className="mt-6">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link
            href="/lessons"
            aria-current={selected === null ? "page" : undefined}
            className={cn(
              baseClass,
              selected === null ? activeClass : idleClass,
            )}
          >
            All levels
          </Link>
        </li>
        {LEVELS.map((code) => {
          const isCurrent = selected === code;
          return (
            <li key={code}>
              <Link
                href={`/lessons?level=${code}`}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(baseClass, isCurrent ? activeClass : idleClass)}
              >
                <span>
                  {code}
                  {/* Gives the link the spoken name "A1 — Beginner" without an
                      `aria-label`, which would mismatch the visible text and
                      break WCAG 2.5.3 (label in name). */}
                  <span className="sr-only"> — </span>
                </span>
                <span
                  className={cn(
                    "text-xs font-normal",
                    // Full opacity on the filled chip: /80 measured ~3.8:1 and
                    // failed WCAG 1.4.3. Solid foreground is ~5.1:1.
                    isCurrent
                      ? "text-primary-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {LEVEL_LABELS[code]}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
