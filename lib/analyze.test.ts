import { describe, it, expect } from "vitest";
import { analyze } from "./analyze";
import type { PageData } from "./extractor";
import type { RuleContext } from "./types";

const good: PageData = {
  title: "راهنمای کامل آموزش سئو برای مبتدی‌ها",
  description: "در این راهنما یاد می‌گیرید سئوی سایت را از صفر شروع کنید و در نتایج گوگل دیده شوید. همین حالا بخوانید.",
  canonical: "https://example.com/seo",
  robots: null,
  lang: "fa",
  h1: ["آموزش سئو"],
  headings: [{ level: 1, text: "آموزش سئو" }, { level: 2, text: "مقدمه" }],
  wordCount: 800,
  firstParagraph: "سئو یعنی بهینه‌سازی سایت",
  images: { total: 3, withoutAlt: 0 },
  links: { internal: 5, external: 2 },
  openGraph: { "og:title": "x", "og:image": "y" },
  twitterCard: null,
  jsonLdCount: 1,
};
const ctx: RuleContext = { url: "https://example.com/seo", status: 200 };
const ids = (d: PageData, c: RuleContext = ctx) => analyze(d, c).issues.map((i) => i.id);

describe("analyze", () => {
  it("صفحه‌ی سالم امتیاز ۱۰۰ می‌گیرد", () => {
    expect(analyze(good, ctx).score).toBe(100);
  });
  it("نبود title بحرانی است", () => {
    const r = analyze({ ...good, title: null }, ctx);
    expect(r.issues.map((i) => i.id)).toContain("title-missing");
    expect(r.counts.critical).toBe(1);
  });
  it("noindex تشخیص داده می‌شود", () => {
    expect(ids({ ...good, robots: "noindex, follow" })).toContain("robots-noindex");
  });
  it("چند H1 و نبود H1", () => {
    expect(ids({ ...good, h1: [] })).toContain("h1-missing");
    expect(ids({ ...good, h1: ["a", "b"] })).toContain("h1-multiple");
  });
  it("پرش تیتر", () => {
    const h = [{ level: 1, text: "a" }, { level: 3, text: "b" }];
    expect(ids({ ...good, headings: h })).toContain("heading-skip");
  });
  it("صفحه‌ی رندرشده با JS هشدار می‌دهد و قواعد محتوایی را رد می‌کند", () => {
    const empty = { ...good, h1: [], headings: [], wordCount: 0, images: { total: 0, withoutAlt: 0 }, links: { internal: 0, external: 0 } };
    const r = analyze(empty, ctx);
    expect(r.jsRendered).toBe(true);
    expect(r.issues.map((i) => i.id)).toContain("js-rendered");
    expect(r.issues.map((i) => i.id)).not.toContain("h1-missing");
  });
  it("کلمه‌ی کلیدی غایب در title گزارش می‌شود", () => {
    expect(ids(good, { ...ctx, keyword: "دیجیتال مارکتینگ" })).toContain("keyword-title");
  });
  it("مرتب‌سازی بر اساس اولویت نزولی است", () => {
    const r = analyze({ ...good, title: null, description: null }, ctx);
    const p = r.issues.map((i) => i.priority);
    expect([...p].sort((a, b) => b - a)).toEqual(p);
  });
  it("HTTP ناامن بحرانی است", () => {
    expect(ids(good, { url: "http://example.com", status: 200 })).toContain("https");
  });
});