import { expectedCtr } from "./analysis";

const BASE = "https://example.com";

interface Spec {
  page: string;
  query: string;
  impr: number;
  pos: number;
  f: number; // ضریب CTR نسبت به مقدار مورد انتظار (۱ یعنی عادی)
  prev: { impr: number; pos: number; f: number };
}

const S = (
  page: string, query: string, impr: number, pos: number, f = 1,
  prev?: { impr: number; pos: number; f: number },
): Spec => ({ page: BASE + page, query, impr, pos, f, prev: prev ?? { impr, pos, f } });

// هر خط یک سناریوی کاشته‌شده است
const SCENARIOS: Spec[] = [
  // فرصت رتبه (صفحه‌ی اول، پایین)
  S("/blog/seo-guide", "آموزش سئو", 4800, 9.2, 0.9, { impr: 4700, pos: 9.0, f: 0.9 }),
  S("/blog/seo-guide", "راهنمای سئو سایت", 1200, 12),
  // فرصت CTR (رتبه خوب، کلیک کم)
  S("/courses/web-design", "قیمت دوره طراحی سایت", 2600, 6.5, 0.45, { impr: 2500, pos: 6.6, f: 0.45 }),
  // فرصت رتبه (صفحه‌ی دوم)
  S("/blog/what-is-keyword", "کلمه کلیدی چیست", 1500, 14),
  // افت به‌خاطر رتبه (۴ به ۱۱)
  S("/blog/best-hosting", "بهترین هاست ایران", 4800, 11.3, 1, { impr: 5000, pos: 4.0, f: 1 }),
  S("/blog/best-hosting", "هاست وردپرس", 2100, 12, 1, { impr: 2200, pos: 5.0, f: 1 }),
  // افت به‌خاطر کم شدن نمایش
  S("/blog/link-building", "لینک‌سازی", 1400, 5.2, 1, { impr: 3000, pos: 5.0, f: 1 }),
  // افت به‌خاطر CTR
  S("/blog/meta-tags", "متا تگ چیست", 2050, 3.1, 0.5, { impr: 2000, pos: 3.0, f: 1 }),
  // کانیبالیزیشن: دو صفحه برای یک عبارت
  S("/blog/what-is-web-design", "طراحی سایت چیست", 1800, 8.5, 1, { impr: 1700, pos: 8.0, f: 1 }),
  S("/blog/web-design-intro", "طراحی سایت چیست", 1500, 11.2, 1, { impr: 1450, pos: 12.5, f: 1 }),
  // صفحات سالم (نباید توصیه بگیرند)
  S("/blog/seo-basics", "اصول سئو", 6000, 1.6),
  S("/blog/seo-basics", "مقدمه سئو", 2500, 2.4),
  S("/products/web-hosting", "خرید هاست", 3200, 3.4),
  S("/products/web-hosting", "هاست ارزان", 1800, 5.5, 0.95),
  // حجم خیلی کم (باید نادیده گرفته شود)
  S("/blog/old-news", "", 5, 7),
    // عبارت‌های برندی (برند ساختگی «وب‌یار»)
  S("/", "وب‌یار", 9000, 1.1, 1, { impr: 9200, pos: 1.1, f: 1 }),
  S("/", "سایت وب یار", 2500, 1.3),
  // افت CTR فقط در عبارت برندی؛ با فیلتر برند باید ناپدید شود
  S("/courses/advanced", "دوره پیشرفته طراحی سایت", 900, 9.5),
  S("/courses/advanced", "دوره پیشرفته وب‌یار", 1500, 2.0, 0.55, { impr: 1500, pos: 2.0, f: 1 }),
];

// مولد اعداد تصادفی با seed ثابت
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noiseSpecs(seed: number): Spec[] {
  const rand = rng(seed);
  const out: Spec[] = [];
  for (let i = 0; i < 45; i++) {
    const page = `/blog/topic-${1 + Math.floor(rand() * 12)}`;
    const impr = 10 + Math.floor(rand() * 50);
    const pos = 12 + rand() * 33;
    const f = 0.8 + rand() * 0.4;
    out.push(
      S(page, `عبارت فرعی ${i + 1}`, impr, pos, f, {
        impr: Math.max(5, Math.round(impr * (0.9 + rand() * 0.2))),
        pos: pos + (rand() - 0.5) * 0.6,
        f,
      }),
    );
  }
  return out;
}

interface Pair { page: string; query: string; impressions: number; clicks: number; position: number }

const clicksOf = (impr: number, pos: number, f: number) => Math.round(impr * expectedCtr(pos) * f);

function aggregate(pairs: Pair[], by: "page" | "query") {
  const map = new Map<string, { clicks: number; impr: number; posSum: number }>();
  for (const p of pairs) {
    const cur = map.get(p[by]) ?? { clicks: 0, impr: 0, posSum: 0 };
    cur.clicks += p.clicks;
    cur.impr += p.impressions;
    cur.posSum += p.position * p.impressions;
    map.set(p[by], cur);
  }
  return [...map].map(([key, v]) => ({
    key, clicks: v.clicks, impressions: v.impr, position: v.posSum / v.impr,
  }));
}

const esc = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (header: string[], rows: (string | number)[][]) =>
  [header, ...rows].map((r) => r.map(esc).join(",")).join("\n");

const ctrText = (clicks: number, impr: number) => `${((clicks / impr) * 100).toFixed(1)}%`;

export interface SampleFiles {
  queries: string;
  pages: string;
  prevQueries: string;
  prevPages: string;
  queryPage: string;
}

export function generateSampleFiles(seed = 7): SampleFiles {
  const specs = [...SCENARIOS, ...noiseSpecs(seed)];

  const curr: Pair[] = specs.map((s) => ({
    page: s.page, query: s.query, impressions: s.impr, position: s.pos, clicks: clicksOf(s.impr, s.pos, s.f),
  }));
  const prev: Pair[] = specs.map((s) => ({
    page: s.page, query: s.query, impressions: s.prev.impr, position: s.prev.pos,
    clicks: clicksOf(s.prev.impr, s.prev.pos, s.prev.f),
  }));

  const metricRows = (agg: ReturnType<typeof aggregate>) =>
    agg
      .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions)
      .map((r) => [r.key, r.clicks, r.impressions, ctrText(r.clicks, r.impressions), r.position.toFixed(1)]);

  const qHead = ["Top queries", "Clicks", "Impressions", "CTR", "Position"];
  const pHead = ["Top pages", "Clicks", "Impressions", "CTR", "Position"];

  return {
    queries: csv(qHead, metricRows(aggregate(curr, "query"))),
    pages: csv(pHead, metricRows(aggregate(curr, "page"))),
    prevQueries: csv(qHead, metricRows(aggregate(prev, "query"))),
    prevPages: csv(pHead, metricRows(aggregate(prev, "page"))),
    queryPage: csv(
      ["Query", "Page", "Clicks", "Impressions", "CTR", "Position"],
      curr.map((p) => [p.query, p.page, p.clicks, p.impressions, ctrText(p.clicks, p.impressions), p.position.toFixed(1)]),
    ),
  };
}
