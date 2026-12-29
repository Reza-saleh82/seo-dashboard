export interface LimitRule {
  limit: number;
  windowMs: number;
}

export interface LimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
}

// پنجره‌ی لغزان: زمان هر درخواست ذخیره می‌شود و فقط درخواست‌های داخل پنجره شمرده می‌شوند
export class RateLimiter {
  private hits = new Map<string, number[]>();

  constructor(private rule: LimitRule, private maxKeys = 5000) {}

  check(key: string, now = Date.now()): LimitResult {
    const start = now - this.rule.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((t) => t > start);

    if (recent.length >= this.rule.limit) {
      this.hits.set(key, recent);
      const retryAfterSec = Math.max(1, Math.ceil((recent[0] + this.rule.windowMs - now) / 1000));
      return { ok: false, remaining: 0, retryAfterSec };
    }

    recent.push(now);
    this.hits.set(key, recent);
    if (this.hits.size > this.maxKeys) this.prune(now);
    return { ok: true, remaining: this.rule.limit - recent.length, retryAfterSec: 0 };
  }

  // جلوگیری از رشد بی‌نهایت حافظه
  private prune(now: number) {
    for (const [k, ts] of this.hits) {
      if (ts[ts.length - 1] <= now - this.rule.windowMs) this.hits.delete(k);
    }
    while (this.hits.size > this.maxKeys) {
      const first = this.hits.keys().next().value;
      if (first === undefined) break;
      this.hits.delete(first);
    }
  }
}

// چند محدودکننده را پشت‌سرهم چک می‌کند و اولین رد را برمی‌گرداند
export function checkAll(limiters: RateLimiter[], key: string, now = Date.now()): LimitResult {
  let last: LimitResult = { ok: true, remaining: Infinity, retryAfterSec: 0 };
  for (const l of limiters) {
    const r = l.check(key, now);
    if (!r.ok) return r;
    last = { ...r, remaining: Math.min(last.remaining, r.remaining) };
  }
  return last;
}

// سقف تحلیل‌های هم‌زمان
export class ConcurrencyGate {
  private active = 0;
  constructor(private max: number) {}

  tryEnter(): (() => void) | null {
    if (this.active >= this.max) return null;
    this.active++;
    let released = false;
    return () => {
      if (!released) {
        released = true;
        this.active--;
      }
    };
  }
}

export function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

// روی globalThis نگه داشته می‌شوند تا با hot reload در حالت dev ریست نشوند
const g = globalThis as unknown as {
  __seoLimiters?: RateLimiter[];
  __seoGate?: ConcurrencyGate;
  __psiLimiters?: RateLimiter[];
  __psiGate?: ConcurrencyGate;
  __suggestLimiters?: RateLimiter[];
  __suggestGate?: ConcurrencyGate;
};

export const analyzeLimiters = (g.__seoLimiters ??= [
  new RateLimiter({ limit: 5, windowMs: 60_000 }),
  new RateLimiter({ limit: 40, windowMs: 60 * 60_000 }),
]);

export const analyzeGate = (g.__seoGate ??= new ConcurrencyGate(4));



// ... (کد قبلی)

export const psiLimiters = (g.__psiLimiters ??= [
  new RateLimiter({ limit: 3, windowMs: 60_000 }),
  new RateLimiter({ limit: 20, windowMs: 60 * 60_000 }),
]);
export const psiGate = (g.__psiGate ??= new ConcurrencyGate(1));



// ... (کد قبلی)

export const suggestLimiters = (g.__suggestLimiters ??= [
  new RateLimiter({ limit: 4, windowMs: 60_000 }),
  new RateLimiter({ limit: 20, windowMs: 60 * 60_000 }),
]);
export const suggestGate = (g.__suggestGate ??= new ConcurrencyGate(2));
