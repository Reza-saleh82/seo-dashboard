"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Activity, CircleAlert, FileSpreadsheet, LoaderCircle, Search, SearchCheck } from "lucide-react";
import Report, { type ReportData } from "@/components/Report";
import PrintReport from "@/components/PrintReport";

async function fetchReport(url: string, keyword: string): Promise<ReportData> {
  const kw = keyword.trim() || undefined;
  let res: Response;
  try {
    res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, keyword: kw }),
    });
  } catch {
    throw new Error("ارتباط با سرور برقرار نشد");
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.error ?? "خطای نامشخص");
  return { ...json, keyword: kw };
}

function EmptyState() {
  return (
    <div className="grid flex-1 place-items-center p-6 text-center">
      <div className="max-w-sm space-y-3">
        <span className="brand-gradient mx-auto grid h-14 w-14 place-items-center rounded-2xl text-white">
          <SearchCheck size={26} aria-hidden />
        </span>
        <h2 className="font-semibold">آماده‌ی تحلیل</h2>
        <p className="text-sm leading-7 text-muted">
          آدرس یک صفحه را وارد کنید. نتیجه در همین کادر نمایش داده می‌شود و می‌توانید داخل آن اسکرول کنید.
        </p>
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="flex-1 animate-pulse space-y-4 p-5" aria-busy="true" aria-label="در حال بارگذاری">
      <div className="flex items-center gap-5">
        <div className="h-24 w-24 shrink-0 rounded-full bg-line/60" />
        <div className="flex-1 space-y-3">
          <div className="h-3 w-3/4 rounded bg-line/60" />
          <div className="h-3 w-1/2 rounded bg-line/60" />
        </div>
      </div>
      <div className="h-9 rounded-xl bg-line/40" />
      <div className="h-28 rounded-2xl bg-line/40" />
      <div className="h-28 rounded-2xl bg-line/40" />
    </div>
  );
}

interface Props {
  initialUrl?: string;
  initialKeyword?: string;
  autoRun?: boolean;
}

export default function Analyzer({ initialUrl = "", initialKeyword = "", autoRun = false }: Props) {
  const [url, setUrl] = useState(initialUrl);
  const [keyword, setKeyword] = useState(initialKeyword);
  const [report, setReport] = useState<ReportData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(autoRun);
  const started = useRef(false);

  // اجرای خودکار فقط یک‌بار (در حالت dev، React اثر را دوبار اجرا می‌کند)
  useEffect(() => {
    if (!autoRun || started.current) return;
    started.current = true;
    fetchReport(initialUrl, initialKeyword)
      .then(setReport)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [autoRun, initialUrl, initialKeyword]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      setReport(await fetchReport(url, keyword));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <main className="mx-auto flex h-dvh min-h-[34rem] max-w-5xl flex-col gap-3 px-3 py-3 sm:gap-4 sm:px-6 sm:py-6 print:hidden">
        <header className="flex shrink-0 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="brand-gradient grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white">
              <Activity size={20} aria-hidden />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold sm:text-xl">داشبورد تحلیل سئو</h1>
              <p className="hidden truncate text-xs text-muted sm:block">
                آدرس یک صفحه را وارد کنید تا مشکلات سئو را به‌ترتیب اولویت ببینید.
              </p>
            </div>
          </div>
          <Link href="/search-console" className="btn btn-ghost shrink-0">
            <FileSpreadsheet size={16} aria-hidden />
            <span className="hidden sm:inline">تحلیل Search Console</span>
            <span className="sm:hidden">CSV</span>
          </Link>
        </header>

        <form onSubmit={submit} className="surface grid shrink-0 gap-2 p-3 sm:grid-cols-[1fr_14rem_auto] sm:p-4">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
            dir="ltr"
            inputMode="url"
            placeholder="https://example.com/page"
            aria-label="آدرس صفحه"
            className="field"
          />
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="کلمه‌ی کلیدی (اختیاری)"
            aria-label="کلمه‌ی کلیدی"
            className="field"
          />
          <button disabled={loading} className="btn btn-primary">
            {loading ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : <Search size={16} aria-hidden />}
            {loading ? "در حال بررسی..." : "تحلیل"}
          </button>
        </form>

        <section aria-live="polite" className="surface flex min-h-0 flex-1 flex-col overflow-hidden">
          {error && (
            <div
              role="alert"
              className="m-4 flex items-start gap-2 rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm leading-7 text-danger-soft"
            >
              <CircleAlert size={18} className="mt-1 shrink-0" aria-hidden />
              <span>{error}</span>
            </div>
          )}
          {loading ? <Skeleton /> : report ? <Report report={report} /> : !error && <EmptyState />}
        </section>
      </main>
      {report && <PrintReport report={report} />}
    </>
  );
}