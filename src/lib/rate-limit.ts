import { LRUCache } from "lru-cache";

export function createRateLimiter(limit: number, windowMs: number) {
  const cache = new LRUCache<string, number>({
    max: 5000,
    ttl: windowMs,
  });

  return {
    check: (token: string) => {
      const tokenCount = cache.get(token) || 0;
      if (tokenCount >= limit) {
        return { allowed: false };
      }
      cache.set(token, tokenCount + 1);
      return { allowed: true };
    },
  };
}

export const heatmapLimiter = createRateLimiter(60, 60_000);
export const issuesLimiter = createRateLimiter(30, 60_000);
export const aiLimiter = createRateLimiter(10, 60_000);
export const authLimiter = createRateLimiter(20, 60_000);
