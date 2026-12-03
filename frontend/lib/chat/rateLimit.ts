/**
 * Sliding-window rate limiter kept in memory.
 *
 * On serverless hosting each instance has its own memory, so this is a
 * best-effort guard against a single visitor hammering the bot. The hard
 * ceiling is Groq's own free-tier quota: with no card on the account, going
 * over it returns 429 instead of costing money.
 */
export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  allow(key: string): boolean {
    const now = this.now();
    const recent = (this.hits.get(key) ?? []).filter((time) => now - time < this.windowMs);

    if (recent.length >= this.limit) {
      this.hits.set(key, recent);
      return false;
    }

    recent.push(now);
    this.hits.set(key, recent);
    this.prune(now);
    return true;
  }

  private prune(now: number) {
    if (this.hits.size < 5_000) return;
    for (const [key, times] of this.hits) {
      if (times.every((time) => now - time >= this.windowMs)) this.hits.delete(key);
    }
  }
}
