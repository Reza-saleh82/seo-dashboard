"use client";
import { useState } from "react";
import { CircleAlert, Info, LoaderCircle, Sparkles } from "lucide-react";
import CopyButton from "./CopyButton";
import type { Suggestion } from "@/lib/ai/types";

function Counter({ text, min, max }: { text: string; min: number; max: number }) {
  const n = [...text].length;
  const ok = n >= min && n <= max;
  return (
    <span className={`text-xs ${ok ? "text-success" : "text-warning"}`}>
      {n} کاراکتر{ok ? " ✓" : ` (هدف ${min} تا ${max})`}
    </span>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="surface p-4">
      <h3 className="mb-3 font-semibold">{title}</h3>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

export default function AiPanel({ url, keyword }: { url: string; keyword?: string }) {
  const [data, setData] = useState<Suggestion | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, keyword }),
      });
      const json = await res.json();
      if (!res.ok) setError(json.error ?? "خطای نامشخص");
      else setData(json);
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={run} disabled={loading} className="btn btn-primary">
          {loading ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : <Sparkles size={16} aria-hidden />}
          {loading ? "در حال تولید..." : data ? "تولید دوباره" : "تولید پیشنهاد"}
        </button>
        <span className="text-xs text-muted">پیشنهادها را قبل از اعمال بررسی کنید.</span>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm leading-7 text-danger-soft">
          <CircleAlert size={18} className="mt-1 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}

      {!data && !loading && !error && (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
          <Sparkles size={22} aria-hidden />
          <p className="leading-7">برای این صفحه عنوان، توضیحات متا، JSON-LD و سرفصل‌های پیشنهادی تولید می‌شود.</p>
        </div>
      )}

      {data && (
        <>
          <p className="flex items-start gap-2 rounded-xl bg-bg p-3 text-xs leading-6 text-muted">
            <Info size={15} className="mt-0.5 shrink-0" aria-hidden />
            {data.provider === "mock"
              ? "نمونه‌ی آزمایشی: مدلی تنظیم نشده و این متن‌ها قالبی‌اند، نه خروجی هوش مصنوعی."
              : data.provider === "ollama"
                ? `تولیدشده با مدل محلی (${data.model}). کیفیت فارسی مدل‌های کوچک محدود است؛ حتماً بخوانید و ویرایش کنید.`
                : `تولیدشده با Claude (${data.model})`}
          </p>

          <Block title="عنوان پیشنهادی">
            {data.titles.map((t) => (
              <div key={t} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="leading-7">{t}</p>
                  <Counter text={t} min={30} max={60} />
                </div>
                <CopyButton text={t} />
              </div>
            ))}
          </Block>

          <Block title="توضیحات متای پیشنهادی">
            {data.descriptions.map((t) => (
              <div key={t} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="leading-7">{t}</p>
                  <Counter text={t} min={70} max={160} />
                </div>
                <CopyButton text={t} />
              </div>
            ))}
          </Block>

          <Block title="کد JSON-LD پیشنهادی">
            <div className="flex items-start justify-between gap-3">
              <pre dir="ltr" className="scroll-thin max-h-72 min-w-0 flex-1 overflow-auto rounded-lg border border-line bg-bg p-3 text-left text-xs leading-6">
                {data.jsonLd}
              </pre>
              <CopyButton text={`<script type="application/ld+json">\n${data.jsonLd}\n</script>`} />
            </div>
          </Block>

          <Block title="سرفصل‌های پیشنهادی برای پر کردن شکاف محتوایی">
            <ul className="list-disc space-y-1 pr-5 text-sm leading-7">
              {data.outline.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </Block>
        </>
      )}
    </section>
  );
}