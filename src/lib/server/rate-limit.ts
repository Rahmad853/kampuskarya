/**
 * Sliding-window in-memory rate limiter untuk melindungi endpoint sensitif
 * (/api/upload & /api/files/[id]) terhadap burst/abuse per instance serverless.
 * Untuk skala multi-region/high-traffic produksi, ganti backing store dengan Upstash Redis.
 */
export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimiter {
  check(key: string, limit: number, windowMs: number): RateLimitResult;
}

export function createMemoryRateLimiter(): RateLimiter {
  const buckets = new Map<string, number[]>();

  return {
    check(key: string, limit: number, windowMs: number): RateLimitResult {
      const now = Date.now();
      const cutoff = now - windowMs;
      const existing = buckets.get(key) ?? [];
      const active = existing.filter((ts) => ts > cutoff);

      if (active.length >= limit) {
        const oldest = active[0] ?? now;
        const retryAfterMs = Math.max(1000, oldest + windowMs - now);
        buckets.set(key, active);
        return {
          allowed: false,
          limit,
          remaining: 0,
          retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
        };
      }

      active.push(now);
      buckets.set(key, active);

      // Bersihkan bucket lama secara berkala agar memori tetap bounded
      if (buckets.size > 5000) {
        for (const [k, timestamps] of buckets.entries()) {
          if (timestamps.length === 0 || timestamps[timestamps.length - 1] <= cutoff) {
            buckets.delete(k);
          }
        }
      }

      return {
        allowed: true,
        limit,
        remaining: Math.max(0, limit - active.length),
        retryAfterSeconds: 0,
      };
    },
  };
}

export const defaultRateLimiter = createMemoryRateLimiter();

export function getClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "unknown";
}
