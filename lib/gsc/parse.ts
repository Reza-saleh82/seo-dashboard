import { parseCsv } from "./csv";
import { GscParseError, type GscRow, type Parsed, type QueryPageRow } from "./types";

const norm = (s: string) => s.replace(/[\u200c\u200e\u200f]/g, "").replace(/\s+/g, "").toLowerCase();

const HEAD = {
  clicks: ["clicks", "کلیک", "کلیکها"],
  impressions: ["impressions", "نمایش", "نمایشها", "ایمپرشن"],
  ctr: ["ctr", "نرخکلیک"],
  position: ["position", "averageposition", "موقعیت", "میانگینموقعیت"],
  query: ["topqueries", "queries", "query", "کوئری", "کوئریها", "برترینکوئریها", "عبارتجستجو", "پرسوجو"],
  page: ["toppages", "pages", "page", "صفحه", "صفحات", "برترینصفحهها", "برترینصفحات"],
};

export function toNumber(raw: string): number {
  let s = raw
    .trim()
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/٫/g, ".")
    .replace(/٬/g, ",")
    .replace(/%/g, "")
    .replace(/\s/g, "");
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
  else s = s.replace(",", ".");
  const n = Number(s);
  return s !== "" && Number.isFinite(n) ? n : NaN;
}

export function toCtr(raw: string): number {
  const n = toNumber(raw);
  if (Number.isNaN(n)) return NaN;
  return raw.includes("%") || n > 1 ? n / 100 : n;
}

export function parseGscCsv(text: string): Parsed {
  const table = parseCsv(text);
  if (table.length < 2) throw new GscParseError("فایل خالی است یا ردیف داده ندارد.");

  const headers = table[0].map(norm);
  const find = (syn: string[]) => headers.findIndex((h) => syn.includes(h));
  const iClicks = find(HEAD.clicks);
  const iImpr = find(HEAD.impressions);
  const iCtr = find(HEAD.ctr);
  const iPos = find(HEAD.position);

  if ([iClicks, iImpr, iCtr, iPos].some((i) => i < 0)) {
    throw new GscParseError(
      `ستون‌های کلیک، نمایش، CTR و موقعیت پیدا نشد. ستون‌های این فایل: ${table[0].join(" | ")}`,
    );
  }

  const iQuery = find(HEAD.query);
  const iPage = find(HEAD.page);
  if (iQuery < 0 && iPage < 0) {
    throw new GscParseError("ستون کوئری یا صفحه پیدا نشد. فایل‌های Dates، Countries و Devices پشتیبانی نمی‌شوند.");
  }

  const metrics = (r: string[]) => ({
    clicks: toNumber(r[iClicks] ?? ""),
    impressions: toNumber(r[iImpr] ?? ""),
    ctr: toCtr(r[iCtr] ?? ""),
    position: toNumber(r[iPos] ?? ""),
  });
  const valid = (m: ReturnType<typeof metrics>) => Object.values(m).every((v) => Number.isFinite(v));

  const body = table.slice(1);

  if (iQuery >= 0 && iPage >= 0) {
    const rows: QueryPageRow[] = [];
    for (const r of body) {
      const m = metrics(r);
      if (valid(m) && r[iQuery] && r[iPage]) rows.push({ query: r[iQuery].trim(), page: r[iPage].trim(), ...m });
    }
    if (!rows.length) throw new GscParseError("هیچ ردیف معتبری در فایل پیدا نشد.");
    return { kind: "query-page", rows };
  }

  const col = iQuery >= 0 ? iQuery : iPage;
  const rows: GscRow[] = [];
  for (const r of body) {
    const m = metrics(r);
    if (valid(m) && r[col]) rows.push({ key: r[col].trim(), ...m });
  }
  if (!rows.length) throw new GscParseError("هیچ ردیف معتبری در فایل پیدا نشد.");
  return { kind: iQuery >= 0 ? "queries" : "pages", rows };
}