"use client";
import { useState } from "react";
import Report, { type ReportData } from "@/components/Report";
import Link from "next/link";

export default function Home() {
  const [url, setUrl] = useState("");
  const [keyword, setKeyword] = useState("");
  const [report, setReport] = useState<ReportData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, keyword: keyword.trim() || undefined }),
      });
      const json = await res.json();
      if (!res.ok) {
        setReport(null);
        setError(json.error ?? "خطای نامشخص");
      } else {
        setReport({ ...json, keyword: keyword.trim() || undefined });
      }
    } catch {
      setReport(null);
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold">داشبورد تحلیل سئو</h1>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
        آدرس یک صفحه را وارد کنید تا مشکلات سئو را به‌ترتیب اولویت ببینید.
      </p>
      <Link href="/search-console" className="mt-2 inline-block text-sm text-blue-700 underline dark:text-blue-400">
  تحلیل داده‌ی Search Console (آپلود CSV)
</Link>

      <form onSubmit={submit} className="mt-6 grid gap-3 sm:grid-cols-[1fr_200px_auto]">
        <input
          value={url} onChange={(e) => setUrl(e.target.value)} required dir="ltr"
          placeholder="https://example.com/page" aria-label="آدرس صفحه"
          className="rounded-lg border border-gray-300 bg-white p-2.5 dark:border-gray-700 dark:bg-gray-900"
        />
        <input
          value={keyword} onChange={(e) => setKeyword(e.target.value)}
          placeholder="کلمه‌ی کلیدی (اختیاری)" aria-label="کلمه‌ی کلیدی"
          className="rounded-lg border border-gray-300 bg-white p-2.5 dark:border-gray-700 dark:bg-gray-900"
        />
        <button
          disabled={loading}
          className="rounded-lg bg-gray-900 px-5 py-2.5 font-medium text-white disabled:opacity-50 dark:bg-gray-100 dark:text-gray-900"
        >
          {loading ? "در حال بررسی..." : "تحلیل"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-6 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </p>
      )}
      {report && <Report report={report} />}
    </main>
  );
}