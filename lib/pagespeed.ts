export type Strategy = "mobile" | "desktop";
export type Rating = "good" | "needs-improvement" | "poor";

export interface PageSpeedResult {
  strategy: Strategy;
  score: number | null; // از ۱۰۰
  metrics: { lcpMs: number | null; cls: number | null; tbtMs: number | null; fcpMs: number | null };
  ratings: { lcp: Rating | null; cls: Rating | null; tbt: Rating | null; fcp: Rating | null };
  opportunities: { id: string; title: string; savingsMs: number }[];
}

export class PsiError extends Error {}

interface Audit {
  title?: string;
  numericValue?: number;
  details?: { overallSavingsMs?: number };
  metricSavings?: Record<string, number>;
}
interface PsiResponse {
  lighthouseResult?: {
    categories?: { performance?: { score?: number | null } };
    audits?: Record<string, Audit>;
  };
}

function rate(v: number | null, good: number, poor: number): Rating | null {
  if (v === null) return null;
  if (v <= good) return "good";
  if (v <= poor) return "needs-improvement";
  return "poor";
}

function savingsOf(a: Audit): number {
  if (typeof a.details?.overallSavingsMs === "number") return a.details.overallSavingsMs;
  // ساختار جدیدتر Lighthouse (insights): صرفه‌جویی هر شاخص جدا می‌آید. CLS واحدش فرق دارد و حساب نمی‌شود.
  const s = a.metricSavings ?? {};
  return Math.max(0, s.LCP ?? 0, s.FCP ?? 0);
}

// تابع خالص، قابل تست
export function parsePsi(json: unknown, strategy: Strategy): PageSpeedResult {
  const lr = (json as PsiResponse)?.lighthouseResult;
  if (!lr?.audits) throw new PsiError("پاسخ PageSpeed نامعتبر بود.");

  const num = (id: string) => {
    const v = lr.audits![id]?.numericValue;
    return typeof v === "number" ? v : null;
  };
  const lcpMs = num("largest-contentful-paint");
  const cls = num("cumulative-layout-shift");
  const tbtMs = num("total-blocking-time");
  const fcpMs = num("first-contentful-paint");

  const rawScore = lr.categories?.performance?.score;
  const opportunities = Object.entries(lr.audits)
    .map(([id, a]) => ({ id, title: a.title ?? id, savingsMs: Math.round(savingsOf(a)) }))
    .filter((o) => o.savingsMs > 0)
    .sort((a, b) => b.savingsMs - a.savingsMs)
    .slice(0, 5);

  return {
    strategy,
    score: typeof rawScore === "number" ? Math.round(rawScore * 100) : null,
    metrics: { lcpMs, cls, tbtMs, fcpMs },
    ratings: {
      lcp: rate(lcpMs, 2500, 4000),
      cls: rate(cls, 0.1, 0.25),
      tbt: rate(tbtMs, 200, 600),
      fcp: rate(fcpMs, 1800, 3000),
    },
    opportunities,
  };
}

export async function fetchPageSpeed(url: string, strategy: Strategy, apiKey?: string): Promise<PageSpeedResult> {
  const api = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
  api.searchParams.set("url", url);
  api.searchParams.set("strategy", strategy);
  api.searchParams.set("category", "performance");
  
  if (apiKey) api.searchParams.set("key", apiKey);

  const res = await fetch(api, { signal: AbortSignal.timeout(50_000) }).catch(() => {
    throw new PsiError("ارتباط با PageSpeed برقرار نشد یا زمان تست تمام شد.");
  });
  if (res.status === 429) {
    throw new PsiError("سهمیه‌ی PageSpeed تمام شده است. کلید API بگذارید یا کمی بعد دوباره تلاش کنید.");
  }
  if (res.status === 403) {
  const body = await res.text().catch(() => "");
  console.error("PageSpeed 403:", body.slice(0, 500));
  throw new PsiError(
    "گوگل دسترسی کلید API را رد کرد (۴۰۳). فعال بودن PageSpeed Insights API و محدودیت‌های کلید را چک کنید.",
  );
}
  if (!res.ok) throw new PsiError(`PageSpeed خطا داد (کد ${res.status}). ممکن است گوگل نتواند صفحه را باز کند.`);
  return parsePsi(await res.json(), strategy);
}