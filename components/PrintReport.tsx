import type { ReportData } from "./Report";
import type { Severity } from "@/lib/types";
import { CATEGORY_LABEL, EFFORT_LABEL, SEVERITY_LABEL } from "@/lib/labels";
import { evidenceText } from "@/lib/export";

const SEV_TEXT: Record<Severity, string> = {
  critical: "text-red-700",
  important: "text-amber-700",
  improvement: "text-blue-700",
};

// فقط موقع چاپ دیده می‌شود؛ رنگ‌ها عمداً ثابت و تیره روی سفید هستند
export default function PrintReport({ report }: { report: ReportData }) {
  const { analysis } = report;
  const date = report.analyzedAt
    ? new Date(report.analyzedAt).toLocaleString("fa-IR", { dateStyle: "long", timeStyle: "short" })
    : "";

  return (
    <article dir="rtl" className="hidden bg-white text-[11pt] leading-7 text-neutral-900 print:block">
      <header className="mb-4 border-b-2 border-neutral-800 pb-3">
        <h1 className="text-[18pt] font-bold">گزارش تحلیل سئو</h1>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 text-[10pt]">
          <dt className="font-semibold">آدرس:</dt>
          <dd dir="ltr" className="break-all text-left">{report.url}</dd>
          {report.keyword && (
            <>
              <dt className="font-semibold">کلمه‌ی کلیدی:</dt>
              <dd>{report.keyword}</dd>
            </>
          )}
          {date && (
            <>
              <dt className="font-semibold">تاریخ تحلیل:</dt>
              <dd>{date}</dd>
            </>
          )}
          <dt className="font-semibold">امتیاز:</dt>
          <dd>
            {analysis.score} از ۱۰۰ · {analysis.counts.critical} بحرانی · {analysis.counts.important} مهم ·{" "}
            {analysis.counts.improvement} بهبود
          </dd>
        </dl>
      </header>

      {analysis.jsRendered && (
        <p className="mb-3 border border-amber-600 p-2 text-[10pt]">
          <strong>تحلیل ناقص:</strong> محتوای این صفحه با جاوااسکریپت ساخته می‌شود و در HTML اولیه نیست. فقط
          بررسی‌های متا و فنی انجام شد.
        </p>
      )}

      <ol className="list-none p-0">
        {analysis.issues.map((i, idx) => (
          <li key={i.id} className="break-inside-avoid border-b border-neutral-300 py-3">
            <p className="font-semibold">
              {idx + 1}. <span className={SEV_TEXT[i.severity]}>[{SEVERITY_LABEL[i.severity]}]</span> {i.message}
            </p>
            <p className="text-[9.5pt] text-neutral-600">
              {CATEGORY_LABEL[i.category]} · {EFFORT_LABEL[i.effort]} · اولویت {i.priority}
            </p>
            <p>
              <strong>پیشنهاد: </strong>
              {i.suggestion}
            </p>
            <p className="text-[10pt] text-neutral-700">
              <strong>چرا؟ </strong>
              {i.why}
            </p>
            {i.evidence && (
              <p dir="auto" className="text-[9pt] text-neutral-600">
                {evidenceText(i.evidence)}
              </p>
            )}
          </li>
        ))}
      </ol>

      <footer className="mt-4 text-[9pt] text-neutral-500">
        تولیدشده با داشبورد تحلیل سئو. پیشنهادها را قبل از اعمال بررسی کنید.
      </footer>
    </article>
  );
}