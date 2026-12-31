"use client";
import { useState } from "react";
import type { AnalysisResult, Severity } from "@/lib/types";
import ScoreRing from "./ScoreRing";
import IssueCard from "./IssueCard";
import SpeedPanel from "./SpeedPanel";
import AiPanel from "./AiPanel";
import HistoryPanel from "./HistoryPanel";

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


export default function Report({ report }: { report: ReportData }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useState<View>("issues");
  const { analysis } = report;

  const shown = analysis.issues.filter((i) => filter === "all" || i.severity === filter);

  const tabs: { key: Filter; label: string; n: number }[] = [
    { key: "all", label: "همه", n: analysis.issues.length },
    { key: "critical", label: "بحرانی", n: analysis.counts.critical },
    { key: "important", label: "مهم", n: analysis.counts.important },
    { key: "improvement", label: "بهبود", n: analysis.counts.improvement },
  ];

  return (
    <section className="mt-8 space-y-6">
      <div className="flex flex-col items-center gap-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:flex-row dark:border-gray-800 dark:bg-gray-900">
        <ScoreRing score={analysis.score} />
        <div className="min-w-0 flex-1 space-y-2 text-sm">
          <p dir="ltr" className="truncate text-left font-mono text-gray-600 dark:text-gray-400">{report.url}</p>
          <p className="text-gray-600 dark:text-gray-400">
            کد وضعیت {report.status} · دریافت در {report.fetchMs} میلی‌ثانیه
            {report.redirects.length > 0 && ` · ${report.redirects.length} ریدایرکت`}
          </p>
          <div className="flex gap-4 pt-1">
            <span className="text-red-600">{analysis.counts.critical} بحرانی</span>
            <span className="text-amber-600">{analysis.counts.important} مهم</span>
            <span className="text-blue-600">{analysis.counts.improvement} بهبود</span>
          </div>
        </div>
      </div>

      <div role="tablist" className="flex gap-1 border-b border-gray-200 dark:border-gray-800">
        {([["issues", "مشکلات و اولویت‌ها"], ["speed", "سرعت صفحه"], ["ai", "پیشنهاد هوشمند"], ["history", "تاریخچه"]] as const).map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={view === k}
            onClick={() => setView(k)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${
              view === k ? "border-gray-900 dark:border-gray-100" : "border-transparent text-gray-500"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div hidden={view !== "issues"} className="space-y-6">
        {analysis.jsRendered && (
          <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm leading-7 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            <strong>تحلیل ناقص:</strong> محتوای این صفحه با جاوااسکریپت ساخته می‌شود و در HTML اولیه نیست.
            فقط بررسی‌های متا و فنی انجام شد.
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setFilter(t.key)}
              className={`rounded-full border px-3 py-1 text-sm ${
                filter === t.key
                  ? "border-gray-900 bg-gray-900 text-white dark:border-gray-100 dark:bg-gray-100 dark:text-gray-900"
                  : "border-gray-300 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
              }`}
            >
              {t.label} ({t.n})
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {shown.length === 0 ? (
            <p className="rounded-lg border border-dashed p-8 text-center text-gray-500">موردی برای نمایش نیست 🎉</p>
          ) : (
            shown.map((issue, i) => <IssueCard key={issue.id} issue={issue} rank={i + 1} />)
          )}
        </div>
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
    </section>
  );
}