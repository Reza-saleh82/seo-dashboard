"use client";
import { useState } from "react";
import type { Issue, Severity, Effort, Category } from "@/lib/types";

const SEV: Record<Severity, { label: string; cls: string }> = {
  critical: { label: "بحرانی", cls: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300" },
  important: { label: "مهم", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" },
  improvement: { label: "بهبود", cls: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300" },
};
const EFFORT: Record<Effort, string> = { low: "تلاش کم", medium: "تلاش متوسط", high: "تلاش زیاد" };
export const CATEGORY: Record<Category, string> = {
  meta: "متا", content: "محتوا", images: "تصاویر", links: "لینک‌ها",
  social: "شبکه‌های اجتماعی", structured: "داده‌ی ساختاریافته", keyword: "کلمه‌ی کلیدی", technical: "فنی",
};

export default function IssueCard({ issue, rank }: { issue: Issue & { priority: number }; rank: number }) {
  const [copied, setCopied] = useState(false);
  const sev = SEV[issue.severity];

  async function copy() {
    await navigator.clipboard.writeText(issue.suggestion);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-gray-900 px-2 py-0.5 font-bold text-white dark:bg-gray-100 dark:text-gray-900">
          #{rank}
        </span>
        <span className={`rounded-full px-2 py-0.5 font-medium ${sev.cls}`}>{sev.label}</span>
        <span className="text-gray-500">{CATEGORY[issue.category]}</span>
        <span className="text-gray-500">· {EFFORT[issue.effort]}</span>
        <span className="mr-auto text-gray-500">اولویت: {issue.priority}</span>
      </div>

      <h3 className="mt-3 font-semibold">{issue.message}</h3>

      <div className="mt-2 flex items-start justify-between gap-3 rounded-lg bg-green-50 p-3 text-sm dark:bg-green-950/40">
        <p><span className="font-medium">پیشنهاد: </span>{issue.suggestion}</p>
        <button onClick={copy} className="shrink-0 rounded border px-2 py-1 text-xs hover:bg-white dark:hover:bg-gray-800">
          {copied ? "کپی شد" : "کپی"}
        </button>
      </div>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-medium text-blue-700 dark:text-blue-400">چرا؟</summary>
        <p className="mt-2 leading-7 text-gray-700 dark:text-gray-300">{issue.why}</p>
        {issue.evidence && (
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs text-gray-600 dark:text-gray-400">
            {Object.entries(issue.evidence).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="font-medium">{k}:</dt>
                <dd dir="auto" className="break-words">{String(v ?? "—")}</dd>
              </div>
            ))}
          </dl>
        )}
      </details>
    </article>
  );
}