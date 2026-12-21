import { describe, it, expect } from "vitest";
import { parseRobots } from "./sitechecks";
import { siteRules } from "./rules/site";

describe("parseRobots", () => {
  it("Disallow: / برای همه را تشخیص می‌دهد", () => {
    expect(parseRobots("User-agent: *\nDisallow: /").blocksAll).toBe(true);
  });
  it("مسدودسازی یک مسیر خاص را کل سایت حساب نمی‌کند", () => {
    expect(parseRobots("User-agent: *\nDisallow: /admin").blocksAll).toBe(false);
  });
  it("مسدودسازی ربات دیگر مهم نیست", () => {
    expect(parseRobots("User-agent: BadBot\nDisallow: /").blocksAll).toBe(false);
  });
  it("چند User-agent پشت‌سرهم و sitemap", () => {
    const r = parseRobots("User-agent: Googlebot\nUser-agent: *\nDisallow: /\nSitemap: https://a.com/sitemap.xml");
    expect(r.blocksAll).toBe(true);
    expect(r.sitemaps).toEqual(["https://a.com/sitemap.xml"]);
  });
});

describe("siteRules", () => {
  const ok = { robots: { found: true, blocksAll: false, sitemaps: [] }, sitemap: { found: true }, links: { checked: 5, broken: [] } };
  it("سایت سالم مشکلی ندارد", () => expect(siteRules(ok)).toEqual([]));
  it("لینک شکسته گزارش می‌شود", () => {
    const r = siteRules({ ...ok, links: { checked: 5, broken: [{ url: "https://a.com/x", status: 404 }] } });
    expect(r.map((i) => i.id)).toContain("broken-links");
  });
  it("مسدودسازی کل سایت بحرانی است", () => {
    const r = siteRules({ ...ok, robots: { found: true, blocksAll: true, sitemaps: [] } });
    expect(r[0].severity).toBe("critical");
  });
});