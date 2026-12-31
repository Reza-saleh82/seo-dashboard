import type { AnalysisResult, Severity } from "./types";

export interface HistoryIssue {
  id: string;
  severity: Severity;
  message: string;
}

export interface HistoryEntry {
  id: string;
  url: string;
  at: string; // ISO
  score: number;
  counts: Record<Severity, number>;
  jsRendered: boolean;
  keyword?: string;
  issues: HistoryIssue[];
}

export interface Comparison {
  scoreDelta: number;
  resolved: HistoryIssue[];
  added: HistoryIssue[];
  comparable: boolean;
}

export const MAX_ENTRIES = 300;
export const DEDUPE_MS = 30_000;

export function normalizeUrl(raw: string): string {
  try {
    const u = new URL(raw);
    u.hash = "";
    const s = u.toString();
    return u.pathname !== "/" && s.endsWith("/") ? s.slice(0, -1) : s;
  } catch {
    return raw;
  }
}

export function makeEntry(
  url: string,
  analysis: AnalysisResult,
  keyword: string | undefined,
  at: string,
): HistoryEntry {
  return {
    id: globalThis.crypto.randomUUID(),
    url: normalizeUrl(url),
    at,
    score: analysis.score,
    counts: analysis.counts,
    jsRendered: analysis.jsRendered,
    keyword: keyword?.trim() || undefined,
    issues: analysis.issues.map((i) => ({ id: i.id, severity: i.severity, message: i.message })),
  };
}

// لیست از قدیمی به جدید مرتب است
export function addEntry(list: HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  const out = [...list];
  for (let i = out.length - 1; i >= 0; i--) {
    if (out[i].url !== entry.url) continue;
    // تحلیل تکراری در فاصله‌ی کم: رکورد قبلی با جدید عوض می‌شود
    if (Date.parse(entry.at) - Date.parse(out[i].at) < DEDUPE_MS) out.splice(i, 1);
    break;
  }
  out.push(entry);
  return out.length > MAX_ENTRIES ? out.slice(out.length - MAX_ENTRIES) : out;
}

export function entriesForUrl(list: HistoryEntry[], url: string): HistoryEntry[] {
  const key = normalizeUrl(url);
  return list.filter((e) => e.url === key).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

export function compareEntries(prev: HistoryEntry, curr: HistoryEntry): Comparison {
  const p = new Set(prev.issues.map((i) => i.id));
  const c = new Set(curr.issues.map((i) => i.id));
  return {
    scoreDelta: curr.score - prev.score,
    resolved: prev.issues.filter((i) => !c.has(i.id)),
    added: curr.issues.filter((i) => !p.has(i.id)),
    // اگر کلمه‌ی کلیدی یا نوع رندر فرق کند، مقایسه‌ی دقیق نیست
    comparable: prev.jsRendered === curr.jsRendered && (prev.keyword ?? "") === (curr.keyword ?? ""),
  };
}