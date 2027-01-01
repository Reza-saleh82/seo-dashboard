"use client";
import { useState } from "react";
import { CircleAlert, Gauge, LoaderCircle, Monitor, Play, RefreshCw, Smartphone } from "lucide-react";
import ScoreRing from "./ScoreRing";
import type { PageSpeedResult, Rating, Strategy } from "@/lib/pagespeed";

const TONE: Record<Rating, { label: string; text: string }> = {
  good: { label: "خوب", text: "text-success" },
  "needs-improvement": { label: "نیازمند بهبود", text: "text-warning" },
  poor: { label: "ضعیف", text: "text-danger-soft" },
};

function Metric({ title, value, rating, target }: { title: string; value: string; rating: Rating | null; target: string }) {
  const tone = rating ? TONE[rating] : null;
  return (
    <div className="surface p-4">
      <p className="text-xs text-muted">{title}</p>
      <p dir="ltr" className="mt-1 text-right text-2xl font-bold">{value}</p>
      <p className={`mt-1 text-sm font-medium ${tone?.text ?? "text-muted"}`}>{tone?.label ?? "نامشخص"}</p>
      <p className="mt-1 text-xs text-muted">{target}</p>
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
  const maxSave = data ? Math.max(1, ...data.opportunities.map((o) => o.savingsMs)) : 1;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" className="inline-flex rounded-xl border border-line bg-bg p-1">
          {(["mobile", "desktop"] as const).map((s) => (
            <button
              key={s}
              disabled={loading}
              aria-pressed={strategy === s}
              onClick={() => setStrategy(s)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors ${
                strategy === s ? "bg-card-2 text-ink" : "text-muted hover:text-ink"
              }`}
            >
              {s === "mobile" ? <Smartphone size={15} aria-hidden /> : <Monitor size={15} aria-hidden />}
              {s === "mobile" ? "موبایل" : "دسکتاپ"}
            </button>
          ))}
        </div>
        <button onClick={run} disabled={loading} className="btn btn-primary">
          {loading ? (
            <LoaderCircle size={16} className="animate-spin" aria-hidden />
          ) : data ? (
            <RefreshCw size={16} aria-hidden />
          ) : (
            <Play size={16} aria-hidden />
          )}
          {loading ? "در حال تست... (تا ۶۰ ثانیه)" : data ? "تست دوباره" : "شروع تست سرعت"}
        </button>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm leading-7 text-danger-soft">
          <CircleAlert size={18} className="mt-1 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}

      {!data && !loading && !error && (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
          <Gauge size={22} aria-hidden />
          <p className="leading-7">تست سرعت با Lighthouse روی همین کامپیوتر انجام می‌شود و حدود ۳۰ تا ۶۰ ثانیه طول می‌کشد.</p>
        </div>
      )}

      {data && (
        <>
          <div className="surface flex items-center gap-5 p-4">
            {data.score !== null && <ScoreRing score={data.score} className="h-24 w-24" showLabel={false} />}
            <p className="text-sm leading-7 text-muted">
              امتیاز عملکرد ({data.strategy === "mobile" ? "موبایل" : "دسکتاپ"}) از آزمایش Lighthouse. این اعداد
              آزمایشگاهی‌اند و با تجربه‌ی واقعی کاربران ممکن است فرق کنند.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Metric title="بزرگ‌ترین محتوای صفحه (LCP)" value={secs(data.metrics.lcpMs)} rating={data.ratings.lcp} target="هدف: کمتر از ۲.۵ ثانیه" />
            <Metric title="جابه‌جایی چیدمان (CLS)" value={data.metrics.cls === null ? "—" : data.metrics.cls.toFixed(2)} rating={data.ratings.cls} target="هدف: کمتر از ۰.۱" />
            <Metric title="زمان مسدود بودن (TBT)" value={data.metrics.tbtMs === null ? "—" : `${Math.round(data.metrics.tbtMs)} ms`} rating={data.ratings.tbt} target="هدف: کمتر از ۲۰۰ میلی‌ثانیه" />
          </div>

          {data.opportunities.length > 0 && (
            <div className="surface p-4">
              <h3 className="mb-3 font-semibold">فرصت‌های بهبود</h3>
              <ul className="space-y-3 text-sm">
                {data.opportunities.map((o) => (
                  <li key={o.id} className="space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <span dir="ltr" className="min-w-0 text-left">{o.title}</span>
                      <span className="shrink-0 text-success">≈ {(o.savingsMs / 1000).toFixed(1)} ثانیه</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-bg">
                      <div className="brand-gradient h-full rounded-full" style={{ width: `${(o.savingsMs / maxSave) * 100}%` }} />
                    </div>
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