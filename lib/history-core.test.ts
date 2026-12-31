import { describe, it, expect } from "vitest";
import { addEntry, compareEntries, entriesForUrl, normalizeUrl, MAX_ENTRIES, type HistoryEntry } from "./history-core";

const mk = (over: Partial<HistoryEntry> = {}): HistoryEntry => ({
  id: Math.random().toString(36),
  url: "https://a.com/x",
  at: "2026-12-01T10:00:00.000Z",
  score: 50,
  counts: { critical: 0, important: 0, improvement: 0 },
  jsRendered: false,
  issues: [],
  ...over,
});
const issue = (id: string) => ({ id, severity: "important" as const, message: id });

describe("normalizeUrl", () => {
  it("hash و اسلش انتهایی را حذف می‌کند", () => {
    expect(normalizeUrl("https://a.com/x/#top")).toBe("https://a.com/x");
  });
  it("ریشه‌ی سایت اسلش دارد", () => {
    expect(normalizeUrl("https://a.com")).toBe("https://a.com/");
  });
  it("query حفظ می‌شود", () => {
    expect(normalizeUrl("https://a.com/x?p=1")).toBe("https://a.com/x?p=1");
  });
});

describe("addEntry", () => {
  it("تحلیل تکراری در ۳۰ ثانیه رکورد قبلی را عوض می‌کند", () => {
    const a = mk({ at: "2026-12-01T10:00:00.000Z", score: 40 });
    const b = mk({ at: "2026-12-01T10:00:10.000Z", score: 45 });
    const r = addEntry([a], b);
    expect(r).toHaveLength(1);
    expect(r[0].score).toBe(45);
  });
  it("بعد از ۳۰ ثانیه رکورد جدید اضافه می‌شود", () => {
    const a = mk({ at: "2026-12-01T10:00:00.000Z" });
    const b = mk({ at: "2026-12-01T10:05:00.000Z" });
    expect(addEntry([a], b)).toHaveLength(2);
  });
  it("آدرس دیگر هیچ‌وقت جایگزین نمی‌شود", () => {
    const a = mk({ url: "https://b.com/", at: "2026-12-01T10:00:00.000Z" });
    const b = mk({ at: "2026-12-01T10:00:05.000Z" });
    expect(addEntry([a], b)).toHaveLength(2);
  });
  it("از سقف رکوردها بیشتر نمی‌شود و قدیمی‌ها حذف می‌شوند", () => {
    let list: HistoryEntry[] = [];
    for (let i = 0; i < MAX_ENTRIES + 5; i++) {
      list = addEntry(list, mk({ url: `https://a.com/${i}`, at: new Date(2026, 0, 1, 0, i).toISOString() }));
    }
    expect(list).toHaveLength(MAX_ENTRIES);
    expect(list[0].url).toBe("https://a.com/5");
  });
});

describe("entriesForUrl", () => {
  it("فقط همان آدرس و به ترتیب زمان برمی‌گرداند", () => {
    const list = [
      mk({ id: "2", at: "2026-12-02T00:00:00.000Z" }),
      mk({ id: "x", url: "https://other.com/" }),
      mk({ id: "1", at: "2026-12-01T00:00:00.000Z" }),
    ];
    expect(entriesForUrl(list, "https://a.com/x/").map((e) => e.id)).toEqual(["1", "2"]);
  });
});

describe("compareEntries", () => {
  it("مشکل حل‌شده و جدید را جدا می‌کند", () => {
    const prev = mk({ score: 40, issues: [issue("a"), issue("b")] });
    const curr = mk({ score: 52, issues: [issue("b"), issue("c")] });
    const r = compareEntries(prev, curr);
    expect(r.scoreDelta).toBe(12);
    expect(r.resolved.map((i) => i.id)).toEqual(["a"]);
    expect(r.added.map((i) => i.id)).toEqual(["c"]);
    expect(r.comparable).toBe(true);
  });
  it("تفاوت کلمه‌ی کلیدی یا رندر یعنی غیرقابل‌مقایسه", () => {
    expect(compareEntries(mk({ keyword: "x" }), mk({ keyword: "y" })).comparable).toBe(false);
    expect(compareEntries(mk({ jsRendered: true }), mk({ jsRendered: false })).comparable).toBe(false);
  });
});