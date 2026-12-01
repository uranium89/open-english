import Link from "next/link";

import { Button } from "@/components/ui/button";

const features = [
  {
    title: "Short lessons",
    body: "Bite-sized reading, listening and vocabulary lessons you can finish in minutes.",
  },
  {
    title: "Practice that sticks",
    body: "Repeat exercises at the right level until new words become second nature.",
  },
  {
    title: "See your progress",
    body: "Track streaks and completed lessons so every session moves you forward.",
  },
];

export default function HomePage() {
  return (
    <div className="container py-12 md:py-20">
      <section aria-labelledby="hero-heading" className="max-w-2xl">
        <p className="text-sm font-medium uppercase tracking-wide text-accent">
          Learn English, one step at a time
        </p>
        <h1
          id="hero-heading"
          className="mt-3 text-3xl font-bold tracking-tight md:text-4xl"
        >
          Build real English skills with daily practice
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Open English gives you clear lessons, useful vocabulary and quick
          practice — on your phone or computer.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/lessons">Start learning</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/practice">Try a practice set</Link>
          </Button>
        </div>
      </section>

      <section aria-labelledby="features-heading" className="mt-16">
        <h2 id="features-heading" className="text-2xl font-semibold">
          Everything you need to keep going
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <li
              key={feature.title}
              className="rounded-xl border bg-card p-6 shadow-sm"
            >
              <h3 className="text-lg font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {feature.body}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
