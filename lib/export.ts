import type { AnalysisResult } from "./types";
import type { ActionItem } from "./gsc/types";
import { CATEGORY_LABEL, EFFORT_LABEL, SEVERITY_LABEL } from "./labels";
import { CAUSE_LABEL, KIND_BADGE } from "./gsc/labels";

type Cell = string | number | null | undefined;

// متنی که با این کاراکترها شروع شود در Excel به‌عنوان فرمول اجرا می‌شود
const guard = (s: string) => (/^[=+\-@\t\r]/.test(s) ? `'${s}` : s);

export function toCsv(headers: string[], rows: Cell[][]): string {
  const cell = (v: Cell) => {
    if (v === null || v === undefined) return "";
    let s = typeof v === "number" ? String(v) : guard(v);
    if (/[",\r\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  return [headers, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

export function evidenceText(e?: Record<string, string | number | null>): string {
  if (!e) return "";
  return Object.entries(e)
    .map(([k, v]) => `${k}: ${v ?? "—"}`)
    .join(" | ");
}

export function issuesToCsv(report: { url: string; analysis: AnalysisResult }): string {
  return toCsv(
    ["آدرس", "رتبه", "شدت", "دسته", "مشکل", "پیشنهاد", "دلیل", "تلاش اجرا", "اولویت", "شاهد"],
    report.analysis.issues.map((i, idx) => [
      report.url,
      idx + 1,
      SEVERITY_LABEL[i.severity],
      CATEGORY_LABEL[i.category],
      i.message,
      i.suggestion,
      i.why,
      EFFORT_LABEL[i.effort],
      i.priority,
      evidenceText(i.evidence),
    ]),
  );
}

export function actionsToCsv(actions: ActionItem[]): string {
  return toCsv(
    [
      "اولویت", "نوع", "هدف", "صفحه", "اقدام", "دلیل", "علت افت",
      "کلیک اضافه یا قابل بازیابی", "ارزش تخمینی (تومان)", "شاهد",
    ],
    actions.map((a) => [
      a.priority,
      KIND_BADGE[a.kind],
      a.target,
      a.page ?? "",
      a.action,
      a.reason,
      a.cause ? CAUSE_LABEL[a.cause] : "",
      a.extraClicks,
      a.value,
      evidenceText(a.evidence),
    ]),
  );
}

export function exportFileName(prefix: string, url?: string, now = new Date()): string {
  let host = "";
  try {
    host = url ? new URL(url).hostname.replace(/^www\./, "") : "";
  } catch {
    /* آدرس نامعتبر: بدون نام دامنه */
  }
  const safe = host.replace(/[^a-z0-9.-]/gi, "-");
  return [prefix, safe, now.toISOString().slice(0, 10)].filter(Boolean).join("-") + ".csv";
}