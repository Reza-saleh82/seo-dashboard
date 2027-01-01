import { describe, it, expect } from "vitest";
import { actionsToCsv, exportFileName, issuesToCsv, toCsv } from "./export";
import { parseCsv } from "./gsc/csv";
import type { AnalysisResult, Issue } from "./types";
import type { ActionItem } from "./gsc/types";

describe("toCsv", () => {
  it("ویرگول، کوتیشن و خط جدید را درست escape می‌کند و رفت‌وبرگشت سالم است", () => {
    const rows = [["الف, ب", 'گفت "سلام"', "خط۱\nخط۲"]];
    const text = toCsv(["a", "b", "c"], rows);
    expect(parseCsv(text)).toEqual([["a", "b", "c"], ["الف, ب", 'گفت "سلام"', "خط۱\nخط۲"]]);
  });

  it("خطوط با CRLF جدا می‌شوند", () => {
    expect(toCsv(["a"], [["1"], ["2"]])).toBe("a\r\n1\r\n2");
  });

  it("متنی که شبیه فرمول است بی‌اثر می‌شود", () => {
    for (const bad of ["=HYPERLINK(\"x\")", "+1+1", "-2+3", "@SUM(A1)"]) {
      expect(toCsv(["h"], [[bad]]).split("\r\n")[1].replace(/^"|"$/g, "")).toMatch(/^'/);
    }
  });

  it("عدد منفی واقعی دست نمی‌خورد", () => {
    expect(toCsv(["h"], [[-5]])).toBe("h\r\n-5");
  });

  it("مقدار خالی به سلول خالی تبدیل می‌شود", () => {
    expect(toCsv(["a", "b"], [[null, undefined]])).toBe("a,b\r\n,");
  });
});

const issue = (over: Partial<Issue & { priority: number }> = {}): Issue & { priority: number } => ({
  id: "x", category: "meta", severity: "critical", effort: "low", impact: 5,
  message: "مشکل, با ویرگول", why: "چرا", suggestion: "=cmd()", priority: 15,
  evidence: { length: 18, title: "راهنما" },
  ...over,
});
const analysis = (issues: (Issue & { priority: number })[]): AnalysisResult => ({
  score: 50, jsRendered: false, counts: { critical: 1, important: 0, improvement: 0 }, issues,
});

describe("issuesToCsv", () => {
  const rows = parseCsv(issuesToCsv({ url: "https://example.com/a", analysis: analysis([issue(), issue({ id: "y", severity: "important", priority: 8 })]) }));

  it("یک ردیف هدر و یک ردیف به‌ازای هر مشکل", () => {
    expect(rows).toHaveLength(3);
    expect(rows[0][1]).toBe("رتبه");
  });
  it("برچسب‌های فارسی و رتبه", () => {
    expect(rows[1].slice(0, 5)).toEqual(["https://example.com/a", "1", "بحرانی", "متا", "مشکل, با ویرگول"]);
    expect(rows[2][1]).toBe("2");
    expect(rows[2][2]).toBe("مهم");
  });
  it("پیشنهاد شبیه فرمول بی‌اثر می‌شود و شاهد خلاصه می‌شود", () => {
    expect(rows[1][5]).toBe("'=cmd()");
    expect(rows[1][9]).toBe("length: 18 | title: راهنما");
  });
});

describe("actionsToCsv", () => {
  const a: ActionItem = {
    id: "decline:/p", kind: "decline", target: "https://e.com/p", targetType: "page", cause: "rank",
    action: "اقدام", reason: "دلیل", effort: "medium", extraClicks: 120, value: 120000,
    evidence: { "کلیک قبلی": 200 }, priority: 100,
  };
  it("نوع و علت را با برچسب فارسی می‌نویسد", () => {
    const rows = parseCsv(actionsToCsv([a]));
    expect(rows[1][0]).toBe("100");
    expect(rows[1][1]).toBe("افت");
    expect(rows[1][6]).toBe("افت رتبه");
    expect(rows[1][7]).toBe("120");
    expect(rows[1][9]).toBe("کلیک قبلی: 200");
  });
  it("برای فرصت، ستون علت خالی است", () => {
    const rows = parseCsv(actionsToCsv([{ ...a, kind: "opportunity-rank", cause: undefined }]));
    expect(rows[1][6]).toBe("");
  });
});

describe("exportFileName", () => {
  const now = new Date("2026-12-31T10:00:00Z");
  it("نام دامنه بدون www و تاریخ", () => {
    expect(exportFileName("seo-report", "https://www.example.com/x", now)).toBe("seo-report-example.com-2026-12-31.csv");
  });
  it("بدون آدرس فقط پیشوند و تاریخ", () => {
    expect(exportFileName("gsc-actions", undefined, now)).toBe("gsc-actions-2026-12-31.csv");
  });
  it("آدرس نامعتبر خطا نمی‌دهد", () => {
    expect(exportFileName("x", "not a url", now)).toBe("x-2026-12-31.csv");
  });
});