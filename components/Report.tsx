"use client";
import { useState } from "react";
import { CircleCheck, Download, Gauge, History, Lightbulb, ListChecks, Printer, ShieldAlert, Sparkles, TriangleAlert } from "lucide-react";
import type { AnalysisResult, Severity } from "@/lib/types";
import ScoreRing from "./ScoreRing";
import IssueCard from "./IssueCard";
import SpeedPanel from "./SpeedPanel";
import AiPanel from "./AiPanel";
import HistoryPanel from "./HistoryPanel";
import { issuesToCsv, exportFileName } from "@/lib/export";
import { downloadText } from "@/lib/download";

export interface ReportData {
  url: string;
  status: number;
  fetchMs: number;
  redirects: string[];
  analysis: AnalysisResult;
  keyword?: string;
  analyzedAt?: string;
}

type Filter = "all" | Severity;
type View = "issues" | "speed" | "ai" | "history";

const VIEWS: { key: View; label: string; Icon: typeof ListChecks }[] = [
  { key: "issues", label: "مشکلات و اولویت‌ها", Icon: ListChecks },
  { key: "speed", label: "سرعت صفحه", Icon: Gauge },
  { key: "ai", label: "پیشنهاد هوشمند", Icon: Sparkles },
  { key: "history", label: "تاریخچه", Icon: History },
];

export default function Report({ report }: { report: ReportData }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useState<View>("issues");
  const { analysis } = report;
  function exportCsv() {
  downloadText(exportFileName("seo-report", report.url), issuesToCsv(report));
}

  const shown = analysis.issues.filter((i) => filter === "all" || i.severity === filter);
  const filters: { key: Filter; label: string; n: number }[] = [
    { key: "all", label: "همه", n: analysis.issues.length },
    { key: "critical", label: "بحرانی", n: analysis.counts.critical },
    { key: "important", label: "مهم", n: analysis.counts.important },
    { key: "improvement", label: "بهبود", n: analysis.counts.improvement },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* خلاصه‌ی ثابت */}
      <div className="flex shrink-0 items-center gap-4 border-b border-line p-4 sm:gap-6 sm:p-5">
        <ScoreRing score={analysis.score} className="h-20 w-20 sm:h-28 sm:w-28" />
        <div className="min-w-0 flex-1 space-y-2">
          <p dir="ltr" title={report.url} className="truncate text-left font-mono text-xs text-muted sm:text-sm">
            {report.url}
          </p>
          <p className="text-xs text-muted">
            کد وضعیت {report.status} · {report.fetchMs} میلی‌ثانیه
            {report.redirects.length > 0 && ` · ${report.redirects.length} ریدایرکت`}
          </p>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-danger/15 px-2.5 py-1 text-xs font-medium text-danger-soft">
              <ShieldAlert size={13} aria-hidden /> {analysis.counts.critical} بحرانی
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2.5 py-1 text-xs font-medium text-warning">
              <TriangleAlert size={13} aria-hidden /> {analysis.counts.important} مهم
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-medium text-primary-soft">
              <Lightbulb size={13} aria-hidden /> {analysis.counts.improvement} بهبود
            </span>
            <div className="flex flex-wrap gap-2 pt-1">
  <button onClick={exportCsv} className="icon-btn">
    <Download size={14} aria-hidden /> دانلود CSV
  </button>
  <button onClick={() => window.print()} className="icon-btn">
    <Printer size={14} aria-hidden /> چاپ / PDF
  </button>
</div>
          </div>
        </div>
      </div>
      
      {/* تب‌ها: روی موبایل اسکرول افقی */}
      <div role="tablist" className="scroll-thin flex shrink-0 gap-1 overflow-x-auto border-b border-line px-2">
        {VIEWS.map(({ key, label, Icon }) => (
          <button
            key={key}
            role="tab"
            aria-selected={view === key}
            onClick={() => setView(key)}
            className={`-mb-px inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition-colors ${
              view === key ? "border-primary text-ink" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            <Icon size={16} aria-hidden />
            {label}
          </button>
        ))}
      </div>

      {/* ناحیه‌ی اسکرول */}
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
        <div hidden={view !== "issues"} className="space-y-4">
          {analysis.jsRendered && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm leading-7 text-warning"
            >
              <TriangleAlert size={18} className="mt-1 shrink-0" aria-hidden />
              <p>
                <strong>تحلیل ناقص:</strong> محتوای این صفحه با جاوااسکریپت ساخته می‌شود و در HTML اولیه نیست. فقط
                بررسی‌های متا و فنی انجام شد.
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {filters.map((f) => (
              <button key={f.key} aria-pressed={filter === f.key} onClick={() => setFilter(f.key)} className="chip">
                {f.label} ({f.n})
              </button>
            ))}
          </div>

          {shown.length === 0 ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-line p-8 text-sm text-muted">
              <CircleCheck size={18} className="text-success" aria-hidden />
              موردی برای نمایش نیست
            </div>
          ) : (
            <div className="space-y-3">
              {shown.map((issue, i) => (
                <IssueCard key={issue.id} issue={issue} rank={i + 1} />
              ))}
            </div>
          )}
        </div>

        <div hidden={view !== "speed"}>
          <SpeedPanel key={report.url} url={report.url} />
        </div>
        <div hidden={view !== "ai"}>
          <AiPanel key={`${report.url}|${report.keyword ?? ""}`} url={report.url} keyword={report.keyword} />
        </div>
        <div hidden={view !== "history"}>
          <HistoryPanel key={`${report.url}|${report.analyzedAt ?? ""}`} url={report.url} />
        </div>
      </div>
    </div>
  );
}