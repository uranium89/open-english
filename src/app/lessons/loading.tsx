/**
 * Route-level loading state for the catalog (ui-spec §7.1).
 *
 * Mirrors the real layout — header, chips, card grid — so the first paint does
 * not reflow when the query resolves. Pure tokens; no Skeleton primitive is
 * installed, so this uses `bg-muted animate-pulse` as the spec allows.
 */

const CHIP_WIDTHS = [88, 68, 92, 100, 132, 84, 92];

export default function LessonsLoading() {
  return (
    <div className="container py-10 md:py-14" aria-busy="true">
      <span className="sr-only">Loading the lesson catalog…</span>

      <div className="max-w-2xl space-y-3">
        <div className="h-9 w-64 rounded-md bg-muted animate-pulse" />
        <div className="h-5 w-full rounded-md bg-muted animate-pulse" />
        <div className="h-5 w-3/4 rounded-md bg-muted animate-pulse" />
      </div>

      <ul className="mt-6 flex flex-wrap gap-2" aria-hidden="true">
        {CHIP_WIDTHS.map((width, index) => (
          <li
            key={index}
            className="h-11 animate-pulse rounded-md border bg-muted"
            style={{ width }}
          />
        ))}
      </ul>

      <div className="mt-6 h-4 w-56 animate-pulse rounded-md bg-muted" aria-hidden="true" />

      <div className="mt-10" aria-hidden="true">
        <div className="h-7 w-40 animate-pulse rounded-md bg-muted" />
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              className="h-40 animate-pulse rounded-xl border bg-muted/60"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
