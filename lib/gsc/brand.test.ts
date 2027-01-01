import { describe, it, expect } from "vitest";
import { applyBrandFilter, isBranded, normalizeText, parseBrandTerms } from "./brand";
import type { GscData, GscRow, QueryPageRow } from "./types";

const row = (key: string, clicks = 10): GscRow => ({ key, clicks, impressions: 100, ctr: clicks / 100, position: 3 });

describe("normalizeText", () => {
  it("حروف عربی، نیم‌فاصله و فاصله‌ی اضافی", () => {
    expect(normalizeText("  کتاب‌ها  ك ي ")).toBe("کتاب ها ک ی");
  });
});

describe("parseBrandTerms", () => {
  it("جداکننده‌های مختلف، حذف تکراری و عبارت کوتاه", () => {
    expect(parseBrandTerms("وب‌یار، webyar, webyar\nx; ab")).toEqual(["وب یار", "webyar", "ab"]);
  });
  it("ورودی خالی", () => {
    expect(parseBrandTerms("  ,, ")).toEqual([]);
  });
});

describe("isBranded", () => {
  const terms = parseBrandTerms("وب‌یار");
  it("تفاوت نیم‌فاصله و فاصله اهمیتی ندارد", () => {
    expect(isBranded("سایت وب یار", terms)).toBe(true);
    expect(isBranded("سایت وب‌یار", terms)).toBe(true);
    expect(isBranded("سایت وبیار", terms)).toBe(true);
  });
  it("عبارت غیربرندی و بدون عبارت برند", () => {
    expect(isBranded("آموزش سئو", terms)).toBe(false);
    expect(isBranded("هر چیزی", [])).toBe(false);
  });
});

describe("applyBrandFilter", () => {
  const terms = parseBrandTerms("برند");
  const qp = (query: string): QueryPageRow => ({ query, page: "https://a.com/", clicks: 1, impressions: 10, ctr: 0.1, position: 2 });
  const data: GscData = {
    queries: [row("برند من", 90), row("سئو", 10)],
    prevQueries: [row("برند من"), row("سئو")],
    pages: [row("https://a.com/")],
    queryPage: [qp("برند من"), qp("سئو")],
  };

  it("بدون عبارت برند هیچ تغییری نمی‌کند", () => {
    const r = applyBrandFilter(data, [], true);
    expect(r.data).toBe(data);
    expect(r.stats).toBeNull();
  });
  it("با حذف، کوئری‌ها و کوئری×صفحه فیلتر می‌شوند ولی صفحات نه", () => {
    const r = applyBrandFilter(data, terms, true);
    expect(r.data.queries!.map((x) => x.key)).toEqual(["سئو"]);
    expect(r.data.prevQueries!.map((x) => x.key)).toEqual(["سئو"]);
    expect(r.data.queryPage!.map((x) => x.query)).toEqual(["سئو"]);
    expect(r.data.pages).toBe(data.pages);
  });
  it("آمار بدون حذف هم محاسبه می‌شود و داده دست‌نخورده می‌ماند", () => {
    const r = applyBrandFilter(data, terms, false);
    expect(r.data).toBe(data);
    expect(r.stats).toMatchObject({ brandedQueries: 1, totalQueries: 2, brandedClicks: 90, totalClicks: 100 });
  });
});