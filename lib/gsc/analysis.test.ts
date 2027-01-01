import { describe, it, expect } from "vitest";
import { buildActions, expectedCtr, findDeclines, summarize } from "./analysis";
import { parseGscCsv } from "./parse";
import { generateSampleFiles } from "./sample";
import type { GscData, GscRow, QueryPageRow } from "./types";
import { applyBrandFilter, isBranded, parseBrandTerms } from "./brand";

const biz = { conversionRate: 0.02, valuePerConversion: 500000 };

function sampleData(): GscData {
  const f = generateSampleFiles();
  return {
    queries: parseGscCsv(f.queries).rows as GscRow[],
    pages: parseGscCsv(f.pages).rows as GscRow[],
    prevQueries: parseGscCsv(f.prevQueries).rows as GscRow[],
    prevPages: parseGscCsv(f.prevPages).rows as GscRow[],
    queryPage: parseGscCsv(f.queryPage).rows as QueryPageRow[],
  };
}

describe("expectedCtr", () => {
  it("نقاط و درون‌یابی", () => {
    expect(expectedCtr(0.5)).toBe(0.28);
    expect(expectedCtr(3)).toBeCloseTo(0.11);
    expect(expectedCtr(7.5)).toBeCloseTo(0.04);
    expect(expectedCtr(100)).toBeCloseTo(0.001);
  });
});

describe("findDeclines", () => {
  const row = (key: string, clicks: number, impressions: number, position: number): GscRow => ({
    key, clicks, impressions, position, ctr: clicks / impressions,
  });
  it("افت زیر ۲۰٪ یا حجم کم نادیده گرفته می‌شود", () => {
    expect(findDeclines([row("a", 90, 1000, 5)], [row("a", 100, 1000, 5)], "page")).toHaveLength(0);
    expect(findDeclines([row("a", 1, 100, 5)], [row("a", 5, 100, 5)], "page")).toHaveLength(0);
  });
  it("ناپدید شدن کامل", () => {
    const r = findDeclines([], [row("a", 100, 1000, 5)], "page");
    expect(r[0].cause).toBe("missing");
  });
});

describe("summarize", () => {
  it("مجموع و میانگین وزنی رتبه", () => {
    const s = summarize([
      { key: "a", clicks: 10, impressions: 100, ctr: 0.1, position: 2 },
      { key: "b", clicks: 0, impressions: 300, ctr: 0, position: 6 },
    ])!;
    expect(s.clicks).toBe(10);
    expect(s.position).toBeCloseTo(5);
  });
});

describe("سناریوهای کاشته‌شده در داده‌ی نمونه", () => {
  const actions = buildActions(sampleData(), biz);
  const find = (kind: string, includes: string) =>
    actions.find((a) => a.kind === kind && a.target.includes(includes));

  it("مولد خروجی یکسان با seed یکسان می‌دهد و جمع کلیک‌ها سازگار است", () => {
    expect(generateSampleFiles(7)).toEqual(generateSampleFiles(7));
    const d = sampleData();
    expect(summarize(d.queries)!.clicks).toBe(summarize(d.pages)!.clicks);
  });

  it("فرصت رتبه و فرصت CTR پیدا می‌شوند", () => {
    expect(find("opportunity-rank", "آموزش سئو")).toBeTruthy();
    expect(find("opportunity-ctr", "قیمت دوره طراحی سایت")).toBeTruthy();
    expect(find("opportunity-rank", "کلمه کلیدی چیست")).toBeTruthy();
  });

  it("سه نوع افت با علت درست پیدا می‌شوند", () => {
    expect(find("decline", "/blog/best-hosting")?.cause).toBe("rank");
    expect(find("decline", "/blog/link-building")?.cause).toBe("impressions");
    expect(find("decline", "/blog/meta-tags")?.cause).toBe("ctr");
  });

  it("کانیبالیزیشن با دو صفحه پیدا می‌شود و فرصت تکراری حذف می‌شود", () => {
    const c = find("cannibalization", "طراحی سایت چیست");
    expect(c).toBeTruthy();
    expect(Object.keys(c!.evidence)).toHaveLength(2);
    expect(actions.filter((a) => a.target === "طراحی سایت چیست")).toHaveLength(1);
  });

  it("عبارت‌های مربوط به صفحه‌ی در حال افت جدا گزارش نمی‌شوند", () => {
    expect(actions.some((a) => a.kind.startsWith("opportunity") && a.target.includes("متا تگ"))).toBe(false);
    expect(actions.some((a) => a.kind.startsWith("opportunity") && a.target.includes("هاست وردپرس"))).toBe(false);
  });

  it("صفحات سالم و حجم کم توصیه‌ای نمی‌گیرند", () => {
    for (const t of ["اصول سئو", "مقدمه سئو", "خرید هاست", "اخبار قدیمی سایت", "/blog/seo-basics", "/blog/old-news"]) {
      expect(actions.some((a) => a.target.includes(t))).toBe(false);
    }
  });

  it("اولویت‌ها نزولی‌اند و بالاترین ۱۰۰ است", () => {
    const p = actions.map((a) => a.priority);
    expect([...p].sort((a, b) => b - a)).toEqual(p);
    expect(p[0]).toBe(100);
  });

  it("ارزش تخمینی با نرخ تبدیل و ارزش هر تبدیل می‌خواند", () => {
    const a = actions[0];
    expect(a.value).toBe(Math.round(a.extraClicks * 0.02 * 500000));
  });
});
describe("فیلتر برند در داده‌ی نمونه", () => {
  const terms = parseBrandTerms("وب‌یار");
  const plain = buildActions(sampleData(), biz);
  const filtered = applyBrandFilter(sampleData(), terms, true);
  const nb = buildActions(filtered.data, biz, undefined, { preferQueryDeclines: true });

  it("بدون فیلتر، افت CTR صفحه‌ی دوره‌ی پیشرفته (ناشی از عبارت برندی) دیده می‌شود", () => {
    const d = plain.find((a) => a.kind === "decline" && a.target.includes("/courses/advanced"));
    expect(d?.cause).toBe("ctr");
  });

  it("با فیلتر، هیچ اقدامی برای عبارت برندی یا آن صفحه باقی نمی‌ماند", () => {
    expect(nb.filter((a) => a.targetType === "query").some((a) => isBranded(a.target, terms))).toBe(false);
    expect(nb.some((a) => a.target.includes("/courses/advanced"))).toBe(false);
  });

  it("با فیلتر، افت‌ها در سطح کوئری گزارش می‌شوند و افت رتبه هنوز پیدا می‌شود", () => {
    const declines = nb.filter((a) => a.kind === "decline");
    expect(declines.length).toBeGreaterThan(0);
    expect(declines.every((a) => a.targetType === "query")).toBe(true);
    expect(declines.find((a) => a.target === "بهترین هاست ایران")?.cause).toBe("rank");
  });

  it("آمار برند: سه عبارت و سهم کلیک معقول", () => {
    const s = filtered.stats!;
    expect(s.brandedQueries).toBe(3);
    const share = s.brandedClicks / s.totalClicks;
    expect(share).toBeGreaterThan(0.3);
    expect(share).toBeLessThan(0.8);
  });
});