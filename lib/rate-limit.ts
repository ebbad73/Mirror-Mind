type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();

function clientKey(request: Request, key: string) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip =
    forwardedFor?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";
  return `${key}:${ip}`;
}

async function redisCommand(command: unknown[]) {
  const url = process.env.REDIS_REST_URL?.replace(/\/$/, "");
  const token = process.env.REDIS_REST_TOKEN;
  if (!url || !token) return null;

  const response = await fetch(`${url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify([command])
  });
  if (!response.ok) throw new Error(`Redis rate limiter failed: ${response.status}`);
  return response.json() as Promise<Array<{ result: unknown }>>;
}

async function redisRateLimit(
  bucketKey: string,
  options: { limit: number; windowMs: number }
) {
  const windowSeconds = Math.max(1, Math.ceil(options.windowMs / 1000));
  const now = Date.now();
  const redisKey = `ratelimit:${bucketKey}:${Math.floor(now / options.windowMs)}`;
  const increment = await redisCommand(["INCR", redisKey]);
  if (!increment) return null;

  const count = Number(increment[0]?.result ?? 0);
  if (count === 1) {
    await redisCommand(["EXPIRE", redisKey, windowSeconds]);
  }
  const resetAt = Math.ceil(now / options.windowMs) * options.windowMs;
  return {
    limited: count > options.limit,
    remaining: Math.max(0, options.limit - count),
    resetAt,
    backend: "redis" as const
  };
}

function memoryRateLimit(
  bucketKey: string,
  options: { limit: number; windowMs: number }
) {
  const now = Date.now();
  const current = buckets.get(bucketKey);

  if (!current || current.resetAt <= now) {
    buckets.set(bucketKey, { count: 1, resetAt: now + options.windowMs });
    return {
      limited: false,
      remaining: options.limit - 1,
      resetAt: now + options.windowMs,
      backend: "memory" as const
    };
  }

  if (current.count >= options.limit) {
    return {
      limited: true,
      remaining: 0,
      resetAt: current.resetAt,
      backend: "memory" as const
    };
  }

  current.count += 1;
  return {
    limited: false,
    remaining: options.limit - current.count,
    resetAt: current.resetAt,
    backend: "memory" as const
  };
}

export async function rateLimit(
  request: Request,
  key: string,
  options: { limit: number; windowMs: number }
) {
  const bucketKey = clientKey(request, key);
  try {
    const redisResult = await redisRateLimit(bucketKey, options);
    if (redisResult) return redisResult;
  } catch {
    // Keep the app usable if Redis is temporarily unavailable.
  }
  return memoryRateLimit(bucketKey, options);
}
