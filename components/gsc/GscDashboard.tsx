"use client";
import { useMemo, useState } from "react";
import { parseGscCsv } from "@/lib/gsc/parse";
import { buildActions, summarize } from "@/lib/gsc/analysis";
import { generateSampleFiles } from "@/lib/gsc/sample";
import { GscParseError, type ActionKind, type GscData, type GscKind } from "@/lib/gsc/types";
import { Download, ScanSearch, Tag } from "lucide-react";
import { actionsToCsv, exportFileName } from "@/lib/export";
import { downloadText } from "@/lib/download";
import { CAUSE_LABEL, KIND_BADGE } from "@/lib/gsc/labels";
import Link from "next/link";
import { applyBrandFilter, parseBrandTerms } from "@/lib/gsc/brand";
import { analyzeHref } from "@/lib/gsc/links";

type SlotKey = keyof GscData;

const SLOTS: { key: SlotKey; kind: GscKind; label: string; hint: string }[] = [
  { key: "queries", kind: "queries", label: "کوئری‌ها: دوره‌ی فعلی", hint: "Queries.csv" },
  { key: "pages", kind: "pages", label: "صفحات: دوره‌ی فعلی", hint: "Pages.csv" },
  { key: "prevQueries", kind: "queries", label: "کوئری‌ها: دوره‌ی قبلی", hint: "برای تشخیص افت" },
  { key: "prevPages", kind: "pages", label: "صفحات: دوره‌ی قبلی", hint: "برای تشخیص افت" },
  { key: "queryPage", kind: "query-page", label: "کوئری × صفحه (اختیاری)", hint: "برای کانیبالیزیشن" },
];

const KIND_LABEL: Record<GscKind, string> = { queries: "کوئری‌ها", pages: "صفحات", "query-page": "کوئری × صفحه" };

const FILTERS: { key: "all" | ActionKind; label: string }[] = [
  { key: "all", label: "همه" },
  { key: "opportunity-rank", label: "فرصت: رتبه" },
  { key: "opportunity-ctr", label: "فرصت: CTR" },
  { key: "decline", label: "افت عملکرد" },
  { key: "cannibalization", label: "کانیبالیزیشن" },
];


const fa = (n: number) => Math.round(n).toLocaleString("fa-IR");

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function GscDashboard() {
  const [data, setData] = useState<GscData>({});
  const [errors, setErrors] = useState<Partial<Record<SlotKey, string>>>({});
  const [isSample, setIsSample] = useState(false);
  const [conv, setConv] = useState("2");
  const [value, setValue] = useState("500000");
  const [filter, setFilter] = useState<"all" | ActionKind>("all");
  const [brand, setBrand] = useState("");
const [excludeBrand, setExcludeBrand] = useState(true);

  const biz = useMemo(() => {
    const c = Number(conv);
    const v = Number(value);
    return {
      conversionRate: Number.isFinite(c) ? Math.min(Math.max(c, 0), 100) / 100 : 0,
      valuePerConversion: Number.isFinite(v) ? Math.max(v, 0) : 0,
    };
  }, [conv, value]);

  const terms = useMemo(() => parseBrandTerms(brand), [brand]);
const filtered = useMemo(() => applyBrandFilter(data, terms, excludeBrand), [data, terms, excludeBrand]);
const brandOn = excludeBrand && terms.length > 0;
const queryLevelDeclines = brandOn && !!(data.queries && data.prevQueries);
const actions = useMemo(
  () => buildActions(filtered.data, biz, undefined, { preferQueryDeclines: brandOn }),
  [filtered, biz, brandOn],
);
  const shown = actions.filter((a) => filter === "all" || a.kind === filter);
  const summary = summarize(data.pages ?? data.queries);
  const hasData = Object.keys(data).length > 0;

  async function onFile(slot: (typeof SLOTS)[number], file: File | undefined) {
    if (!file) return;
    try {
      const parsed = parseGscCsv(await file.text());
      if (parsed.kind !== slot.kind) {
        throw new GscParseError(`این فایل از نوع «${KIND_LABEL[parsed.kind]}» است، ولی اینجا باید «${KIND_LABEL[slot.kind]}» بگذارید.`);
      }
      setData((d) => ({ ...d, [slot.key]: parsed.rows }));
      setErrors((e) => ({ ...e, [slot.key]: undefined }));
      setIsSample(false);
    } catch (e) {
      setErrors((er) => ({ ...er, [slot.key]: e instanceof GscParseError ? e.message : "خواندن فایل ناموفق بود." }));
    }
  }

  function clearSlot(key: SlotKey) {
    setData((d) => {
      const next = { ...d };
      delete next[key];
      return next;
    });
  }

  function loadSample() {
    const f = generateSampleFiles();
    setData({
      queries: parseGscCsv(f.queries).rows as GscData["queries"],
      pages: parseGscCsv(f.pages).rows as GscData["pages"],
      prevQueries: parseGscCsv(f.prevQueries).rows as GscData["prevQueries"],
      prevPages: parseGscCsv(f.prevPages).rows as GscData["prevPages"],
      queryPage: parseGscCsv(f.queryPage).rows as GscData["queryPage"],
    });
    setErrors({});
    setIsSample(true);
    setBrand("وب‌یار");
setExcludeBrand(true);
  }

  function downloadSamples() {
    const f = generateSampleFiles();
    download("sample-Queries.csv", f.queries);
    download("sample-Pages.csv", f.pages);
    download("sample-Queries-prev.csv", f.prevQueries);
    download("sample-Pages-prev.csv", f.prevPages);
    download("sample-Query-Page.csv", f.queryPage);
  }

  const inputCls = "rounded-lg border border-gray-300 bg-white p-2 dark:border-gray-700 dark:bg-gray-900";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">تحلیل داده‌ی Search Console</h1>
        <p className="mt-1 text-sm leading-7 text-gray-600 dark:text-gray-400">
          فایل‌های CSV خروجی Search Console را بدهید تا فرصت‌های پنهان، افت عملکرد و کانیبالیزیشن را ببینید.
          تحلیل کاملاً داخل مرورگر انجام می‌شود و فایل‌ها به هیچ سروری ارسال نمی‌شوند.
        </p>
        <p className="mt-1 text-xs leading-6 text-gray-500">
          خروجی: Search Console ← Performance ← Export. فایل zip را باز کنید و Queries.csv و Pages.csv را بردارید.
          برای دوره‌ی قبلی، بازه‌ی تاریخ را عوض و دوباره خروجی بگیرید.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button onClick={loadSample} className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white dark:bg-gray-100 dark:text-gray-900">
          بارگذاری داده‌ی نمونه
        </button>
        <button onClick={downloadSamples} className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800">
          دانلود فایل‌های CSV نمونه
        </button>
        {hasData && (
          <button onClick={() => { setData({}); setIsSample(false); }} className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800">
            پاک کردن همه
          </button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SLOTS.map((s) => (
          <div key={s.key} className="rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-gray-800 dark:bg-gray-900">
            <p className="font-medium">{s.label}</p>
            <p className="mb-2 text-xs text-gray-500">{s.hint}</p>
            {data[s.key] ? (
              <p className="flex items-center justify-between">
                <span className="text-green-700 dark:text-green-400">{fa(data[s.key]!.length)} ردیف بارگذاری شد</span>
                <button onClick={() => clearSlot(s.key)} className="text-xs text-red-600 hover:underline">حذف</button>
              </p>
            ) : (
              <input
                type="file"
                accept=".csv,text/csv"
                aria-label={s.label}
                className="w-full text-xs"
                onChange={(e) => {
                  onFile(s, e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            )}
            {errors[s.key] && (
              <p role="alert" className="mt-2 text-xs leading-6 text-red-700 dark:text-red-400">{errors[s.key]}</p>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-4 rounded-xl border border-gray-200 bg-white p-4 text-sm dark:border-gray-800 dark:bg-gray-900">
        <label className="space-y-1">
          <span className="block text-gray-600 dark:text-gray-400">نرخ تبدیل (٪)</span>
          <input dir="ltr" inputMode="decimal" value={conv} onChange={(e) => setConv(e.target.value)} className={`${inputCls} w-24`} />
        </label>
        <label className="space-y-1">
          <span className="block text-gray-600 dark:text-gray-400">ارزش هر تبدیل (تومان)</span>
          <input dir="ltr" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} className={`${inputCls} w-40`} />
        </label>
        <p className="max-w-md text-xs leading-6 text-gray-500">
          این دو عدد را خودتان وارد می‌کنید و ارزش تخمینی فقط یک برآورد است، نه داده‌ی واقعی فروش.
        </p>
      </div>
      <div className="surface space-y-3 p-4 text-sm">
  <div className="flex items-center gap-2 font-medium">
    <Tag size={16} aria-hidden /> فیلتر عبارت‌های برند
  </div>
  <input
    value={brand}
    onChange={(e) => setBrand(e.target.value)}
    placeholder="نام برند یا دامنه؛ چند مورد را با ویرگول جدا کنید"
    aria-label="عبارت‌های برند"
    className="field"
  />
  <label className="flex items-center gap-2">
    <input type="checkbox" checked={excludeBrand} onChange={(e) => setExcludeBrand(e.target.checked)} />
    عبارت‌های برندی از تحلیل کنار گذاشته شوند
  </label>

  {terms.length > 0 && !data.queries && (
    <p className="text-xs leading-6 text-warning">برای فیلتر برند، فایل کوئری‌های دوره‌ی فعلی لازم است.</p>
  )}

  {filtered.stats && (
    <div className="space-y-1.5">
      <p className="text-xs leading-6 text-muted">
        {fa(filtered.stats.brandedQueries)} از {fa(filtered.stats.totalQueries)} عبارت برندی‌اند و{" "}
        {fa(filtered.stats.totalClicks ? (filtered.stats.brandedClicks / filtered.stats.totalClicks) * 100 : 0)}٪
        از کلیک‌ها را می‌سازند.
      </p>
      <div className="h-2 overflow-hidden rounded-full bg-bg" aria-hidden>
        <div
          className="brand-gradient h-full rounded-full"
          style={{ width: `${filtered.stats.totalClicks ? (filtered.stats.brandedClicks / filtered.stats.totalClicks) * 100 : 0}%` }}
        />
      </div>
    </div>
  )}

  {brandOn && queryLevelDeclines && (
    <p className="text-xs leading-6 text-muted">
      با فیلتر برند، افت عملکرد در سطح کوئری بررسی می‌شود تا عبارت‌های برندی کنار گذاشته شوند.
    </p>
  )}
  {brandOn && !queryLevelDeclines && data.pages && data.prevPages && (
    <p className="text-xs leading-6 text-warning">
      افت صفحه‌ها شامل ترافیک برندی هم هست، چون فایل صفحات کوئری‌ها را جدا نمی‌کند. برای حذف برند، فایل‌های کوئری
      دوره‌ی فعلی و قبلی را هم بارگذاری کنید.
    </p>
  )}
</div>

      {isSample && (
        <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <strong>داده‌ی نمونه:</strong> این اعداد ساختگی‌اند و برای نمایش عملکرد ابزار ساخته شده‌اند، نه مربوط به سایت واقعی.
        </p>
      )}

      {summary && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["کلیک", fa(summary.clicks)],
            ["نمایش", fa(summary.impressions)],
            ["CTR", `${(summary.ctr * 100).toFixed(1)}%`],
            ["میانگین رتبه", summary.position.toFixed(1)],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <p className="text-xs text-gray-500">{k}</p>
              <p className="mt-1 text-xl font-bold">{v}</p>
            </div>
          ))}
        </div>
      )}

      {hasData && (
        <div className="space-y-2 text-xs leading-6 text-gray-600 dark:text-gray-400">
          {!(data.pages && data.prevPages) && !(data.queries && data.prevQueries) && (
            <p>برای تشخیص افت عملکرد، فایل‌های دوره‌ی قبلی (کوئری‌ها یا صفحات) را هم بارگذاری کنید.</p>
          )}
          {!data.queryPage && (
            <p>
              برای کانیبالیزیشن فایل «کوئری × صفحه» لازم است. این فایل در خروجی استاندارد Search Console نیست و باید از Looker Studio یا API گرفته شود.
            </p>
          )}
        </div>
      )}

      {hasData && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="ml-2 text-lg font-semibold">اقدامات اولویت‌دار</h2>
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`rounded-full border px-3 py-1 text-sm ${
                  filter === f.key
                    ? "border-gray-900 bg-gray-900 text-white dark:border-gray-100 dark:bg-gray-100 dark:text-gray-900"
                    : "border-gray-300 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {shown.length === 0 ? (
            <p className="rounded-lg border border-dashed p-8 text-center text-sm text-gray-500">موردی برای نمایش نیست.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="text-gray-500">
                  <tr className="border-b border-gray-200 dark:border-gray-800">
                    {["اولویت", "هدف", "اقدام", "کلیک اضافه‌ی تخمینی", "ارزش تخمینی ماهانه"].map((h) => (
                      <th key={h} className="p-3 text-right font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shown.map((a) => (
                    <tr key={a.id} className="border-b border-gray-100 align-top last:border-0 dark:border-gray-800/60">
                      <td className="p-3 font-bold">{fa(a.priority)}</td>
                      <td className="p-3">
                        <span className="mb-1 inline-block rounded-full bg-gray-100 px-2 py-0.5 text-xs dark:bg-gray-800">
                          {KIND_BADGE[a.kind]}
                          {a.cause ? `: ${CAUSE_LABEL[a.cause]}` : ""}
                        </span>
                        <p dir="auto" className="break-words font-medium">{a.target}</p>
                        {a.page && <p dir="ltr" className="break-all text-left text-xs text-gray-500">{a.page}</p>}
                      </td>
                      <td className="p-3 leading-7">
                        <p>{a.action}</p>
                        <details className="mt-1">
                          <summary className="cursor-pointer text-xs font-medium text-blue-700 dark:text-blue-400">چرا؟</summary>
                          <p className="mt-1 text-xs leading-6 text-gray-600 dark:text-gray-400">{a.reason}</p>
                          <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs text-gray-500">
                            {Object.entries(a.evidence).map(([k, v]) => (
                              <div key={k} className="contents">
                                <dt className="font-medium">{k}:</dt>
                                <dd dir="auto">{String(v)}</dd>
                              </div>
                            ))}
                          </dl>
                        </details>
                        {!isSample && analyzeHref(a) && (
  <Link
    href={analyzeHref(a) as string}
    className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline dark:text-blue-400"
  >
    <ScanSearch size={13} aria-hidden /> تحلیل سئوی این صفحه
  </Link>
)}
                      </td>
                      <td className="p-3">{a.kind === "decline" ? `${fa(a.extraClicks)} (از دست‌رفته)` : fa(a.extraClicks)}</td>
                      <td className="p-3">{fa(a.value)} تومان</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <button
  onClick={() => downloadText(exportFileName(isSample ? "gsc-sample-actions" : "gsc-actions"), actionsToCsv(shown))}
  disabled={shown.length === 0}
  className="icon-btn ms-auto"
>
  <Download size={14} aria-hidden /> دانلود CSV ({fa(shown.length)})
</button>

          <p className="text-xs leading-6 text-gray-500">
            فرض‌ها: منحنی CTR مورد انتظار تقریبی است (رتبه ۱ حدود ۲۸٪، ۳ حدود ۱۱٪، ۱۰ حدود ۲٪). کلیک اضافه سقف خوش‌بینانه‌ی رسیدن به رتبه‌ی ۳ (یا ۸ برای رتبه‌های ۱۱ تا ۲۰) است.
            اولویت = (کلیک اضافه × ارزش هر کلیک) ÷ تلاش اجرا، نسبت به بالاترین مورد. افت ممکن است فصلی باشد.
          </p>
        </section>
      )}
    </div>
  );
}