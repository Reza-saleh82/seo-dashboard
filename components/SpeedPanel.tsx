"use client";
import { useState } from "react";
import ScoreRing from "./ScoreRing";
import type { PageSpeedResult, Rating, Strategy } from "@/lib/pagespeed";

const RATING: Record<Rating, { label: string; cls: string }> = {
  good: { label: "خوب", cls: "text-green-700 dark:text-green-400" },
  "needs-improvement": { label: "نیازمند بهبود", cls: "text-amber-700 dark:text-amber-400" },
  poor: { label: "ضعیف", cls: "text-red-700 dark:text-red-400" },
};

function Metric({ title, value, rating, target }: { title: string; value: string; rating: Rating | null; target: string }) {
  const r = rating ? RATING[rating] : null;
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <p className="text-sm text-gray-600 dark:text-gray-400">{title}</p>
      <p dir="ltr" className="mt-1 text-right text-2xl font-bold">{value}</p>
      <p className={`mt-1 text-sm font-medium ${r?.cls ?? "text-gray-500"}`}>{r?.label ?? "نامشخص"}</p>
      <p className="mt-1 text-xs text-gray-500">{target}</p>
    </div>
  );
}

export default function SpeedPanel({ url }: { url: string }) {
  const [strategy, setStrategy] = useState<Strategy>("mobile");
  const [results, setResults] = useState<Partial<Record<Strategy, PageSpeedResult>>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const data = results[strategy];

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/pagespeed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, strategy }),
      });
      const json = await res.json();
      if (!res.ok) setError(json.error ?? "خطای نامشخص");
      else setResults((r) => ({ ...r, [strategy]: json }));
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  const secs = (ms: number | null) => (ms === null ? "—" : `${(ms / 1000).toFixed(1)} s`);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex overflow-hidden rounded-lg border border-gray-300 text-sm dark:border-gray-700">
          {(["mobile", "desktop"] as const).map((s) => (
            <button
              key={s}
              disabled={loading}
              onClick={() => setStrategy(s)}
              className={`px-4 py-1.5 ${strategy === s ? "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900" : ""}`}
            >
              {s === "mobile" ? "موبایل" : "دسکتاپ"}
            </button>
          ))}
        </div>
        <button
          onClick={run}
          disabled={loading}
          className="rounded-lg bg-gray-900 px-4 py-1.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-gray-100 dark:text-gray-900"
        >
          {loading ? "در حال تست... (تا ۴۰ ثانیه)" : data ? "تست دوباره" : "شروع تست سرعت"}
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      )}

      {!data && !loading && !error && (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-gray-500">
          تست سرعت توسط Google PageSpeed Insights انجام می‌شود و حدود ۱۰ تا ۴۰ ثانیه طول می‌کشد.
        </p>
      )}

      {data && (
        <>
          <div className="flex flex-col items-center gap-6 rounded-xl border border-gray-200 bg-white p-6 sm:flex-row dark:border-gray-800 dark:bg-gray-900">
            {data.score !== null && <ScoreRing score={data.score} />}
            <p className="text-sm leading-7 text-gray-600 dark:text-gray-400">
              امتیاز عملکرد ({data.strategy === "mobile" ? "موبایل" : "دسکتاپ"}) از آزمایش Lighthouse.
              این اعداد آزمایشگاهی‌اند و با تجربه‌ی واقعی کاربران ممکن است فرق کنند.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Metric title="بزرگ‌ترین محتوای صفحه (LCP)" value={secs(data.metrics.lcpMs)} rating={data.ratings.lcp} target="هدف: کمتر از ۲.۵ ثانیه" />
            <Metric title="جابه‌جایی چیدمان (CLS)" value={data.metrics.cls === null ? "—" : data.metrics.cls.toFixed(2)} rating={data.ratings.cls} target="هدف: کمتر از ۰.۱" />
            <Metric title="زمان مسدود بودن (TBT)" value={data.metrics.tbtMs === null ? "—" : `${Math.round(data.metrics.tbtMs)} ms`} rating={data.ratings.tbt} target="هدف: کمتر از ۲۰۰ میلی‌ثانیه" />
          </div>

          {data.opportunities.length > 0 && (
            <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <h3 className="mb-3 font-semibold">فرصت‌های بهبود</h3>
              <ul className="space-y-2 text-sm">
                {data.opportunities.map((o) => (
                  <li key={o.id} className="flex items-start justify-between gap-3">
                    <span dir="ltr" className="text-left">{o.title}</span>
                    <span className="shrink-0 text-green-700 dark:text-green-400">
                      حدود {(o.savingsMs / 1000).toFixed(1)} ثانیه صرفه‌جویی
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}