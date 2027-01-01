import { ChevronDown, Lightbulb, ShieldAlert, TriangleAlert } from "lucide-react";
import type { Issue, Severity } from "@/lib/types";
import CopyButton from "./CopyButton";
import { CATEGORY_LABEL, EFFORT_LABEL } from "@/lib/labels";


const SEV: Record<Severity, { label: string; Icon: typeof ShieldAlert; text: string; bg: string; bar: string }> = {
  critical: { label: "بحرانی", Icon: ShieldAlert, text: "text-danger-soft", bg: "bg-danger/15", bar: "border-s-danger" },
  important: { label: "مهم", Icon: TriangleAlert, text: "text-warning", bg: "bg-warning/15", bar: "border-s-warning" },
  improvement: { label: "بهبود", Icon: Lightbulb, text: "text-primary-soft", bg: "bg-primary/15", bar: "border-s-primary" },
};


export default function IssueCard({ issue, rank }: { issue: Issue & { priority: number }; rank: number }) {
  const sev = SEV[issue.severity];
  const Icon = sev.Icon;

  return (
    <article className={`surface border-s-4 p-4 ${sev.bar}`}>
      <div className="flex items-start gap-3">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${sev.bg} ${sev.text}`}>
          <Icon size={18} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <span className={`font-semibold ${sev.text}`}>{sev.label}</span>
            <span aria-hidden>·</span>
            <span>{CATEGORY_LABEL[issue.category]}</span>
            <span aria-hidden>·</span>
            <span>{EFFORT_LABEL[issue.effort]}</span>
            <span className="ms-auto rounded-md bg-bg px-2 py-0.5">
              #{rank} · اولویت {issue.priority}
            </span>
          </div>
          <h3 className="mt-1.5 text-[0.95rem] font-semibold leading-7">{issue.message}</h3>
        </div>
      </div>

      <div className="mt-3 flex items-start justify-between gap-3 rounded-xl border border-accent/25 bg-accent/10 p-3 text-sm leading-7">
        <p className="min-w-0">
          <span className="font-semibold text-accent-soft">پیشنهاد: </span>
          {issue.suggestion}
        </p>
        <CopyButton text={issue.suggestion} />
      </div>

      <details className="group mt-3 text-sm">
        <summary className="disclosure flex cursor-pointer items-center gap-1 font-medium text-primary-soft">
          چرا؟
          <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <p className="mt-2 leading-7 text-muted">{issue.why}</p>
        {issue.evidence && (
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg bg-bg p-3 text-xs text-muted">
            {Object.entries(issue.evidence).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="font-medium text-ink">{k}:</dt>
                <dd dir="auto" className="break-words">{String(v ?? "—")}</dd>
              </div>
            ))}
          </dl>
        )}
      </details>
    </article>
  );
}