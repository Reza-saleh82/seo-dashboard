import { promises as fs } from "node:fs";
import path from "node:path";
import { addEntry, entriesForUrl, normalizeUrl, type HistoryEntry } from "./history-core";

// مسیر در لحظه‌ی استفاده خوانده می‌شود تا تست بتواند آن را عوض کند
const file = () => process.env.HISTORY_FILE ?? path.join(process.cwd(), "data", "history.json");

// صف: عملیات‌ها پشت‌سرهم اجرا می‌شوند
let chain: Promise<unknown> = Promise.resolve();
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.catch(() => {});
  return run;
}

async function readAll(): Promise<HistoryEntry[]> {
  const f = file();
  let raw: string;
  try {
    raw = await fs.readFile(/*turbopackIgnore: true*/ f, "utf-8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
  try {
    const data = JSON.parse(raw);
    if (Array.isArray(data)) return data as HistoryEntry[];
    throw new Error("not an array");
  } catch {
    // فایل خراب: کنار می‌گذاریم تا داده‌ی بعدی رویش ننویسد
    await fs.rename(/*turbopackIgnore: true*/ f, `${f}.corrupt-${Date.now()}`).catch(() => {});
    console.error("history file was corrupt; moved aside");
    return [];
  }
}

async function writeAll(list: HistoryEntry[]): Promise<void> {
  const f = file();
  await fs.mkdir(/*turbopackIgnore: true*/ path.dirname(f), { recursive: true });
  const tmp = `${f}.tmp`;
  await fs.writeFile(/*turbopackIgnore: true*/ tmp, JSON.stringify(list, null, 2), "utf-8");
  await fs.rename(/*turbopackIgnore: true*/ tmp, f);
}

export const appendHistory = (entry: HistoryEntry) =>
  locked(async () => writeAll(addEntry(await readAll(), entry)));

export const listHistory = (url?: string) =>
  locked(async () => {
    const all = await readAll();
    return url ? entriesForUrl(all, url) : all.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  });

export const deleteEntry = (id: string) =>
  locked(async () => writeAll((await readAll()).filter((e) => e.id !== id)));

export const deleteUrl = (url: string) =>
  locked(async () => {
    const key = normalizeUrl(url);
    await writeAll((await readAll()).filter((e) => e.url !== key));
  });

export const clearHistory = () => locked(async () => writeAll([]));