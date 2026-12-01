import Link from "next/link";

import { LEVELS, LEVEL_LABELS, type LevelCode } from "@/lib/lessons/levels";
import { cn } from "@/lib/utils";

const baseClass =
  "flex min-h-11 flex-col items-center justify-center rounded-md border px-3 py-1.5 text-center text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/**
 * Level filter rendered as plain links, so filtering works without client
 * state, is shareable (`?level=A1`) and is keyboard-operable by default.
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
              selected === null
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-background text-foreground hover:bg-muted",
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
                className={cn(
                  baseClass,
                  isCurrent
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input bg-background text-foreground hover:bg-muted",
                )}
              >
                <span>{code}</span>
                <span
                  className={cn(
                    "text-xs font-normal",
                    isCurrent
                      ? "text-primary-foreground/80"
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
