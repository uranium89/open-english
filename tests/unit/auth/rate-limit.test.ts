import { describe, expect, it } from "vitest";

import { createRateLimiter } from "@/server/auth/rate-limit";

function setup() {
  let current = 1_000_000;
  const limiter = createRateLimiter({
    limit: 5,
    windowMs: 15 * 60_000,
    now: () => current,
  });
  return {
    limiter,
    advance(ms: number) {
      current += ms;
    },
  };
}

describe("rate limiter", () => {
  it("blocks only after five failures", () => {
    const { limiter } = setup();
    for (let attempt = 0; attempt < 4; attempt += 1) {
      expect(limiter.recordFailure("k").allowed).toBe(true);
    }
    expect(limiter.check("k").allowed).toBe(true);

    limiter.recordFailure("k");
    expect(limiter.check("k").allowed).toBe(false);
  });

  it("reports a retry-after in seconds", () => {
    const { limiter } = setup();
    for (let attempt = 0; attempt < 5; attempt += 1) limiter.recordFailure("k");
    const result = limiter.check("k");
    expect(result.allowed).toBe(false);
    expect(result.retryAfterSeconds).toBe(15 * 60);
  });

  it("allows attempts again after the window", () => {
    const { limiter, advance } = setup();
    for (let attempt = 0; attempt < 5; attempt += 1) limiter.recordFailure("k");
    expect(limiter.check("k").allowed).toBe(false);

    advance(15 * 60_000 + 1);
    expect(limiter.check("k").allowed).toBe(true);
  });

  it("resets on a successful login", () => {
    const { limiter } = setup();
    for (let attempt = 0; attempt < 5; attempt += 1) limiter.recordFailure("k");
    expect(limiter.check("k").allowed).toBe(false);

    limiter.reset("k");
    expect(limiter.check("k").allowed).toBe(true);
  });

  it("keeps keys independent", () => {
    const { limiter } = setup();
    for (let attempt = 0; attempt < 5; attempt += 1) limiter.recordFailure("a");
    expect(limiter.check("a").allowed).toBe(false);
    expect(limiter.check("b").allowed).toBe(true);
  });

  it("counts every attempt with consume (sign-up)", () => {
    const { limiter } = setup();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect(limiter.consume("signup:1").allowed).toBe(true);
    }
    expect(limiter.consume("signup:1").allowed).toBe(false);
    expect(limiter.check("signup:1").allowed).toBe(false);
  });
});
