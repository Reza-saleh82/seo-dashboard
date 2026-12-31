import { describe, it, expect, beforeEach } from "vitest";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { appendHistory, listHistory, deleteEntry, deleteUrl, clearHistory } from "./history-store";
import type { HistoryEntry } from "./history-core";

const mk = (url: string, at: string, score: number, id = `${url}-${at}`): HistoryEntry => ({
  id, url, at, score,
  counts: { critical: 0, important: 0, improvement: 0 },
  jsRendered: false,
  issues: [],
});

let dir: string;
beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "seo-hist-"));
  process.env.HISTORY_FILE = path.join(dir, "h.json");
});

describe("history-store", () => {
  it("ذخیره و خواندن با فیلتر آدرس", async () => {
    await appendHistory(mk("https://a.com/", "2026-12-01T10:00:00.000Z", 40));
    await appendHistory(mk("https://a.com/", "2026-12-02T10:00:00.000Z", 55));
    await appendHistory(mk("https://b.com/", "2026-12-02T11:00:00.000Z", 70));
    expect((await listHistory("https://a.com")).map((e) => e.score)).toEqual([40, 55]);
    expect(await listHistory()).toHaveLength(3);
  });

  it("حذف یک رکورد، یک آدرس و کل تاریخچه", async () => {
    await appendHistory(mk("https://a.com/", "2026-12-01T10:00:00.000Z", 40, "one"));
    await appendHistory(mk("https://a.com/", "2026-12-02T10:00:00.000Z", 55, "two"));
    await appendHistory(mk("https://b.com/", "2026-12-02T11:00:00.000Z", 70, "three"));
    await deleteEntry("one");
    expect((await listHistory("https://a.com/")).map((e) => e.id)).toEqual(["two"]);
    await deleteUrl("https://a.com/");
    expect((await listHistory()).map((e) => e.id)).toEqual(["three"]);
    await clearHistory();
    expect(await listHistory()).toEqual([]);
  });

  it("درخواست‌های هم‌زمان چیزی را گم نمی‌کنند", async () => {
    await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        appendHistory(mk(`https://site${i}.com/`, "2026-12-01T10:00:00.000Z", i)),
      ),
    );
    expect(await listHistory()).toHaveLength(10);
  });

  it("فایل خراب کنار گذاشته می‌شود و برنامه ادامه می‌دهد", async () => {
    await fs.writeFile(process.env.HISTORY_FILE!, "{bad json", "utf-8");
    expect(await listHistory()).toEqual([]);
    const files = await fs.readdir(dir);
    expect(files.some((f) => f.includes("corrupt"))).toBe(true);
    await appendHistory(mk("https://a.com/", "2026-12-01T10:00:00.000Z", 40));
    expect(await listHistory()).toHaveLength(1);
  });
});