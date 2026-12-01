export type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

type Bucket = {
  failures: number;
  windowStart: number;
  blockedUntil: number;
};

export type RateLimiterOptions = {
  /** Max failures per window before the key is blocked. */
  limit?: number;
  /** Window and block duration in milliseconds. */
  windowMs?: number;
  /** Injectable clock for tests. */
  now?: () => number;
  /** Cap on tracked keys; expired entries are pruned past this size. */
  maxKeys?: number;
};

export type RateLimiter = {
  /** Read-only check: does not count as an attempt. */
  check(key: string): RateLimitResult;
  /** Count one failure; blocks once `limit` is reached. */
  recordFailure(key: string): RateLimitResult;
  /** Count every attempt (used for sign-up); blocks once `limit` is reached. */
  consume(key: string): RateLimitResult;
  reset(key: string): void;
  clear(): void;
};

const MINUTE_MS = 60_000;

/**
 * In-memory fixed-window limiter. Per process/instance only — defence in depth,
 * not a guarantee on serverless. See S-002 spec §Rate limiting.
 */
export function createRateLimiter(
  options: RateLimiterOptions = {},
): RateLimiter {
  const limit = options.limit ?? 5;
  const windowMs = options.windowMs ?? 15 * MINUTE_MS;
  const now = options.now ?? Date.now;
  const maxKeys = options.maxKeys ?? 5_000;
  const buckets = new Map<string, Bucket>();

  function prune(currentTime: number) {
    if (buckets.size <= maxKeys) return;
    for (const [key, bucket] of buckets) {
      if (
        bucket.blockedUntil <= currentTime &&
        currentTime - bucket.windowStart >= windowMs
      ) {
        buckets.delete(key);
      }
    }
  }

  function activeBucket(key: string, currentTime: number): Bucket | undefined {
    const bucket = buckets.get(key);
    if (!bucket) return undefined;
    const expired =
      bucket.blockedUntil <= currentTime &&
      currentTime - bucket.windowStart >= windowMs;
    if (expired) {
      buckets.delete(key);
      return undefined;
    }
    return bucket;
  }

  function resultFor(bucket: Bucket | undefined, currentTime: number) {
    if (bucket && bucket.blockedUntil > currentTime) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((bucket.blockedUntil - currentTime) / 1000),
        ),
      };
    }
    return { allowed: true, retryAfterSeconds: 0 };
  }

  function record(
    key: string,
    blockWhen: (failures: number) => boolean,
  ): RateLimitResult {
    const currentTime = now();
    prune(currentTime);
    let bucket = activeBucket(key, currentTime);
    if (!bucket) {
      bucket = { failures: 0, windowStart: currentTime, blockedUntil: 0 };
      buckets.set(key, bucket);
    }
    bucket.failures += 1;
    if (blockWhen(bucket.failures)) {
      bucket.blockedUntil = currentTime + windowMs;
    }
    return resultFor(bucket, currentTime);
  }

  return {
    check(key) {
      const currentTime = now();
      return resultFor(activeBucket(key, currentTime), currentTime);
    },
    // A failed login blocks the next attempt after `limit` failures.
    recordFailure: (key) => record(key, (failures) => failures >= limit),
    // Sign-up allows `limit` requests, then rejects further attempts.
    consume: (key) => record(key, (failures) => failures > limit),
    reset(key) {
      buckets.delete(key);
    },
    clear() {
      buckets.clear();
    },
  };
}

/** Shared limiter for auth endpoints. Keys are namespaced by the caller. */
export const authRateLimiter = createRateLimiter();

export const RATE_LIMIT_MAX = 5;
export const RATE_LIMIT_WINDOW_MS = 15 * MINUTE_MS;
