"use client";
import { useState } from "react";
import CopyButton from "./CopyButton";
import type { Suggestion } from "@/lib/ai/types";

function Counter({ text, min, max }: { text: string; min: number; max: number }) {
  const n = [...text].length;
  const ok = n >= min && n <= max;
  return (
    <span className={`text-xs ${ok ? "text-green-700 dark:text-green-400" : "text-amber-700 dark:text-amber-400"}`}>
      {n} کاراکتر{ok ? " ✓" : ` (هدف ${min} تا ${max})`}
    </span>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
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
    <section className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={run}
          disabled={loading}
          className="rounded-lg bg-gray-900 px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-gray-100 dark:text-gray-900"
        >
          {loading ? "در حال تولید..." : data ? "تولید دوباره" : "تولید پیشنهاد"}
        </button>
        <span className="text-xs text-gray-500">پیشنهادها را قبل از اعمال بررسی کنید.</span>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      )}

      {!data && !loading && !error && (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-gray-500">
          برای این صفحه عنوان، توضیحات متا، JSON-LD و سرفصل‌های پیشنهادی تولید می‌شود.
        </p>
      )}

      {data && (
        <>
          <p className="text-xs text-gray-500">
  {data.provider === "mock"
    ? "نمونه‌ی آزمایشی: مدلی تنظیم نشده و این متن‌ها قالبی‌اند، نه خروجی هوش مصنوعی."
    : data.provider === "ollama"
      ? `تولیدشده با مدل محلی (${data.model}). کیفیت فارسی مدل‌های کوچک محدود است؛ حتماً بخوانید و ویرایش کنید.`
      : `تولیدشده با Claude (${data.model})`}
</p>

          <Block title="عنوان پیشنهادی">
            {data.titles.map((t) => (
              <div key={t} className="flex items-start justify-between gap-3">
                <div>
                  <p>{t}</p>
                  <Counter text={t} min={30} max={60} />
                </div>
                <CopyButton text={t} />
              </div>
            ))}
          </Block>

          <Block title="توضیحات متای پیشنهادی">
            {data.descriptions.map((t) => (
              <div key={t} className="flex items-start justify-between gap-3">
                <div>
                  <p>{t}</p>
                  <Counter text={t} min={70} max={160} />
                </div>
                <CopyButton text={t} />
              </div>
            ))}
          </Block>

          <Block title="کد JSON-LD پیشنهادی">
            <div className="flex items-start justify-between gap-3">
              <pre dir="ltr" className="max-h-72 flex-1 overflow-auto rounded bg-gray-100 p-3 text-left text-xs text-black">
                {data.jsonLd}
              </pre>
              <CopyButton text={`<script type="application/ld+json">\n${data.jsonLd}\n</script>`} />
            </div>
          </Block>

          <Block title="سرفصل‌های پیشنهادی برای پر کردن شکاف محتوایی">
            <ul className="list-disc space-y-1 pr-5 text-sm">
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