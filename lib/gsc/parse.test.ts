import { describe, it, expect } from "vitest";
import { parseCsv } from "./csv";
import { parseGscCsv, toCtr, toNumber } from "./parse";

describe("parseCsv", () => {
  it("کوتیشن، ویرگول داخل مقدار و کوتیشن دوتایی", () => {
    expect(parseCsv('a,b\n"x, y","he said ""hi"""\n')).toEqual([["a", "b"], ["x, y", 'he said "hi"']]);
  });
  it("BOM و CRLF", () => {
    expect(parseCsv("\uFEFFa,b\r\n1,2\r\n")).toEqual([["a", "b"], ["1", "2"]]);
  });
  it("جداکننده‌ی نقطه‌ویرگول", () => {
    expect(parseCsv("a;b\n1;2")).toEqual([["a", "b"], ["1", "2"]]);
  });
});

describe("اعداد", () => {
  it("toNumber", () => {
    expect(toNumber("1,234")).toBe(1234);
    expect(toNumber("12,5")).toBe(12.5);
    expect(toNumber("۱۲۳")).toBe(123);
    expect(toNumber("abc")).toBeNaN();
  });
  it("toCtr درصد و کسر را درست تشخیص می‌دهد", () => {
    expect(toCtr("2.5%")).toBeCloseTo(0.025);
    expect(toCtr("0.025")).toBeCloseTo(0.025);
    expect(toCtr("2.5")).toBeCloseTo(0.025);
  });
});

describe("parseGscCsv", () => {
  it("فایل کوئری‌ها", () => {
    const r = parseGscCsv("Top queries,Clicks,Impressions,CTR,Position\nسئو,10,200,5%,4.2\n");
    expect(r.kind).toBe("queries");
    expect(r.rows[0]).toMatchObject({ key: "سئو", clicks: 10, impressions: 200, position: 4.2 });
  });
  it("فایل صفحات", () => {
    expect(parseGscCsv("Top pages,Clicks,Impressions,CTR,Position\nhttps://a.com/,1,10,10%,3\n").kind).toBe("pages");
  });
  it("فایل کوئری × صفحه", () => {
    const r = parseGscCsv("Query,Page,Clicks,Impressions,CTR,Position\nx,https://a.com/,1,10,10%,3\n");
    expect(r.kind).toBe("query-page");
  });
  it("هدرهای فارسی", () => {
    const r = parseGscCsv("کوئری,کلیک‌ها,نمایش‌ها,CTR,موقعیت\nسئو,10,200,5%,4.2\n");
    expect(r.kind).toBe("queries");
  });
  it("فایل Dates رد می‌شود", () => {
    expect(() => parseGscCsv("Date,Clicks,Impressions,CTR,Position\n2026-01-01,1,10,10%,3\n")).toThrow();
  });
  it("ستون ناقص رد می‌شود و ستون‌ها را در پیام نشان می‌دهد", () => {
    expect(() => parseGscCsv("Top queries,Clicks\nx,1\n")).toThrow(/Top queries/);
  });
  it("ردیف‌های خراب نادیده گرفته می‌شوند", () => {
    const r = parseGscCsv("Top queries,Clicks,Impressions,CTR,Position\nok,1,10,10%,3\nbad,x,y,z,w\n");
    expect(r.rows).toHaveLength(1);
  });
});