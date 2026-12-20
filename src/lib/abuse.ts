import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export const DAILY_SPEND_CAP_USD = 2.0;
export const DAILY_SPEND_CAP_MICROS = 2_000_000; // $2.00 in microdollars (1 USD = 1,000,000)

// Verified Gemini 3.5 Flash-Lite rates ($0.30 / 1M input, $2.50 / 1M output)
const GEMINI_FLASH_LITE_INPUT_PER_1M = 0.3;
const GEMINI_FLASH_LITE_OUTPUT_PER_1M = 2.5;

let cachedRedis: Redis | null | undefined;
let cachedIntakeLimiter: Ratelimit | null | undefined;
let cachedLeadLimiter: Ratelimit | null | undefined;

export function getRedisClient(): Redis | null {
  if (cachedRedis !== undefined) return cachedRedis;
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) {
    cachedRedis = null;
    return null;
  }
  cachedRedis = new Redis({ url, token });
  return cachedRedis;
}

export function getDailySpendKey(date = new Date()): string {
  const day = date.toISOString().slice(0, 10);
  return `tokendiet:intake:daily_spend_micros:${day}`;
}

export function computeIntakeSpendMicros(promptTokens: number, outputTokens: number): number {
  const safeIn = Math.max(0, promptTokens);
  const safeOut = Math.max(0, outputTokens);
  const usd =
    (safeIn * GEMINI_FLASH_LITE_INPUT_PER_1M + safeOut * GEMINI_FLASH_LITE_OUTPUT_PER_1M) /
    1_000_000;
  return Math.max(1, Math.ceil(usd * 1_000_000));
}

export function isDailyCapReached(spendMicros: number): boolean {
  return spendMicros >= DAILY_SPEND_CAP_MICROS;
}

export async function checkIntakeRateLimit(
  ip: string,
): Promise<{ allowed: boolean; remaining: number }> {
  const redis = getRedisClient();
  if (!redis) return { allowed: true, remaining: 10 };

  if (!cachedIntakeLimiter) {
    cachedIntakeLimiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, "10 m"),
      prefix: "tokendiet:rl:intake",
    });
  }
  const result = await cachedIntakeLimiter.limit(ip);
  return { allowed: result.success, remaining: result.remaining };
}

export async function checkLeadRateLimit(
  ip: string,
): Promise<{ allowed: boolean; remaining: number }> {
  const redis = getRedisClient();
  if (!redis) return { allowed: true, remaining: 5 };

  if (!cachedLeadLimiter) {
    cachedLeadLimiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(5, "10 m"),
      prefix: "tokendiet:rl:leads",
    });
  }
  const result = await cachedLeadLimiter.limit(ip);
  return { allowed: result.success, remaining: result.remaining };
}

export async function getDailyIntakeSpendMicros(): Promise<number> {
  const redis = getRedisClient();
  if (!redis) return 0;

  try {
    const val = await redis.get<number>(getDailySpendKey());
    return typeof val === "number" && Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

export async function recordDailyIntakeSpendMicros(micros: number): Promise<number> {
  const redis = getRedisClient();
  if (!redis || micros <= 0) return 0;

  const key = getDailySpendKey();
  try {
    const nextTotal = await redis.incrby(key, micros);
    await redis.expire(key, 60 * 60 * 48); // keep 48h across UTC midnight
    return nextTotal;
  } catch {
    return 0;
  }
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}
