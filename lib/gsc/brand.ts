import type { GscData, GscRow } from "./types";

// «ي» و «ك» عربی به فارسی، نیم‌فاصله و فاصله‌ی اضافی یکسان می‌شوند
export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u200c\u200e\u200f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseBrandTerms(input: string): string[] {
  const terms = input
    .split(/[,،;؛\n]/)
    .map(normalizeText)
    .filter((t) => t.length >= 2);
  return [...new Set(terms)];
}

const compact = (s: string) => s.replace(/ /g, "");

export function isBranded(text: string, terms: string[]): boolean {
  if (!terms.length) return false;
  const q = normalizeText(text);
  const qc = compact(q);
  return terms.some((t) => q.includes(t) || (compact(t).length >= 3 && qc.includes(compact(t))));
}

export interface BrandStats {
  brandedQueries: number;
  totalQueries: number;
  brandedClicks: number;
  totalClicks: number;
  brandedImpressions: number;
  totalImpressions: number;
}

function statsOf(rows: GscRow[], terms: string[]): BrandStats {
  const s: BrandStats = {
    brandedQueries: 0, totalQueries: rows.length,
    brandedClicks: 0, totalClicks: 0, brandedImpressions: 0, totalImpressions: 0,
  };
  for (const r of rows) {
    s.totalClicks += r.clicks;
    s.totalImpressions += r.impressions;
    if (isBranded(r.key, terms)) {
      s.brandedQueries++;
      s.brandedClicks += r.clicks;
      s.brandedImpressions += r.impressions;
    }
  }
  return s;
}

// فایل «صفحات» تغییری نمی‌کند، چون کوئری‌ها در آن جدا نیستند
export function applyBrandFilter(
  data: GscData,
  terms: string[],
  exclude: boolean,
): { data: GscData; stats: BrandStats | null } {
  if (!terms.length) return { data, stats: null };

  const stats = data.queries ? statsOf(data.queries, terms) : null;
  if (!exclude) return { data, stats };

  const keep = (rows?: GscRow[]) => rows?.filter((r) => !isBranded(r.key, terms));
  return {
    stats,
    data: {
      ...data,
      queries: keep(data.queries),
      prevQueries: keep(data.prevQueries),
      queryPage: data.queryPage?.filter((r) => !isBranded(r.query, terms)),
    },
  };
}